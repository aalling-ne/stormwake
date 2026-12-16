'use strict';
// ---------------------------------------------------------------------------
// Input: keyboard, mouse (jet follows the cursor), touch (relative drag,
// auto-fire) and gamepad. Whichever device last moved the jet drives it.
// The mouse only takes the stick once it has moved a little during play, so
// clicking a button (start, resume) never sends the jet after the cursor.
// Three triggers: guns (held), main weapon (held), special weapon (pressed),
// plus flares (pressed) once the jet has a dispenser, and the field repair
// kit (pressed) once it has one.
// ---------------------------------------------------------------------------

const Input = {
  keys: Object.create(null),
  pressed: Object.create(null),
  mode: 'keys',                      // 'keys' | 'mouse' | 'touch' | 'pad'
  mouse: { x: W / 2, y: H * 0.8, down: false, right: false, mid: false, engaged: false, travel: 0 },
  MOUSE_WAKE: 24,                    // logical px the cursor must move in play to take over
  touch: { id: null, x: 0, y: 0, dx: 0, dy: 0, mainId: null },
  pad: { x: 0, y: 0, fire: false, main: false, startPrev: false, specialPrev: false },
  specialLatch: false,               // a special-weapon press waiting to be used this frame
  flareLatch: false,                 // same for flares
  repairLatch: false,                // and the field repair kit
  canvas: null,

  MOVE_KEYS: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'],
  FIRE_KEYS: ['Space', 'KeyZ', 'KeyJ'],
  MAIN_KEYS: ['KeyX', 'KeyK'],
  SPECIAL_KEYS: ['KeyC', 'KeyL'],
  FLARE_KEYS: ['KeyF', 'ShiftLeft', 'ShiftRight', 'Semicolon'],
  REPAIR_KEYS: ['KeyR'],

  init(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', e => {
      if (e.repeat) { if (this.isGameKey(e.code)) e.preventDefault(); return; }
      this.keys[e.code] = true;
      this.pressed[e.code] = true;
      if (this.SPECIAL_KEYS.includes(e.code)) this.specialLatch = true;
      if (this.FLARE_KEYS.includes(e.code)) this.flareLatch = true;
      if (this.REPAIR_KEYS.includes(e.code)) this.repairLatch = true;
      // only movement keys take the jet away from the mouse, so mouse
      // players can still fire missiles and bombs from the keyboard
      if (this.MOVE_KEYS.includes(e.code)) { this.mode = 'keys'; this.mouse.travel = 0; }
      if (this.isGameKey(e.code) && document.activeElement === document.body) e.preventDefault();
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => {
      this.keys = Object.create(null);
      Object.assign(this.mouse, { down: false, right: false, mid: false, engaged: false, travel: 0 });
    });

    const toLogical = e => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
    };
    // Mouse buttons come from the `buttons` bitmask, since pressing a second
    // button while one is held arrives as a pointermove, not a pointerdown.
    const syncButtons = e => {
      const b = e.buttons, mid = !!(b & 4);
      this.mouse.down = !!(b & 1);
      this.mouse.right = !!(b & 2);
      if (mid && !this.mouse.mid) this.specialLatch = true;
      this.mouse.mid = mid;
    };
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') {
        const [x, y] = toLogical(e);
        // only movement during active play counts toward taking the stick
        if (this.mode !== 'mouse' && typeof Game !== 'undefined' && Game.state === 'play') {
          this.mouse.travel += Math.hypot(x - this.mouse.x, y - this.mouse.y);
          if (this.mouse.travel > this.MOUSE_WAKE) this.mode = 'mouse';
        }
        this.mouse.x = x; this.mouse.y = y;
      } else if (e.pointerId === this.touch.id) {
        const [x, y] = toLogical(e);
        this.touch.dx += x - this.touch.x; this.touch.dy += y - this.touch.y;
        this.touch.x = x; this.touch.y = y;
      }
    });
    canvas.addEventListener('pointerdown', e => {
      const [x, y] = toLogical(e);
      if (e.pointerType === 'mouse') {
        // a click fires; it doesn't move the jet (moving the mouse does)
        this.mouse.engaged = true;
        if (this.mode === 'touch') this.mode = 'keys';
        this.mouse.x = x; this.mouse.y = y;
        syncButtons(e);
      } else if (this.touch.id === null) {
        // first finger steers (and fires the guns)
        this.touch.id = e.pointerId; this.touch.x = x; this.touch.y = y; this.mode = 'touch';
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      } else if (y > H - 140) {
        this.flareLatch = true;            // second finger, bottom strip: flares
      } else if (x < W / 2) {
        this.touch.mainId = e.pointerId;   // second finger, left half: missiles
      } else {
        this.specialLatch = true;          // second finger, right half: bomb
      }
      e.preventDefault();
    });
    window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && this.mouse.engaged) syncButtons(e); });
    const up = e => {
      if (e.pointerType === 'mouse') {
        if (this.mouse.engaged) syncButtons(e);
        if (!e.buttons) Object.assign(this.mouse, { engaged: false, down: false, right: false, mid: false });
      } else {
        if (e.pointerId === this.touch.id) this.touch.id = null;
        if (e.pointerId === this.touch.mainId) this.touch.mainId = null;
      }
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });   // no autoscroll
    canvas.addEventListener('auxclick', e => e.preventDefault());
  },

  isGameKey(code) {
    return this.MOVE_KEYS.includes(code) || this.FIRE_KEYS.includes(code) || this.MAIN_KEYS.includes(code) || this.SPECIAL_KEYS.includes(code) || this.FLARE_KEYS.includes(code) || this.REPAIR_KEYS.includes(code);
  },

  // Standard mapping: A / RT guns, B / RB missiles, X / LB / LT bombs, Y flares,
  // Back repair kit, Start pause.
  pollPad() {
    let pads = [];
    if (!this.padBlocked && navigator.getGamepads) {
      // sandboxed frames may forbid the Gamepad API and throw
      try { pads = navigator.getGamepads() || []; } catch (e) { this.padBlocked = true; }
    }
    const p = Array.from(pads).find(g => g && g.connected);
    if (!p) { this.pad.fire = this.pad.main = false; this.pad.x = this.pad.y = 0; return; }
    const dz = v => (Math.abs(v) < 0.2 ? 0 : v);
    const b = i => !!(p.buttons[i] && p.buttons[i].pressed);
    let x = dz(p.axes[0] || 0), y = dz(p.axes[1] || 0);
    if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = -1; if (b(13)) y = 1;
    this.pad.x = x; this.pad.y = y;
    this.pad.fire = b(0) || b(7);
    this.pad.main = b(1) || b(5);
    const special = b(2) || b(4) || b(6);
    if (special && !this.pad.specialPrev) this.specialLatch = true;
    this.pad.specialPrev = special;
    const flare = b(3);
    if (flare && !this.pad.flarePrev) this.flareLatch = true;
    this.pad.flarePrev = flare;
    const fix = b(8);
    if (fix && !this.pad.fixPrev) this.repairLatch = true;
    this.pad.fixPrev = fix;
    if (x || y) this.mode = 'pad';
    const start = b(9);
    if (start && !this.pad.startPrev) this.pressed.PadStart = true;
    this.pad.startPrev = start;
  },

  axis() {
    if (this.mode === 'pad') return [this.pad.x, this.pad.y];
    const k = this.keys;
    const x = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
    const y = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0);
    return [x, y];
  },

  firing() {
    if (this.mode === 'touch') return this.touch.id !== null;
    return this.FIRE_KEYS.some(c => this.keys[c]) || this.mouse.down || this.pad.fire;
  },
  mainHeld() {
    return this.MAIN_KEYS.some(c => this.keys[c]) || this.mouse.right || this.pad.main || this.touch.mainId !== null;
  },
  takeSpecial() {
    const v = this.specialLatch;
    this.specialLatch = false;
    return v;
  },

  takeFlare() {
    const v = this.flareLatch;
    this.flareLatch = false;
    return v;
  },
  takeRepair() {
    const v = this.repairLatch;
    this.repairLatch = false;
    return v;
  },

  // The drag since last frame times `gain`, but no more than `max` this
  // frame. The rest carries over, so a quick flick still gets there, up to a
  // short backlog (a long fast swipe doesn't keep the jet moving afterwards).
  takeTouchMove(max, gain = 1) {
    const t = this.touch;
    let dx = t.dx * gain, dy = t.dy * gain;
    const d = Math.hypot(dx, dy);
    if (d > max) { dx *= max / d; dy *= max / d; }
    t.dx -= dx / gain; t.dy -= dy / gain;
    const left = Math.hypot(t.dx, t.dy), cap = 120 / gain;
    if (left > cap) { t.dx *= cap / left; t.dy *= cap / left; }
    return [dx, dy];
  },

  // A sortie starting or resuming: the jet holds still until you steer it.
  // A mouse has to move again before the jet follows it; old drag is dropped.
  // True if the mouse or a finger was flying it.
  hold() {
    const had = this.mode === 'mouse' || this.mode === 'touch';
    if (this.mode === 'mouse') this.mode = 'keys';
    this.mouse.travel = 0;
    this.touch.dx = this.touch.dy = 0;
    return had;
  },

  consume(...codes) {
    let hit = false;
    for (const c of codes) if (this.pressed[c]) { hit = true; this.pressed[c] = false; }
    return hit;
  },

  endFrame() { this.pressed = Object.create(null); this.specialLatch = false; this.flareLatch = false; this.repairLatch = false; },
};
