'use strict';
// ---------------------------------------------------------------------------
// Campaign: the missions in story order, the player's progress through them,
// what the Quartermaster sells, and the hub's two modes.
//   campaign  linear: win to move on, lose to fly the same mission again.
//             Pays credits; credits buy weapons, systems and upgrades from
//             the Quartermaster (upgrades.js).
//   freeplay  any mission, any weapon, any system or upgrade, for testing and
//             replays. Always plays the mission's scene first. Never touches
//             campaign progress or credits. Keeps its own loadout.
// PLAN.md has the full outline: Act I is 4 missions, Acts II-V about 8 each.
// Act I is built; Anvil, Switchback and Lantern open Act II, and Crucible stands in
// for Act III until the gaps are filled.
// ---------------------------------------------------------------------------

const CAMPAIGN = [
  { mission: 'saltline', act: 'Act I', actN: 1, actName: 'The Merrow Coast', scene: 'merrow' },
  { mission: 'holloway', act: 'Act I', actN: 1, actName: 'The Merrow Coast', scene: 'holloway' },
  { mission: 'undertow', act: 'Act I', actN: 1, actName: 'The Merrow Coast', scene: 'undertow' },
  { mission: 'greywater', act: 'Act I', actN: 1, actName: 'The Merrow Coast', scene: 'greywater' },
  { mission: 'anvil', act: 'Act II', actN: 2, actName: 'The Kessel Line', scene: 'kessel' },
  { mission: 'switchback', act: 'Act II', actN: 2, actName: 'The Kessel Line', scene: 'highroad' },
  { mission: 'lantern', act: 'Act II', actN: 2, actName: 'The Kessel Line', scene: 'lantern' },
  { mission: 'longguns', act: 'Act II', actN: 2, actName: 'The Kessel Line', scene: 'longguns' },
  { mission: 'highwater', act: 'Act II', actN: 2, actName: 'The Kessel Line', scene: 'highwater' },
  { mission: 'thunderhead', act: 'Act II', actN: 2, actName: 'The Kessel Line', scene: 'thunderhead' },
  { mission: 'tripwire', act: 'Act II', actN: 2, actName: 'The Kessel Line', scene: 'tripwire' },
  { mission: 'breakthrough', act: 'Act II', actN: 2, actName: 'The Kessel Line', scene: 'breakthrough' },
  { mission: 'crucible', act: 'Act III', actN: 3, actName: 'Vossberg', scene: 'vossberg' },
  { mission: 'smokestack', act: 'Act III', actN: 3, actName: 'Vossberg', scene: 'smokestack' },
  { mission: 'eyrie', act: 'Act III', actN: 3, actName: 'Vossberg', scene: 'eyrie' },
  { mission: 'lockstep', act: 'Act III', actN: 3, actName: 'Vossberg', scene: 'lockstep' },
  { mission: 'irontide', act: 'Act III', actN: 3, actName: 'Vossberg', scene: 'irontide' },
  { mission: 'lifeline', act: 'Act III', actN: 3, actName: 'Vossberg', scene: 'lifeline' },
  { mission: 'undercroft', act: 'Act III', actN: 3, actName: 'Vossberg', scene: 'undercroft' },
  { mission: 'vossbergfalls', act: 'Act III', actN: 3, actName: 'Vossberg', scene: 'vossbergfalls' },
  { mission: 'blackarchive', act: 'Act IV', actN: 4, actName: 'Northlight', scene: 'blackarchive' },
  { mission: 'thinice', act: 'Act IV', actN: 4, actName: 'Northlight', scene: 'thinice' },
  { mission: 'northlight', act: 'Act IV', actN: 4, actName: 'Northlight', scene: 'northlight' },
  { mission: 'lighthouse', act: 'Act IV', actN: 4, actName: 'Northlight', scene: 'lighthouse' },
  { mission: 'hive', act: 'Act IV', actN: 4, actName: 'Northlight', scene: 'hive' },
  { mission: 'shieldwall', act: 'Act IV', actN: 4, actName: 'Northlight', scene: 'shieldwall' },
  { mission: 'prototype', act: 'Act IV', actN: 4, actName: 'Northlight', scene: 'prototype' },
  { mission: 'aurora', act: 'Act IV', actN: 4, actName: 'Northlight', scene: 'aurora' },
  { mission: 'overture', act: 'Act V', actN: 5, actName: 'Stormwake', scene: 'overture' },
  { mission: 'seawall', act: 'Act V', actN: 5, actName: 'Stormwake', scene: 'seawall' },
  { mission: 'ringrail', act: 'Act V', actN: 5, actName: 'Stormwake', scene: 'ringrail' },
  { mission: 'scorched', act: 'Act V', actN: 5, actName: 'Stormwake', scene: 'scorched' },
  { mission: 'cloudbreak', act: 'Act V', actN: 5, actName: 'Stormwake', scene: 'cloudbreak' },
  { mission: 'lastlight', act: 'Act V', actN: 5, actName: 'Stormwake', scene: 'lastlight' },
  { mission: 'hohenwacht', act: 'Act V', actN: 5, actName: 'Stormwake', scene: 'hohenwacht' },
  { mission: 'stormwake', act: 'Act V', actN: 5, actName: 'Stormwake', scene: 'stormwake' },
];
const ACT_NAMES = ['', 'Act I', 'Act II', 'Act III', 'Act IV', 'Act V'];
// Hazard pay: objective bonuses and the intact-airframe bonus are multiplied
// by this for the act a mission belongs to (kill pay is set per enemy type).
const HAZARD_PAY = [1, 1, 2, 3, 4, 5];
const hazardPay = id => HAZARD_PAY[(campaignEntry(id) || { actN: 1 }).actN] || 1;

// what Kestrel One can rack on day one
const START_KIT = ['single', 'dumbfire', 'bomblets'];

// The Quartermaster's stock: every weapon outside the start kit, plus the
// systems (they don't take a rack). `act`: Bram can't get hold of it until
// that act of the campaign. Pay grows act by act (longer missions, tougher
// enemies, hazard pay), so later stock costs more; PLAN.md has the model.
const SHOP = [
  // Act I
  { id: 'double', price: 1500 },
  { id: 'heavy', price: 3500 },
  { id: 'cluster', price: 4000 },
  { id: 'seeker', price: 4500 },
  { id: 'rockets', price: 4500 },
  { id: 'flares', price: 5000, system: true },
  { id: 'bombs', price: 5500 },
  { id: 'auto', price: 6500 },
  // Act II
  { id: 'flak', price: 9000, act: 2 },
  { id: 'jdam', price: 10000, act: 2 },
  { id: 'micro', price: 12000, act: 2 },
  { id: 'moab', price: 15000, act: 2 },
  // Act III
  { id: 'napalm', price: 22000, act: 3 },
  { id: 'smart', price: 23000, act: 3 },
  { id: 'rotary', price: 24000, act: 3 },
  { id: 'volley', price: 25000, act: 3 },
  { id: 'ecm', price: 26000, act: 3, system: true },
  // Act IV
  { id: 'pulse', price: 34000, act: 4 },
  { id: 'tracker', price: 36000, act: 4 },
  { id: 'split', price: 38000, act: 4 },
  { id: 'scythe', price: 39000, act: 4 },
  { id: 'hammer', price: 40000, act: 4 },
  { id: 'arc', price: 42000, act: 4 },
  // Act V
  { id: 'pdl', price: 45000, act: 5, system: true },
  { id: 'rail', price: 50000, act: 5 },
  { id: 'burst', price: 52000, act: 5 },
  { id: 'emp', price: 55000, act: 5 },
  { id: 'strike', price: 56000, act: 5 },
  { id: 'plasma', price: 58000, act: 5 },
  { id: 'drones', price: 60000, act: 5 },
];
const SYSTEMS = {
  flares: {
    name: 'Flare dispenser', short: 'FLARES', tag: 'Shakes off guided missiles',
    desc: 'A pod of decoy flares under the tail. Fire one and every guided missile chasing you or your wingman loses its lock and flies wide. Six flares a sortie, so save them for when the missiles are close. Fitted to the jet; it does not use a weapon rack.',
    quip: "Hot magnesium and a prayer. Pop them when the missile's close enough to smell, not before.",
    shopQuip: "Flares! Now you've got a way out when they put a seeker on your tail. Press F.",
    count: 6,
    rows() { return [['Per sortie', this.count / 10, `${this.count} flares`], ['Use', 0.5, 'Press F or Shift']]; },
  },
  ecm: {
    name: 'ECM pod', short: 'ECM', tag: 'Jams guided missiles at launch', tier: 3,
    desc: "A jamming pod under the belly. Every guided missile fired at you has a one-in-four chance of losing its lock the moment it leaves the rail: it wanders off on its own and burns out. It won't fool the marked missiles they send after ground units. Always on once fitted.",
    quip: "Hums like a fridge and makes their seekers see ghosts. Don't ask me how; Tinker wired it.",
    shopQuip: "ECM's bolted on. One in four of their seekers won't know where you are. The other three will.",
    chance: 1 / 4, wing: false,
    rows() {
      return [['Jams', this.chance * 2, this.chance > 0.3 ? 'One guided missile in three' : 'One guided missile in four'],
        ['Covers', this.wing ? 1 : 0.5, this.wing ? 'You and Tinker' : 'You only']];
    },
  },
  pdl: {
    name: 'Point-defence laser', short: 'PD LASER', tag: 'Shoots down missiles near you', tier: 5,
    desc: 'A small laser turret on the spine. Every 2 seconds it can snap at the nearest guided missile that gets close to you and burn it out of the air. It won\'t stop a swarm on its own, but it takes the edge off. Always on once fitted.',
    quip: "Fire control off their own air-defence sites. It's twitchy, but so am I.",
    shopQuip: "Turret's on the spine. It'll handle the odd missile; you handle the rest.",
    reload: 2.0, reach: 200,
    rows() { return [['Rate', 0.7 / this.reload, `One missile every ${this.reload}s`], ['Reach', this.reach / 300, 'Close in']]; },
  },
};
const shopItem = id => SHOP.find(s => s.id === id);
// display info for anything the Quartermaster sells
function itemInfo(id) {
  if (SYSTEMS[id]) return Object.assign({ slot: 'system' }, SYSTEMS[id]);
  const slot = SLOTS.find(k => WEAPONS[k][id]);
  return Object.assign({ slot }, WEAPONS[slot][id]);
}

const campaignEntry = id => CAMPAIGN.find(e => e.mission === id);
const missionNumber = id => CAMPAIGN.findIndex(e => e.mission === id) + 1;

// Progress is kept as the missions won, so a mission added to the story
// later (Lantern went in before Crucible) comes up in its place instead of
// shifting everyone along. Saves from before kept only a count, `idx`, into
// the campaign as it stood then.
const CAMPAIGN_V2 = ['saltline', 'holloway', 'undertow', 'greywater', 'anvil', 'switchback', 'crucible'];
const wonList = c => (Array.isArray(c.won) ? c.won : CAMPAIGN_V2.slice(0, clamp(c.idx | 0, 0, CAMPAIGN_V2.length)));
// the first mission not yet won (CAMPAIGN.length once every one is)
function campaignIdx(c) {
  const won = wonList(c), i = CAMPAIGN.findIndex(e => !won.includes(e.mission));
  return i < 0 ? CAMPAIGN.length : i;
}

// NG+: once the campaign is won, the whole war can be flown again in a
// tougher form (ngp.js). It's a second track through the same missions: its
// own progress and scenes seen (s.ngp), with the hangar, the Quartermaster,
// credits and the intelligence file shared with the first. s.tier says which
// track the hub is on: 'regular' or 'ngp'. Freeplay flies the same one.
const Tier = {
  // open for good once the first campaign has been won
  open(s = Store.load()) { return !!s.ngpOpen || campaignIdx(s.campaign || {}) >= CAMPAIGN.length; },
  ngp(s = Store.load()) { return s.tier === 'ngp' && this.open(s); },
  set(t) {
    const s = Store.load();
    if (t === 'ngp' && !this.open(s)) return;
    s.tier = t === 'ngp' ? 'ngp' : 'regular';
    if (s.tier === 'ngp') { s.ngpOpen = true; s.ngp = Object.assign({ won: [], seen: [] }, s.ngp || {}); }
    Store.save(s);
  },
  label(s) { return this.ngp(s) ? 'NG+' : 'Regular'; },
};

const Progress = {
  // ups: weapon and system upgrades bought; frame: airframe tier bought per
  // line. off: bought upgrades and systems switched off in the hangar; fit:
  // airframe lines flown at a lower tier than bought.
  fresh() { return { idx: 0, won: [], seen: [], owned: [], ups: [], frame: {}, off: [], fit: {}, codex: {} }; },
  get() {
    const s = Store.load(), raw = s.campaign || {};
    const c = Object.assign(this.fresh(), raw);
    // older saves unlocked weapons by winning missions: keep what was earned
    if (Array.isArray(raw.unlocked)) { for (const id of raw.unlocked) if (!c.owned.includes(id)) c.owned.push(id); delete c.unlocked; }
    c.won = wonList(raw).slice();
    c.idx = campaignIdx(c);
    if (!Array.isArray(c.ups)) c.ups = [];
    if (!c.frame || typeof c.frame !== 'object') c.frame = {};
    if (!Array.isArray(c.off)) c.off = [];
    if (!c.fit || typeof c.fit !== 'object') c.fit = {};
    // NG+: the missions won and scenes seen are its own; the rest is shared
    if (Tier.ngp(s)) {
      const n = s.ngp || {};
      c.won = Array.isArray(n.won) ? n.won.slice() : [];
      c.seen = Array.isArray(n.seen) ? n.seen.slice() : [];
      c.idx = campaignIdx(c);
    }
    return c;
  },
  put(c) {
    const s = Store.load();
    if (Tier.ngp(s)) {
      // (the first campaign's record stays as it was)
      const reg = s.campaign || {};
      s.ngp = { won: c.won.slice(), seen: c.seen.slice() };
      s.campaign = Object.assign({}, c, { won: wonList(reg).slice(), seen: (reg.seen || []).slice() });
      s.campaign.idx = campaignIdx(s.campaign);
    } else s.campaign = c;
    Store.save(s);
  },
  // the campaign mission up next, or null once every built mission is won
  entry() { return CAMPAIGN[this.get().idx] || null; },
  done() { return this.get().idx >= CAMPAIGN.length; },
  seen(sceneId) { return this.get().seen.includes(sceneId); },
  markSeen(sceneId) {
    const c = this.get();
    if (!c.seen.includes(sceneId)) { c.seen.push(sceneId); this.put(c); }
  },
  // A win on the current campaign mission moves the campaign on, to the
  // first mission not yet won.
  // Returns what changed, or null if the win didn't count (a replay).
  complete(missionId) {
    const c = this.get(), e = CAMPAIGN[c.idx];
    if (!e || e.mission !== missionId) return null;
    if (!c.won.includes(missionId)) c.won.push(missionId);
    c.idx = campaignIdx(c);
    this.put(c);
    return { next: CAMPAIGN[c.idx] || null };
  },
  // progress, scenes, purchases and credits start over; stats are kept
  // (NG+ starts its own track over and keeps everything else)
  restart() {
    const s = Store.load();
    if (Tier.ngp(s)) s.ngp = { won: [], seen: [] };
    else { s.campaign = this.fresh(); s.credits = 0; s.loadout = null; }
    Store.save(s);
  },
  owns(id) { return START_KIT.includes(id) || this.get().owned.includes(id); },
  has(id) { return this.owns(id); },
  // the act the campaign has reached (the last one once it's all flown)
  // (in NG+ the war's been won once: Bram has everything in stock)
  act() { if (Tier.ngp()) return CAMPAIGN[CAMPAIGN.length - 1].actN; const c = this.get(); return CAMPAIGN[Math.min(c.idx, CAMPAIGN.length - 1)].actN; },
  inStock(id) { const it = shopItem(id); return !!it && !(it.act > this.act()); },
  // 'ok', 'owned', 'poor', 'later' (not in stock until a later act) or 'none'
  canBuy(id) {
    const it = shopItem(id);
    if (!it) return 'none';
    if (this.owns(id)) return 'owned';
    if (!this.inStock(id)) return 'later';
    return Store.load().credits >= it.price ? 'ok' : 'poor';
  },
  buy(id) {
    if (this.canBuy(id) !== 'ok') return false;
    const s = Store.load(), it = shopItem(id);
    s.credits -= it.price;
    const c = Object.assign(this.fresh(), s.campaign || {});
    if (!c.owned.includes(id)) c.owned.push(id);
    c.off = (c.off || []).filter(x => x !== id);
    s.campaign = c;
    Store.save(s);
    return true;
  },
  affordable() { return SHOP.filter(it => this.canBuy(it.id) === 'ok'); },
  // the act an item comes into stock (1: from the start)
  itemAct(id) { const it = shopItem(id); return (it && it.act) || 1; },
  // Brings an older save up to SAVE_VERSION.
  //   v1  saves from before the campaign existed: the old loadout becomes the
  //       freeplay loadout (it may hold weapons the campaign doesn't own
  //       yet); the double gun leaves the start kit.
  //   v2  upgrades: the campaign gains `ups` and `frame`, freeplay gains
  //       `freeUps` and `freeFrame`.
  //   v3  the ammo pass: Deep rails becomes Shrapnel warheads and Ammo bays
  //       becomes Arming speed; whatever was bought carries over.
  //   v4  fire suppression moves from the systems to the airframe: owning it
  //       is tier 1, either of its two old upgrades tier 2; switched off
  //       stays switched off.
  migrate() {
    const s = Store.load();
    if (s.freeLoadout === undefined) {
      s.freeLoadout = s.loadout ? Object.assign({}, s.loadout) : null;
      Store.save(s);
    }
    if (s.campaign && s.campaign.unlocked) this.put(this.get());
    // The double gun used to be in the start kit. A campaign already under
    // way keeps it; a new one has to buy it.
    const s2 = Store.load();
    if (!s2.kit2) {
      s2.kit2 = true;
      const c = s2.campaign;
      if (c && (c.idx > 0 || (c.owned && c.owned.length))) {
        c.owned = c.owned || [];
        if (!c.owned.includes('double')) c.owned.push('double');
      }
      Store.save(s2);
    }
    const s3 = Store.load();
    if ((s3.version | 0) < SAVE_VERSION) {
      if ((s3.version | 0) < 2) {
        if (s3.campaign) s3.campaign = Object.assign(this.fresh(), s3.campaign, { ups: s3.campaign.ups || [], frame: s3.campaign.frame || {} });
        s3.freeUps = s3.freeUps || [];
        s3.freeFrame = s3.freeFrame || {};
      }
      const ren = L => (Array.isArray(L) ? L.map(id => (id === 'volley_deep' ? 'volley_shrapnel' : id)) : L);
      const reFrame = f => { if (f && typeof f === 'object' && f.bays !== undefined) { f.arming = f.bays; delete f.bays; } };
      const c = s3.campaign;
      if (c) { c.ups = ren(c.ups); c.off = ren(c.off); reFrame(c.frame); reFrame(c.fit); }
      s3.freeUps = ren(s3.freeUps); reFrame(s3.freeFrame);
      if (s3.virt) { s3.virt.ups = ren(s3.virt.ups); reFrame(s3.virt.frame); }
      if ((s3.version | 0) < 4) {
        const FS = ['firesup_halon', 'firesup_quick'], up2 = L => (L || []).some(id => FS.includes(id));
        const noFs = L => (L || []).filter(id => id !== 'firesup' && !FS.includes(id));
        if (c) {
          c.frame = c.frame || {};
          if ((c.owned || []).includes('firesup')) c.frame.firesup = Math.max(c.frame.firesup | 0, 1 + up2(c.ups));
          if ((c.off || []).includes('firesup')) { c.fit = c.fit || {}; c.fit.firesup = 0; }
          c.owned = noFs(c.owned); c.ups = noFs(c.ups); c.off = noFs(c.off);
        }
        // (freeplay and the simulator had it fitted unless it was switched off)
        s3.freeFrame = s3.freeFrame || {};
        if (!(s3.freeOff || []).includes('firesup')) s3.freeFrame.firesup = 1 + up2(s3.freeUps);
        s3.freeOff = noFs(s3.freeOff); s3.freeUps = noFs(s3.freeUps);
        if (s3.virt) {
          s3.virt.frame = s3.virt.frame || {};
          if (!(s3.virt.off || []).includes('firesup')) s3.virt.frame.firesup = 1 + up2(s3.virt.ups);
          s3.virt.off = noFs(s3.virt.off); s3.virt.ups = noFs(s3.virt.ups);
        }
      }
      s3.version = SAVE_VERSION;
      Store.save(s3);
    }
  },
};
const SAVE_VERSION = 4;

// Systems fitted to the jet this sortie: the campaign fits what's bought,
// freeplay everything, either one minus what's switched off in the hangar.
// What you've just bought or upgraded goes straight onto Kestrel One (the
// campaign racks, whichever mode the shop was opened from). Returns true if
// it changed what's in that rack.
function equipBought(item) {
  const info = itemInfo(item);
  if (info.slot === 'system') {
    const s = Store.load(), c = Object.assign(Progress.fresh(), s.campaign || {});
    c.off = (c.off || []).filter(x => x !== item);
    s.campaign = c; Store.save(s);
    return false;
  }
  const was = Loadout.get('campaign')[info.slot];
  Loadout.set(info.slot, item, 'campaign');
  return was !== item;
}

function systemFitted(id, mode = Mode.lo()) {
  if (mode === 'virtual') return Virtual.sysOn(id);
  if (mode === 'freeplay') return !(Store.load().freeOff || []).includes(id);
  const c = Progress.get();
  return Progress.owns(id) && !c.off.includes(id);
}

const Mode = {
  get() { return Store.load().mode === 'freeplay' ? 'freeplay' : 'campaign'; },
  set(m) { const s = Store.load(); s.mode = m === 'freeplay' ? 'freeplay' : 'campaign'; Store.save(s); },
  free() { return this.get() === 'freeplay'; },
  // the loadout the hangar is showing: the mode's own, or the simulator's
  lo() { return typeof Virtual !== 'undefined' && Virtual.on ? 'virtual' : this.get(); },
};

// the mission picked on the freeplay tab
const Freeplay = {
  get() { const id = Store.load().mission; return campaignEntry(id) ? id : CAMPAIGN[0].mission; },
  set(id) { const s = Store.load(); s.mission = id; Store.save(s); },
};

// The mission the next sortie flies in the current mode (null: campaign over).
function currentMissionId() {
  if (Mode.free()) return Freeplay.get();
  const e = Progress.entry();
  return e ? e.mission : null;
}
