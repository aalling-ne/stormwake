'use strict';
// ---------------------------------------------------------------------------
// UI: screen switching, hub (campaign and freeplay), hangar (loadout), side
// panels, pause, debrief, toast, and the painted apron backdrop behind the
// hub. Scenes are in scenes.js.
// ---------------------------------------------------------------------------

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// the price on a locked item, or when it comes into stock
// What the hangar can fit: the simulator's stock, everything (freeplay), or
// what you own (campaign). Systems: yes/no. Airframe lines: the top tier.
const hangarHasSys = id => (Virtual.on ? Virtual.avail(id) : Mode.free() || Progress.owns(id));
const hangarTiers = A => (Virtual.on ? Virtual.maxTier(A) : Mode.free() ? A.tiers.length : Upgrades.tier(A.id));
// An upgrade or tier you could buy, in the hangar: its price, which turns
// into a button to the Quartermaster (open on its item) when you point at it.
const toShop = (item, price) => `<span class="toshop"><em class="price">¢ ${fmt(price)}</em>` +
  `<button type="button" class="ghost qm" data-goshop="${item}">Quartermaster</button></span>`;
function priceTag(id) {
  const it = shopItem(id);
  return Progress.inStock(id) ? '¢ ' + fmt(it.price) : ACT_NAMES[it.act];
}
// Stat bars for anything in the hangar or the shop, with the upgrades in `l`
function statRows(slot, id, l) {
  if (slot === 'frame') return frameLine(id).rows(frameVal(l.frame, id));
  if (slot === 'system') return systemDef(id, l).rows();
  const rows = weaponStats(slot, weaponDef(slot, id, l));
  // missiles and bombs: bosses shrug off half (weapons.js, BOSS_RESIST)
  if (slot === 'main' || slot === 'special') rows.push(['Against bosses', BOSS_RESIST, `Half damage to bosses and their guns`]);
  return rows;
}
// what a rack holds, in the order the hangar and the Quartermaster both list
// it: the start kit, then the stock by act and then by price
const SHOP_ORDER = SHOP.slice().sort((a, b) => (a.act || 1) - (b.act || 1) || a.price - b.price);
const stockFor = slot => START_KIT.filter(id => itemInfo(id).slot === slot).concat(SHOP_ORDER.filter(it => itemInfo(it.id).slot === slot).map(it => it.id));
// (anything a rack has that isn't in the stock list goes at the end, so nothing is lost)
const rackOrder = slot => { const src = slot === 'system' ? SYSTEMS : WEAPONS[slot], ids = stockFor(slot).filter(id => src[id]); return ids.concat(Object.keys(src).filter(id => !ids.includes(id))); };
const itemState = id => (Progress.owns(id) ? 'owned' : Progress.canBuy(id));

const UI = {
  current: null,

  init() {
    this.screens = { hub: $('hub'), scene: $('scene'), hangar: $('hangar'), shop: $('shop'), files: $('files'), codex: $('codex'), game: $('game'), debrief: $('debrief') };
    document.addEventListener('pointermove', e => this.aimBayTurret(e));
    $('btn-files').addEventListener('click', () => { Sfx.ui(); this.show('files'); });
    $('btn-files-back').addEventListener('click', () => { Sfx.ui(); this.show('hub'); });
    $('btn-codex').addEventListener('click', () => { Sfx.ui(); this.show('codex'); });
    $('btn-codex-back').addEventListener('click', () => { Sfx.ui(); this.show('hub'); });
    $('files-list').addEventListener('click', e => {
      const use = e.target.closest('[data-fileuse]'), wipe = e.target.closest('[data-filereset]');
      if (use) this.useFile(+use.dataset.fileuse);
      else if (wipe) this.resetFile(+wipe.dataset.filereset, wipe);
    });
    $('btn-sortie').addEventListener('click', () => App.sortie());
    $('btn-scene').addEventListener('click', () => {
      const id = currentMissionId();
      if (id) { Sfx.ui(); Scene.play(campaignEntry(id).scene, { mode: Mode.get() }); }
      else if (Progress.done()) { Sfx.ui(); Scene.play('epilogue', { mode: 'campaign' }); }
    });
    // NG+: the hub's switch between the two tracks, and the way in once the war's won
    $('btn-tier').addEventListener('click', () => { Sfx.ui(); Tier.set(Tier.ngp() ? 'regular' : 'ngp'); NGP.gear = Tier.ngp(); this.renderHub(); });
    $('btn-ngp').addEventListener('click', () => { Sfx.ui(); Tier.set('ngp'); this.show('hub'); });
    $('btn-restart').addEventListener('click', () => {
      const b = $('btn-restart');
      if (!Progress.done() && !b.classList.contains('armed')) {
        Sfx.ui(); b.classList.add('armed'); b.textContent = Tier.ngp() ? 'Click again: NG+ starts over (purchases and credits are kept)' : 'Click again: progress, purchases and credits reset';
        clearTimeout(this.restartT);
        this.restartT = setTimeout(() => this.renderHub(), 4000);
        return;
      }
      Sfx.ui(); Progress.restart(); this.show('hub');
    });
    $('modes').addEventListener('click', e => {
      const b = e.target.closest('[data-mode]');
      if (!b) return;
      Sfx.ui(); Mode.set(b.dataset.mode); this.show('hub');
    });
    $('track').addEventListener('click', e => {
      const b = e.target.closest('[data-op]');
      if (!b) return;
      Sfx.ui(); Freeplay.set(b.dataset.op); this.renderHub();
    });
    $('diff-opts').innerHTML = Object.entries(DIFFICULTY).map(([id, d]) =>
      `<button type="button" data-diff="${id}" aria-pressed="false">${esc(d.name)}</button>`).join('');
    $('diff-opts').addEventListener('click', e => {
      const b = e.target.closest('[data-diff]');
      if (!b) return;
      Sfx.ui(); Difficulty.set(b.dataset.diff); this.renderHub();
    });
    document.querySelectorAll('.fac[data-msg]').forEach(b => b.addEventListener('click', () => { Sfx.ui(); this.toast(b.dataset.msg); }));
    $('btn-shop').addEventListener('click', () => { Sfx.ui(); this.show('shop'); });
    $('btn-shop-back').addEventListener('click', () => { Sfx.ui(); this.show('hub'); });
    $('btn-shop-hangar').addEventListener('click', () => { Sfx.ui(); this.show('hangar'); });
    this.buildShop();
    $('btn-hangar').addEventListener('click', () => { Sfx.ui(); this.show('hangar'); });
    $('btn-ngp-notice').addEventListener('click', () => {
      Sfx.ui(); $('ngp-notice').hidden = true;
      const s = Store.load(); s.ngpHangarSeen = true; Store.save(s);
    });
    // in the virtual hangar, Back returns to the real hangar and its loadout
    $('btn-hangar-back').addEventListener('click', () => {
      Sfx.ui();
      if (Virtual.on) { Virtual.exit(); this.hangarSel = null; this.show('hangar'); } else this.show('hub');
    });
    $('btn-hangar-shop').addEventListener('click', () => { Sfx.ui(); this.shopSel = this.pinned()[1]; this.show('shop'); });
    $('btn-hangar-virtual').addEventListener('click', () => { Sfx.ui(); Virtual.enter(); this.hangarSel = null; this.show('hangar'); });
    $('btn-hangar-launch').addEventListener('click', () => (Virtual.on ? App.launchVirtual() : App.sortie()));
    this.buildRacks();
    $('btn-mute').addEventListener('click', () => { Sfx.toggleMute(); this.syncMute(); });
    $('btn-crt').addEventListener('click', () => { Sfx.ui(); App.toggleCrt(); });
    // fullscreen, like F11 (hidden where the page isn't allowed it, e.g. some embeds)
    const d = document;
    $('btn-full').hidden = !(d.fullscreenEnabled || d.webkitFullscreenEnabled);
    $('btn-full').addEventListener('click', () => {
      Sfx.ui();
      const el = d.documentElement;
      let p;
      if (d.fullscreenElement || d.webkitFullscreenElement) p = (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      if (p && p.catch) p.catch(() => this.toast('Fullscreen was refused by the browser. Try F11.'));
    });
    d.addEventListener('fullscreenchange', () => this.syncFull());
    d.addEventListener('webkitfullscreenchange', () => this.syncFull());
    this.syncFull();
    $('btn-resume').addEventListener('click', () => Game.togglePause());
    $('btn-abort').addEventListener('click', () => Game.abort());
    $('btn-return').addEventListener('click', () => { Sfx.ui(); this.show('hub'); });
    $('btn-checkpoint').addEventListener('click', () => { Sfx.ui(); Checkpoint.restore(); });
    this.syncMute();
    this.syncCrt();
  },

  show(name) {
    NGP.gear = Tier.ngp();   // (the hangar and shop show NG+ weapons on the NG+ track)
    // the virtual loadout only lives in the hangar and the simulator
    if (Virtual.on && name !== 'hangar' && name !== 'game') { Virtual.exit(); this.hangarSel = null; }
    // the campaign's next scene plays on the way into the hub, once
    if (name === 'hub' && this.autoScene()) return;
    for (const [k, el] of Object.entries(this.screens)) el.classList.toggle('active', k === name);
    this.current = name;
    if (name === 'hub') { this.renderHub(); drawHubBg(); Sfx.music('hub'); }
    if (name === 'hangar') { this.renderHangar(); Sfx.music('hub'); this.ngpNotice(); }
    if (name === 'shop') { this.shopFocused = false; this.renderShop(); Sfx.music('hub'); }
    if (name === 'files') { this.renderFiles(); Sfx.music('hub'); }
    if (name === 'codex') { renderCodex(); this.screens.codex.scrollTop = 0; Sfx.music('hub'); }
    if (name === 'scene') Sfx.music('brief');
    App.onScreen(name);
  },

  autoScene() {
    if (Mode.free()) return false;
    const e = Progress.entry();
    // the war won: the ending plays once, the first time back at base
    if (!e) return Progress.done() && !Progress.seen('epilogue') && Scene.play('epilogue', { mode: 'campaign' });
    if (Progress.seen(e.scene)) return false;
    return Scene.play(e.scene, { mode: 'campaign' });
  },

  renderHub() {
    const s = Store.load(), l = Loadout.get(), free = Mode.free(), c = Progress.get(), id = currentMissionId();
    $('file-label').textContent = `${Store.slot} of ${Store.FILES}`;
    $('hub-credits').textContent = '¢ ' + fmt(s.credits);
    { const n = Object.keys(c.codex || {}).filter(k => Codex.key(k)).length;
      $('codex-sub').textContent = free ? 'Every enemy type' : n ? `${n} enemy type${n === 1 ? '' : 's'} on file` : 'Enemy forces on file'; }
    $('hub-sorties').textContent = fmt(s.sorties);
    const ngp = Tier.ngp(s), tag = ngp ? 'NG+ · ' : '';
    $('btn-tier').hidden = !Tier.open(s);
    $('btn-tier').setAttribute('aria-pressed', String(ngp));
    $('btn-tier').classList.toggle('ngp', ngp);
    $('tier-label').textContent = ngp ? 'NG+' : 'Regular';
    // best score: freeplay only, for the mission picked (NG+ keeps its own)
    $('chip-best').hidden = !free || !id;
    if (free && id) { const b = (s.bestBy || {})[bestKey(id, ngp)]; $('hub-best').textContent = b ? fmt(b) : '—'; }
    document.querySelectorAll('#modes [data-mode]').forEach(b => b.setAttribute('aria-selected', String((b.dataset.mode === 'freeplay') === free)));
    // the missions in order: progress in the campaign, a picker in freeplay
    const track = $('track');
    track.classList.toggle('pick', free);
    track.setAttribute('aria-label', free ? 'Mission' : 'Campaign progress');
    // grouped by act; an act's name shows once you've reached it
    let act = 0;
    track.innerHTML = CAMPAIGN.map((e, i) => {
      const M = MISSIONS[e.mission], n = i + 1;
      let head = '';
      if (e.actN !== act) {
        act = e.actN;
        const open = free || CAMPAIGN.some((q, j) => q.actN === act && (c.won.includes(q.mission) || j === c.idx));
        head = `<h3>${esc(e.act)}${open ? ` <small>· ${esc(e.actName)}</small>` : ''}</h3>`;
      }
      if (free) return head + `<button type="button" data-op="${e.mission}" aria-pressed="${e.mission === id}" title="Mission ${n}: ${esc(M.name)}"><small>${n}</small><b>${esc(M.hub.tab)}</b></button>`;
      const st = c.won.includes(e.mission) ? 'done' : i === c.idx ? 'now' : 'locked';
      const tag = { done: 'Flown', now: 'Next', locked: 'Locked' }[st];
      return head + `<span class="${st}" title="Mission ${n}: ${tag}"><small>${n}</small><b>${st === 'locked' ? 'Classified' : esc(M.hub.tab)}</b><i class="sr-only"> (${tag})</i></span>`;
    }).join('');

    const body = ['brief-objs', 'brief-loadout', 'brief-diff', 'brief-hint', 'brief-where'];
    $('btn-restart').classList.remove('armed');
    $('btn-restart').textContent = ngp ? 'Restart NG+' : 'Restart campaign';
    $('btn-ngp').hidden = true;
    if (!id) {
      // the campaign is won (NG+ waits for a second go)
      $('brief-kicker').textContent = ngp ? 'NG+ complete · The war is won again' : 'Campaign complete · The war is over';
      $('brief-title').textContent = 'Stormwake';
      $('brief-story').textContent = ngp
        ? `Kestrel flew the whole war a second time, against Falcon Wing's colours and heavier guns, and brought it home again. Watch the ending, fly any NG+ mission in Freeplay, or start NG+ over.`
        : `Hohenwacht took the terms under the storm, and the Directorate signed at dawn. Kestrel flew ${fmt(s.sorties)} sortie${s.sorties === 1 ? '' : 's'} from the Merrow coast to the Wacht. Watch the ending again, fly any mission in Freeplay, start the campaign over, or begin NG+: the whole war again from the first sortie, tougher, with elite enemies in Falcon Wing colours, heavier bosses and your early weapons brought up to the late war's. You keep everything you've bought, and it all pays half again as much. Campaign, at the top of the hub, switches between the two.`;
      $('brief-note').hidden = true;
      body.forEach(k => { $(k).hidden = true; });
      $('btn-sortie').hidden = true;
      $('btn-ngp').hidden = ngp;
      $('btn-scene').hidden = false; $('btn-scene').textContent = 'Watch the ending';
      $('btn-restart').hidden = false; $('btn-restart').className = ngp ? 'launch' : 'ghost';
      setTimeout(() => $(ngp ? 'btn-restart' : 'btn-ngp').focus({ preventScroll: true }), 0);
      return;
    }
    body.forEach(k => { $(k).hidden = false; });
    $('btn-scene').textContent = 'Replay briefing';
    $('btn-restart').className = 'ghost';
    const M = MISSIONS[id], hb = M.hub, e = campaignEntry(id), n = missionNumber(id);
    $('brief-kicker').textContent = tag + (free
      ? `Freeplay · Mission ${n} · ${e.act} · Sortie ${s.sorties + 1}`
      : `${e.act} · ${e.actName} · Mission ${n} of ${CAMPAIGN.length} · Sortie ${s.sorties + 1}`);
    $('brief-title').textContent = M.name;
    $('brief-where').textContent = hb.where;
    $('brief-story').textContent = hb.story;
    $('brief-objs').innerHTML = hb.objectives.map(o => `<li>${o}</li>`).join('');
    const note = (free ? 'Every weapon, system and upgrade is yours to fit in the hangar. Credits and campaign progress are not affected.' : '') +
      (ngp ? `${free ? ' ' : ''}NG+: elite enemies, heavier bosses and NG+ weapons${free ? '' : ', and everything pays half again as much'}.` : '');
    $('brief-note').textContent = note;
    $('brief-note').hidden = !note;
    $('hangar-op').textContent = tag + (free ? 'Freeplay · ' + M.name : M.name);
    $('hub-loadout').textContent = Loadout.summary(l);
    const dif = Difficulty.get();
    document.querySelectorAll('#diff-opts [data-diff]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.diff === dif)));
    $('diff-note').textContent = DIFFICULTY[dif].note;
    $('hangar-sub').textContent = SLOTS.map(k => WEAPONS[k][l[k]].short.toLowerCase()).join(' · ') + Loadout.systems(l).map(id => ' · ' + SYSTEMS[id].short.toLowerCase()).join('');
    const left = Upgrades.buyables().length, can = Upgrades.affordable().length;
    $('shop-sub').textContent = !left ? 'Sold out until more stock arrives' : can ? `${can} item${can > 1 ? 's' : ''} you can afford` : `${left} item${left > 1 ? 's' : ''} in stock`;
    $('shop-go').className = can ? 'go' : '';
    $('shop-go').textContent = can ? 'Buy' : 'Open';
    $('brief-hint').textContent = 'Guns: Space, Z or left click. Missiles: X or right click. Bombs: C or middle click.' +
      (l.flares ? ' Flares: F or Shift.' : '') + (frameVal(l.frame, 'repair') ? ' Repair kit: R.' : '') + ' Gamepad and touch work too.';
    $('btn-sortie').hidden = false;
    $('sortie-label').textContent = free ? 'Fly this mission' : 'Next sortie';
    $('btn-scene').hidden = free;
    $('btn-restart').hidden = free || c.idx === 0;
    setTimeout(() => $('btn-sortie').focus({ preventScroll: true }), 0);
  },

  // ---- hangar: one weapon from each rack ----
  buildRacks() {
    const host = $('racks');
    host.innerHTML = SLOTS.map(slot => {
      const R = RACKS[slot];
      const opts = rackOrder(slot).map(id => [id, WEAPONS[slot][id]]).map(([id, w]) =>
        `<label class="opt" data-slot="${slot}" data-id="${id}">` +
        `<input type="radio" name="w-${slot}" value="${id}">` +
        `<canvas class="ico" width="36" height="36" data-icon="${id}" aria-hidden="true"></canvas>` +
        `<span><b>${esc(w.name)}</b><small>${esc(w.tag)}</small></span><em></em></label>`).join('');
      return `<fieldset class="rack rack-${slot}"><legend><b>${R.title}</b><small>${R.keys}</small></legend><div class="opts">${opts}</div></fieldset>`;
    }).join('') +
      // systems are fitted once bought: nothing to choose, so no radio
      `<fieldset class="rack rack-system"><legend><b>Systems</b><small id="sys-note">Fitted once bought</small></legend><div class="opts">` +
      rackOrder('system').map(id => [id, SYSTEMS[id]]).map(([id, sy]) =>
        `<div class="opt sys" tabindex="0" data-slot="system" data-id="${id}">` +
        `<canvas class="ico" width="36" height="36" data-icon="${id}" aria-hidden="true"></canvas>` +
        `<span><b>${esc(sy.name)}</b><small>${esc(sy.tag)}</small></span><em></em></div>`).join('') + '</div></fieldset>' +
      // airframe upgrades: fitted once bought (switched in the detail panel)
      `<fieldset class="rack rack-frame"><legend><b>Airframe</b><small id="frame-note">Fitted once bought</small></legend><div class="opts">` +
      AIRFRAME.map(A =>
        `<div class="opt sys frame" tabindex="0" data-slot="frame" data-id="${A.id}">` +
        `<canvas class="ico" width="36" height="36" data-icon="${A.id}" aria-hidden="true"></canvas>` +
        `<span><b>${esc(A.name)}</b><small>${esc(A.tag)}</small></span><em></em></div>`).join('') + '</div></fieldset>';
    host.querySelectorAll('canvas.ico').forEach(c => drawWeaponIcon(c, c.dataset.icon));
    host.addEventListener('change', e => {
      const slot = e.target.name.slice(2);
      Loadout.set(slot, e.target.value);
      Sfx.ui();
      this.hangarSel = [slot, e.target.value];
      this.inspect(slot, e.target.value);
      this.syncHangar();
    });
    host.querySelectorAll('.opt').forEach(o => {
      o.addEventListener('mouseenter', () => this.inspect(o.dataset.slot, o.dataset.id));
      o.addEventListener('focusin', () => this.inspect(o.dataset.slot, o.dataset.id));
    });
    // a click pins the detail panel to that item (so you can reach its upgrades)
    host.addEventListener('click', e => {
      const o = e.target.closest('.opt');
      if (!o || e.target.closest('input')) return;
      if (o.matches('.sys')) this.flipKit(o);
      // anything else (a weapon, owned or not): pin its card; picking an owned
      // one is the radio's change event
      else { this.hangarSel = [o.dataset.slot, o.dataset.id]; this.inspect(o.dataset.slot, o.dataset.id); this.markPinned(); }
    });
    host.addEventListener('keydown', e => {
      const o = e.target.closest('.opt.sys');
      if (o && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.flipKit(o); }
    });
    host.addEventListener('mouseleave', () => this.inspect(...this.pinned()));
    // the detail panel: switch upgrades, systems and airframe tiers on and
    // off (campaign: what you've bought; freeplay: anything), and the way to the shop
    $('wdetail').addEventListener('click', e => {
      const t = e.target.closest('[data-uptoggle]'), f = e.target.closest('[data-frameset]'), sy = e.target.closest('[data-systoggle]'), gs = e.target.closest('[data-goshop]');
      if (t) Upgrades.toggle(t.dataset.uptoggle);
      else if (f) Upgrades.setTier(f.dataset.frameset, +f.dataset.tier);
      else if (sy) Upgrades.sysToggle(sy.dataset.systoggle);
      else if (gs) { Sfx.ui(); this.shopSel = gs.dataset.goshop; this.show('shop'); return; }
      else return;
      Sfx.ui(); this.inspect(...this.pinned()); this.syncHangar();
      // keep keyboard focus on the same toggle after the card redraws
      const key = t ? `[data-uptoggle="${t.dataset.uptoggle}"]` : f ? `[data-frameset="${f.dataset.frameset}"][data-n="${f.dataset.n}"]` : `[data-systoggle="${sy.dataset.systoggle}"]`;
      const again = $('wdetail').querySelector(key);
      if (again) again.focus({ preventScroll: true });
    });
  },
  // what the detail panel shows when nothing is hovered: the last item clicked
  // Clicking a system switches it on or off; clicking an airframe line steps
  // it up a tier, and past the top tier switches it off. Either way its card
  // is pinned, for its upgrades and tier buttons. Kit you can't fit yet just
  // opens its card (with the way to the Quartermaster).
  flipKit(o) {
    const slot = o.dataset.slot, id = o.dataset.id;
    this.hangarSel = [slot, id];
    if (slot === 'system' && hangarHasSys(id)) { Upgrades.sysToggle(id); Sfx.ui(); }
    else if (slot === 'frame') {
      const top = hangarTiers(frameLine(id));
      if (top) { Upgrades.setTier(id, (Upgrades.fitTier(id) + 1) % (top + 1)); Sfx.ui(); }
    }
    this.inspect(slot, id);
    this.syncHangar();
  },

  pinned() {
    const sel = this.hangarSel || ['gun', Loadout.get().gun];
    return sel;
  },
  // the dashed outline on the tile whose card is pinned, owned or not
  markPinned() {
    const [slot, id] = this.pinned();
    document.querySelectorAll('#racks .opt').forEach(o => o.classList.toggle('pinned', o.dataset.slot === slot && o.dataset.id === id));
  },

  // the first time this pilot file opens the hangar in NG+: what's changed
  ngpNotice() {
    const show = NGP.gear && !Virtual.on && !Store.load().ngpHangarSeen;
    $('ngp-notice').hidden = !show;
    if (show) setTimeout(() => $('btn-ngp-notice').focus(), 0);
  },

  renderHangar() {
    const l = Loadout.get(), virt = Virtual.on;
    $('hangar').classList.toggle('virtual', virt);
    $('hangar-kicker').hidden = virt; $('hangar-vkicker').hidden = !virt;
    $('hangar-title').textContent = virt ? 'Virtual hangar' : 'Hangar';
    $('btn-hangar-back').textContent = virt ? 'Back to hangar' : 'Back to hub';
    $('btn-hangar-virtual').hidden = virt;
    $('hangar-launch-text').textContent = virt ? 'Start virtual sortie' : 'Next sortie';
    $('hangar-desc').textContent = virt ? (Mode.free()
      ? 'A trial loadout for the simulator: everything in the game can be fitted. Fly it against endless random targets. You can\'t be hurt, racks refill when they run dry, and nothing is paid.'
      : `A trial loadout for the simulator: anything the Quartermaster stocks by ${ACT_NAMES[Progress.act()]} can be fitted, bought or not. Fly it against endless random targets. You can't be hurt, racks refill when they run dry, and nothing is paid.`)
      : Mode.free()
      ? 'Freeplay: every weapon is unlocked. One weapon from each rack. Missiles and bombs are limited per sortie. Your choice is saved as you go.'
      : 'Arm Kestrel One: one weapon from each rack. Buy more from the Quartermaster. Missiles and bombs are limited per sortie. Your choice is saved as you go.';
    for (const slot of SLOTS) {
      const inp = document.querySelector(`input[name="w-${slot}"][value="${l[slot]}"]`);
      if (inp) inp.checked = true;
    }
    if (!virt) $('hangar-desc').textContent += Mode.free()
      ? ' Click any weapon, system or airframe upgrade to open its card, where you can switch it and its upgrades on or off.'
      : ' Upgrades and systems you buy are fitted. To fly without one, click it and switch it off on its card.';
    $('sys-note').textContent = 'Click one to switch it on or off';
    $('frame-note').textContent = 'Click to step up a tier, then off';
    // the detail panel starts on the equipped gun (or whatever was pinned last)
    if (!this.hangarSel || (SLOTS.includes(this.hangarSel[0]) && !Loadout.allowed(...this.hangarSel))) this.hangarSel = ['gun', l.gun];
    this.inspect(...this.pinned());
    this.syncHangar();
    setTimeout(() => { const i = document.querySelector('input[name="w-gun"]:checked'); if (i) i.focus({ preventScroll: true }); }, 0);
  },

  syncHangar() {
    const l = Loadout.get();
    document.querySelectorAll('#racks .opt').forEach(o => {
      const em = o.querySelector('em'), it = shopItem(o.dataset.id);
      if (o.dataset.slot === 'frame') {
        const A = frameLine(o.dataset.id), t = Upgrades.fitTier(A.id), own = hangarTiers(A);
        const T = A.tiers[0], later = !own && T.act > Progress.act();
        o.classList.toggle('on', t > 0);
        o.classList.toggle('later', later);
        em.textContent = t ? (A.tiers.length > 1 ? 'Tier ' + ROMAN[t] : 'Fitted') : own ? 'Off' : later ? ACT_NAMES[T.act] : '¢ ' + fmt(T.price);
        em.className = t ? '' : own ? 'off' : 'price';
        return;
      }
      if (o.dataset.slot === 'system') {
        const on = !!l[o.dataset.id], have = hangarHasSys(o.dataset.id);
        o.classList.toggle('on', on);
        o.classList.toggle('later', !have && !Progress.inStock(o.dataset.id));
        em.textContent = on ? 'Fitted' : have ? 'Off' : priceTag(o.dataset.id);
        em.className = on ? '' : have ? 'off' : 'price';
        return;
      }
      const ok = Loadout.allowed(o.dataset.slot, o.dataset.id);
      o.classList.toggle('on', l[o.dataset.slot] === o.dataset.id);
      o.classList.toggle('locked', !ok);
      o.classList.toggle('later', !ok && !Progress.inStock(o.dataset.id));
      o.querySelector('input').disabled = !ok;
      em.textContent = ok ? 'Equipped' : it ? priceTag(o.dataset.id) : 'Locked';
      em.className = ok ? '' : 'price';
    });
    const tg = weaponDef('gun', l.gun, l), T = this.bayTurret;
    T.ang = tg.track ? clamp(T.ang, -tg.track, tg.track) : 0; T.want = clamp(T.want, -(tg.track || 0), tg.track || 0);
    drawHangarJet($('hangar-jet'), l, T.ang); T.drawn = T.ang;
    $('bay-loadout').textContent = Loadout.summary(l);
    this.markPinned();
  },

  // The auto-gun's and tracking railgun's turret follows the pointer in the
  // bay, inside the gun's real traverse and at its real slew rate.
  bayTurret: { ang: 0, want: 0, drawn: 0, raf: 0, last: 0 },
  aimBayTurret(e) {
    if (this.current !== 'hangar') return;
    const l = Loadout.get(), g = weaponDef('gun', l.gun, l);
    if (!g.track) return;
    const r = $('hangar-jet').getBoundingClientRect();
    if (!r.width) return;
    const px = r.left + r.width / 2, py = r.top + r.height * (HANGAR_JET_Y + 2 * GUN_TURRET.auto.y) / 190;
    const T = this.bayTurret;
    // a pointer behind the turret swings it hard over to that side
    T.want = clamp(Math.atan2(e.clientX - px, Math.max(py - e.clientY, 1)), -g.track, g.track);
    if (!T.raf && Math.abs(T.want - T.ang) > 0.002) { T.last = performance.now(); T.raf = requestAnimationFrame(t => this.stepBayTurret(t)); }
  },
  stepBayTurret(t) {
    const T = this.bayTurret, l = Loadout.get(), g = weaponDef('gun', l.gun, l);
    T.raf = 0;
    if (this.current !== 'hangar' || !g.track) return;
    const dt = Math.min(0.05, Math.max(0, (t - T.last) / 1000)); T.last = t;
    T.ang = turnToward(T.ang, T.want, (g.slew || 6) * dt);
    const settled = Math.abs(T.want - T.ang) < 1e-4;
    if (Math.abs(T.ang - T.drawn) > 0.015 || settled && T.ang !== T.drawn) { drawHangarJet($('hangar-jet'), l, T.ang); T.drawn = T.ang; }
    if (!settled) T.raf = requestAnimationFrame(t2 => this.stepBayTurret(t2));
  },

  // detail card for the weapon under the cursor / focus, or the last one picked
  inspect(slot, id) {
    if (slot === 'frame') { $('wdetail').innerHTML = this.frameCard(id, 'hangar'); drawWeaponIcon($('wdetail').querySelector('canvas'), id); return; }
    const sys = slot === 'system', l = Loadout.get();
    const w = sys ? SYSTEMS[id] : WEAPONS[slot][id];
    const on = sys ? !!l[id] : l[slot] === id, ok = sys ? hangarHasSys(id) : Loadout.allowed(slot, id);
    const it = shopItem(id);
    // the simulator lets you try what you haven't bought: say so
    const trial = Virtual.on && ok && !Mode.free() && !START_KIT.includes(id) && !Progress.owns(id) ? ' · Trial' : '';
    const state = (on ? (sys ? ' · Fitted' : ' · Equipped') : ok ? (sys ? ' · Off' : '') : ' · Not owned') + trial;
    const lock = ok ? (sys ? `<div class="wd-buy"><button type="button" class="tog${on ? ' on' : ''}" data-systoggle="${id}" aria-pressed="${on}">${on ? 'Fitted' : 'Off'}</button>` +
      `<small>${on ? 'Click to fly without it.' : 'Switched off: click to fit it again.'}</small></div>` : '') : it && !Progress.inStock(id)
      ? `<p class="wd-lock">Not in stock yet. Bram can't get hold of it until ${ACT_NAMES[it.act]}. Try it in Freeplay.</p>`
      : `<div class="wd-buy"><button class="ghost" type="button" data-goshop="${id}">Quartermaster</button>` +
      `<small>${it ? `¢ ${fmt(it.price)} · you have ¢ ${fmt(Store.load().credits)}` : 'Not for sale yet'}</small></div>`;
    $('wdetail').innerHTML = this.itemCard({
      kicker: (sys ? 'Systems' : RACKS[slot].title) + state, w, rows: statRows(slot, id, l),
      extra: lock, after: this.upgradeBlock(id, 'hangar'), quip: w.quip, ngp: sys ? '' : ngpGearTag(id),
    });
    drawWeaponIcon($('wdetail').querySelector('canvas'), id);
  },

  // the detail card shared by the hangar and the Quartermaster
  itemCard({ kicker, w, rows, extra = '', after = '', quip, ngp = '' }) {
    const stats = rows.map(([label, v, text]) => {
      const n = Math.max(v > 0 ? 1 : 0, Math.round(clamp(v, 0, 1) * 10));
      return `<div><dt>${label}</dt><dd><span class="segs" aria-hidden="true">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(10 - n)}</span><b>${esc(text)}</b></dd></div>`;
    }).join('');
    return `<div class="wd-head"><canvas class="ico big" width="36" height="36" aria-hidden="true"></canvas>` +
      `<div><p class="kicker">${esc(kicker)}</p><h3>${esc(w.name)}</h3></div></div>` + extra +
      `<p class="wd-desc">${esc(w.desc)}</p>` + (ngp ? `<p class="wd-ngp"><b>NG+</b> ${esc(ngp)}</p>` : '') + `<dl class="wd-stats">${stats}</dl>` + after +
      `<blockquote class="wd-quip"><img src="${this.bramFace || (this.bramFace = PORTRAITS.bram.toDataURL())}" alt=""><div><cite>${esc(CAST.bram.name)}</cite><p>${esc(quip)}</p></div></blockquote>`;
  },

  // A weapon's or system's two upgrades. Shop: buy buttons. Hangar: what's
  // fitted (campaign) or toggles (freeplay).
  upgradeBlock(item, where) {
    const ups = Upgrades.list(item);
    if (!ups.length) return '';
    const virt = Virtual.on && where === 'hangar';
    const free = (Mode.free() || virt) && where === 'hangar', hang = where === 'hangar', off = Progress.get().off;
    const li = ups.map(u => {
      let right, cls = '';
      if (virt ? Virtual.availUp(u) : free || (hang && Upgrades.owned(u.id))) {
        const on = Upgrades.fitted(u.id);
        cls = on ? ' owned' : '';
        right = `<button type="button" class="tog${on ? ' on' : ''}" data-uptoggle="${u.id}" aria-pressed="${on}" aria-label="${esc(u.name)}">${on ? 'Fitted' : free ? 'Fit' : 'Off'}</button>`;
      } else {
        const st = Upgrades.canBuy(u.id);
        if (st === 'owned') { cls = ' owned'; right = off.includes(u.id) ? '<em>Owned · off</em>' : '<em class="fit">Fitted</em>'; }
        else if (st === 'later') right = `<em>${ACT_NAMES[Upgrades.act(u)]}</em>`;
        else if (where === 'hangar') right = toShop(item, u.price);
        else if (st === 'need') right = `<em class="price">¢ ${fmt(u.price)}</em>`;
        else right = `<button type="button" class="launch" data-upbuy="${u.id}"${st === 'ok' ? '' : ' disabled'}>¢ ${fmt(u.price)}</button>`;
      }
      return `<li class="upg${cls}"><span><b>${esc(u.name)}</b><small>${esc(u.tag)}</small></span>${right}</li>`;
    }).join('');
    const kind = itemInfo(item).slot === 'system' ? 'system' : 'weapon';
    const nOwn = ups.filter(u => Upgrades.owned(u.id)).length;
    const note = virt ? (Mode.free() ? 'Simulator: fit any of them' : 'Simulator: fit any in stock')
      : free ? 'Freeplay: fit any of them'
      : hang ? (nOwn ? 'Click to switch on or off' : 'From the Quartermaster')
        : !Progress.owns(item) && Progress.inStock(item) ? `Buy the ${kind} first` : '';
    return `<section class="upgs"><h4>Upgrades${note ? ` <small>${note}</small>` : ''}</h4><ul>${li}</ul></section>`;
  },

  // An airframe upgrade: its tiers, with the next one to buy (shop), what's
  // fitted (hangar) or toggles (freeplay hangar).
  frameCard(id, where) {
    const A = frameLine(id), virt = Virtual.on && where === 'hangar', many = A.tiers.length > 1;
    const free = (Mode.free() || virt) && where === 'hangar', hang = where === 'hangar';
    // own: tiers that can be fitted; t: the tier flown (shop: the campaign's)
    const own = virt ? Virtual.maxTier(A) : free ? A.tiers.length : Upgrades.tier(id);
    const t = hang ? Upgrades.fitTier(id) : Upgrades.campaignFrame()[id] | 0;
    const li = A.tiers.map((T, i) => {
      const n = i + 1;
      let right;
      if (hang && n <= own) right = `<button type="button" class="tog${n <= t ? ' on' : ''}" data-frameset="${id}" data-n="${n}" data-tier="${n <= t ? n - 1 : n}" aria-pressed="${n <= t}">${n <= t ? 'Fitted' : free ? 'Fit' : 'Off'}</button>`;
      else if (n <= own) right = n <= t ? '<em class="fit">Fitted</em>' : '<em>Owned · off</em>';
      else if (T.act > Progress.act()) right = `<em>${ACT_NAMES[T.act]}</em>`;
      else if (hang) right = toShop(id, T.price);
      else if (n > own + 1) right = `<em class="price">¢ ${fmt(T.price)}</em>`;
      else right = `<button type="button" class="launch" data-framebuy="${id}"${Store.load().credits >= T.price ? '' : ' disabled'}>¢ ${fmt(T.price)}</button>`;
      return `<li class="upg${n <= t ? ' owned' : ''}"><span><b>${esc(many ? `${A.name} ${ROMAN[n]}` : A.name)}</b><small>${esc(A.tierText(T.v))}</small></span>${right}</li>`;
    }).join('');
    const note = virt ? (own ? 'Simulator: fit any tier in stock' : 'Not in stock yet') : free ? 'Freeplay: fit any of them' : hang && own ? (many ? 'Click a tier to fly at it' : 'Click to switch on or off') : hang ? 'From the Quartermaster' : many ? 'Bought in order' : '';
    const state = t ? (many ? ` · Tier ${ROMAN[t]}` : ' · Fitted') : own ? ' · Off' : ' · Not fitted';
    return this.itemCard({
      kicker: (A.wing ? 'Airframe · Tinker' : 'Airframe') + state, w: A,
      rows: A.rows(t ? A.tiers[t - 1].v : A.base),
      after: `<section class="upgs"><h4>${many ? 'Tiers' : 'Upgrade'}${note ? ` <small>${note}</small>` : ''}</h4><ul>${li}</ul></section>`,
      quip: A.quip,
    });
  },

  // ---- pilot files: three saves, switched and reset here ----
  renderFiles() {
    const stat = (k, v) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
    const html = [];
    for (let n = 1; n <= Store.FILES; n++) {
      const raw = Store.peek(n), cur = n === Store.slot;
      // (a file on the NG+ track shows where it is in NG+)
      const ngp = !!raw && Tier.ngp(Object.assign(Store.defaults(), raw));
      const c = (raw && raw.campaign) || {}, idx = campaignIdx(ngp ? { won: (raw.ngp && raw.ngp.won) || [] } : c), e = CAMPAIGN[idx];
      const started = raw && (idx > 0 || (raw.sorties | 0) > 0 || (raw.credits | 0) > 0);
      let title, kicker, stats = '';
      if (!started) { title = cur ? 'New pilot' : 'Empty'; kicker = `Starts at ${CAMPAIGN[0].act} · Mission 1`; }
      else {
        title = e ? MISSIONS[e.mission].name : ngp ? 'NG+ complete' : 'Campaign complete';
        kicker = (ngp ? 'NG+ · ' : '') + (e ? `${e.act} · Mission ${idx + 1} of ${CAMPAIGN.length}` : 'The war is over');
        const kit = (c.owned || []).length + (c.ups || []).length + Object.values(c.frame || {}).reduce((a, t) => a + (t | 0), 0);
        const when = raw.savedAt ? new Date(raw.savedAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '-';
        stats = `<dl class="file-stats">${stat('Credits', '¢ ' + fmt(raw.credits | 0))}${stat('Sorties flown', fmt(raw.sorties | 0))}` +
          `${stat('Bought', `${kit} item${kit === 1 ? '' : 's'}`)}${stat('Difficulty', (DIFFICULTY[raw.difficulty] || DIFFICULTY.normal).name)}` +
          `${stat('Best score', fmt(raw.best | 0))}${stat('Last saved', when)}</dl>`;
      }
      const use = cur ? '<button class="launch" type="button" disabled>In use</button>'
        : `<button class="launch" type="button" data-fileuse="${n}">${started ? 'Fly as this pilot' : 'Start a new pilot'}</button>`;
      const wipe = raw ? `<button class="ghost" type="button" data-filereset="${n}">Reset progress</button>` : '';
      html.push(`<article class="file${cur ? ' cur' : ''}${started ? '' : ' empty'}" role="listitem" aria-label="Pilot file ${n}">` +
        `<header><b>File ${n}</b>${cur ? '<em>In use</em>' : ''}</header>` +
        `<div><p class="kicker">${esc(kicker)}</p><h3>${esc(title)}</h3></div>${stats}` +
        `<div class="file-actions">${use}${wipe}</div></article>`);
    }
    $('files-list').innerHTML = html.join('');
  },
  useFile(n) {
    if (n === Store.slot) return;
    Sfx.ui();
    Store.use(n);
    Progress.migrate();
    this.hangarSel = null; this.shopSel = null;
    this.toast(`Pilot file ${n}.`);
    this.show('hub');
  },
  // two clicks: the first arms the button for a few seconds
  resetFile(n, b) {
    Sfx.ui();
    if (!b.classList.contains('armed')) {
      b.classList.add('armed');
      b.textContent = `Click again to erase file ${n}`;
      clearTimeout(this.fileT);
      this.fileT = setTimeout(() => { if (this.current === 'files') this.renderFiles(); }, 4000);
      return;
    }
    clearTimeout(this.fileT);
    Store.erase(n);
    if (n === Store.slot) { Progress.migrate(); this.hangarSel = null; this.shopSel = null; }
    this.toast(`File ${n} erased: campaign, credits, purchases, upgrades and stats.`);
    this.renderFiles();
    const again = $('files-list').querySelector(`[data-fileuse="${n}"], .file.cur .launch`);
    if (again) again.focus({ preventScroll: true });
  },

  // ---- quartermaster: buy weapons and systems with campaign credits ----
  buildShop() {
    $('stock').addEventListener('click', e => {
      const b = e.target.closest('[data-ware]');
      if (!b) return;
      const id = b.dataset.ware;
      if (this.shopSel === id && (isFrame(id) ? Upgrades.canBuyFrame(id) : Progress.canBuy(id)) === 'ok') this.buyItem(id);
      else { Sfx.ui(); this.shopSel = id; this.renderShop(); }
    });
    $('sdetail').addEventListener('click', e => {
      const b = e.target.closest('[data-buy]'), u = e.target.closest('[data-upbuy]'), f = e.target.closest('[data-framebuy]');
      if (b) this.buyItem(b.dataset.buy);
      else if (u) this.buyUpgrade(u.dataset.upbuy);
      else if (f) this.buyFrame(f.dataset.framebuy);
      if (e.target.closest('[data-tohangar]')) { Sfx.ui(); this.show('hangar'); }
    });
  },

  buyItem(id) {
    if (isFrame(id)) { this.buyFrame(id); return; }
    if (!Progress.buy(id)) { Sfx.ui(); return; }
    Sfx.pickup();
    const info = itemInfo(id);
    equipBought(id);
    this.toast(`Bought: ${info.name}. ${info.slot === 'system' ? 'Fitted to Kestrel One.' : 'Equipped on Kestrel One.'}`);
    this.renderShop(true);
  },
  buyUpgrade(id) {
    if (!Upgrades.buy(id)) { Sfx.ui(); return; }
    Sfx.pickup();
    const u = Upgrades.get(id), name = itemInfo(u.item).name;
    const swapped = equipBought(u.item);
    this.toast(`Fitted: ${u.name} on the ${name.toLowerCase()}. ${u.tag}.${swapped ? ` The ${name.toLowerCase()} is now equipped.` : ''}`);
    this.renderShop(true);
  },
  buyFrame(id) {
    if (!Upgrades.buyFrame(id)) { Sfx.ui(); return; }
    Sfx.pickup();
    const A = frameLine(id), t = Upgrades.tier(id);
    this.toast(`Fitted: ${A.tiers.length > 1 ? `${A.name} ${ROMAN[t]}` : A.name}. ${A.tierText(A.tiers[t - 1].v)}.`);
    this.renderShop(true);
  },

  renderShop(bought) {
    const credits = Store.load().credits, free = Mode.free();
    $('shop-credits').textContent = '¢ ' + fmt(credits);
    $('shop-desc').textContent = free
      ? "Bram's stores. In freeplay every weapon and system is already available (and upgrades are set in the hangar), so anything bought here is for the campaign, paid with campaign credits."
      : "Bram's stores. New weapons, systems and upgrades for Kestrel One, paid for with combat pay. Bought once, yours for the rest of the campaign. Upgrades are listed under each weapon.";
    const known = id => shopItem(id) || isFrame(id) || START_KIT.includes(id);
    if (!this.shopSel || !known(this.shopSel)) {
      const b = Upgrades.buyables().find(x => x.price <= credits) || Upgrades.buyables()[0];
      this.shopSel = b ? b.sel : SHOP[0].id;
    }
    // grouped by rack; kit not in stock yet sits at the end of each group,
    // greyed out. Owned weapons show their upgrades (lit when one's affordable).
    const ware = id => {
      const info = itemInfo(id), st = itemState(id), ups = Upgrades.list(id);
      const nUp = ups.filter(u => Upgrades.owned(u.id)).length, upOk = ups.some(u => Upgrades.canBuy(u.id) === 'ok');
      const tag = st === 'owned' ? (ups.length ? `Owned · ${nUp}/${ups.length}` : 'Owned') : priceTag(id);
      return `<button type="button" role="listitem" class="ware ${st}${upOk ? ' up' : ''}${id === this.shopSel ? ' sel' : ''}" data-ware="${id}" aria-pressed="${id === this.shopSel}">` +
        `<canvas class="ico" width="36" height="36" data-icon="${id}" aria-hidden="true"></canvas>` +
        `<span><b>${esc(info.name)}</b><small>${esc(upOk ? 'Upgrade in stock' : info.tag)}</small></span><em>${tag}</em></button>`;
    };
    const frameWare = A => {
      const t = Upgrades.tier(A.id), st = Upgrades.canBuyFrame(A.id), T = A.tiers[t], many = A.tiers.length > 1;
      const tag = st === 'max' ? (many ? 'Tier ' + ROMAN[t] : 'Owned') : st === 'later' ? ACT_NAMES[T.act] : '¢ ' + fmt(T.price);
      const cls = st === 'max' ? 'owned' : st === 'later' && t ? 'owned' : st;
      const sub = t && many && st !== 'max' ? `Tier ${ROMAN[t]} fitted · next: ${A.tierText(T.v)}` : A.tag;
      return `<button type="button" role="listitem" class="ware ${cls}${A.id === this.shopSel ? ' sel' : ''}" data-ware="${A.id}" aria-pressed="${A.id === this.shopSel}">` +
        `<canvas class="ico" width="36" height="36" data-icon="${A.id}" aria-hidden="true"></canvas>` +
        `<span><b>${esc(A.name)}</b><small>${esc(sub)}</small></span><em>${tag}</em></button>`;
    };
    const groups = [['gun', 'Guns'], ['main', 'Main weapons'], ['special', 'Special weapons'], ['system', 'Systems']];
    $('stock').innerHTML = groups.map(([slot, title]) =>
      `<section class="stock-group" aria-label="${title}"><h3>${title}</h3><div class="stock" role="list">${rackOrder(slot).map(ware).join('')}</div></section>`).join('') +
      `<section class="stock-group" aria-label="Airframe"><h3>Airframe</h3><div class="stock" role="list">${AIRFRAME.map(frameWare).join('')}</div></section>`;
    $('stock').querySelectorAll('canvas[data-icon]').forEach(cv => drawWeaponIcon(cv, cv.dataset.icon));
    // detail
    if (isFrame(this.shopSel)) {
      $('sdetail').innerHTML = this.frameCard(this.shopSel, 'shop');
      drawWeaponIcon($('sdetail').querySelector('canvas'), this.shopSel);
      this.focusShop(bought);
      return;
    }
    const id = this.shopSel, it = shopItem(id), info = itemInfo(id), st = itemState(id);
    const act = st === 'owned'
      ? `<div class="wd-buy"><button class="ghost" type="button" data-tohangar="1">${info.slot === 'system' ? 'See it in the hangar' : 'Rack it in the hangar'}</button><small>${bought ? 'Bought.' : 'Owned.'}</small></div>`
      : st === 'later'
        ? `<p class="wd-lock">Not in stock yet: Bram gets it in ${ACT_NAMES[it.act]}, for ¢ ${fmt(it.price)}. You can fly it now in Freeplay.</p>`
        : `<div class="wd-buy"><button class="launch" type="button" data-buy="${id}"${st === 'ok' ? '' : ' disabled'}>Buy · ¢ ${fmt(it.price)}</button>` +
          `<small>${st === 'ok' ? `Leaves ¢ ${fmt(credits - it.price)}` : `Need ¢ ${fmt(it.price - credits)} more`}</small></div>`;
    const quip = st === 'owned' && bought ? (info.shopQuip || info.quip) : info.quip;
    const rack = info.slot === 'system' ? 'Systems' : RACKS[info.slot].title;
    $('sdetail').innerHTML = this.itemCard({
      kicker: rack + (st === 'owned' ? ' · Owned' : ''), w: info, rows: statRows(info.slot, id, Loadout.get('campaign')),
      extra: act, after: this.upgradeBlock(id, 'shop'), quip, ngp: info.slot === 'system' ? '' : ngpGearTag(id),
    });
    drawWeaponIcon($('sdetail').querySelector('canvas'), id);
    this.focusShop(bought);
  },
  focusShop(bought) {
    if (bought) setTimeout(() => { const b = $('sdetail').querySelector('[data-tohangar], [data-upbuy]:not([disabled]), [data-framebuy]:not([disabled])'); if (b) b.focus({ preventScroll: true }); }, 0);
    else if (!this.shopFocused) { this.shopFocused = true; setTimeout(() => { const b = $('stock').querySelector('.sel'); if (b) b.focus({ preventScroll: true }); }, 0); }
  },

  syncMute() { $('mute-label').textContent = Sfx.muted ? 'Off' : 'On'; },
  syncFull() { $('full-label').textContent = document.fullscreenElement || document.webkitFullscreenElement ? 'On' : 'Off'; },
  syncCrt() {
    $('crt-label').textContent = App.crt ? 'On' : 'Off';
    document.body.classList.toggle('crt', App.crt);
  },

  toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => t.classList.remove('show'), 3800);
  },

  // ---- game side panels ----
  gameStarted(game) {
    const virt = !!game.mission.virtual;
    $('side-op').textContent = virt ? 'Flight simulator' : game.mission.name;
    $('side-sortie').textContent = virt ? 'Virtual sortie' : `Sortie ${game.sortie} · ${DIFFICULTY[game.difficulty].name}`;
    $('btn-abort').textContent = virt ? 'End virtual sortie' : 'Abort sortie';
    $('abort-note').textContent = virt ? 'Returns to the virtual hangar. Nothing is paid or counted.' : 'Aborting returns to Harrow Field without pay.';
    $('side-loadout').textContent = Loadout.summary(game.loadout);
    $('radio-log').innerHTML = '';
    this.updateObjectives(game);
  },

  updateObjectives(game) {
    if (game.mission.virtual) { $('obj-list').innerHTML = '<li class="unknown"><i></i><span>Free flight. Esc, then End, to leave</span></li>'; return; }
    $('obj-list').innerHTML = game.objectives.map(o => {
      if (o.hidden) return '<li class="unknown"><i></i><span>Unknown contact</span></li>';
      const done = o.count >= o.need;
      const prog = o.total > 1 ? `<small>${o.count}/${o.need}</small>` : '';
      return `<li class="${done ? 'done' : ''}"><i></i><span>${esc(o.label)}</span>${prog}</li>`;
    }).join('');
  },

  logRadio(msg) {
    const c = CAST[msg.who];
    const li = document.createElement('li');
    li.innerHTML = `<b style="color:${c.color}">${esc(c.name)}</b><span>${esc(msg.text)}</span>`;
    const ol = $('radio-log');
    ol.prepend(li);
    while (ol.children.length > 24) ol.lastChild.remove();
  },

  showPause(on) {
    $('pause').hidden = !on;
    if (on) setTimeout(() => $('btn-resume').focus({ preventScroll: true }), 0);
    else if (document.activeElement) document.activeElement.blur();
  },

  // ---- debrief ----
  showDebrief(r) {
    const s = Store.load(), free = r.mode === 'freeplay';
    const before = s.credits;
    if (!free) s.credits += r.total;
    // (a sortie restarted from its checkpoint was counted when it was lost)
    if (r.resumed == null) s.sorties += 1;
    if (r.won) s.wins += 1;
    s.best = Math.max(s.best, Math.floor(r.stats.score));
    s.bestBy = s.bestBy || {};
    const bk = bestKey(r.mission.id, r.ngp);
    s.bestBy[bk] = Math.max(s.bestBy[bk] || 0, Math.floor(r.stats.score));
    s.kills += Math.max(0, r.stats.airKills + r.stats.groundKills - (r.resumed || 0));
    Store.save(s);
    // campaign: a win moves the story on and may unlock weapons
    const prog = !free && r.won ? Progress.complete(r.mission.id) : null;

    $('db-kicker').textContent = `${r.ngp ? 'NG+ · ' : ''}${free ? 'Freeplay · ' : ''}${r.mission.name} · Sortie ${r.sortie} · ${DIFFICULTY[r.difficulty].name}`;
    const title = $('db-title');
    title.textContent = r.won ? 'Mission complete' : r.failed ? 'Mission failed' : 'Aircraft lost';
    title.className = r.won ? 'win' : 'loss';

    const stat = (label, value) => `<div><span>${label}</span><b>${value}</b></div>`;
    $('db-stats').innerHTML =
      stat('Score', fmt(r.stats.score)) +
      stat('Air kills', r.stats.airKills) +
      stat('Ground kills', r.stats.groundKills) +
      stat('Accuracy', Math.round(r.accuracy * 100) + '%');

    $('db-objs').innerHTML = r.objs.filter(o => !o.hidden || o.done).map(o =>
      `<li class="${o.done ? 'done' : 'miss'}"><i></i><span>${esc(o.label)}</span><small>${o.done ? (r.won ? '+¢ ' + o.bonus : 'done') : 'failed'}</small></li>`).join('');

    const row = (k, v, cls = '') => `<div class="${cls}"><dt>${k}</dt><dd>${v}</dd></div>`;
    // a lost aircraft forfeits its pay: show what it was, struck through
    const lostPay = n => (r.won ? '¢ ' + fmt(n) : `<s>¢ ${fmt(n)}</s>`);
    $('db-pay').innerHTML =
      row('Combat pay', lostPay(r.stats.credits)) +
      row('Objective bonus', lostPay(r.bonus)) +
      (r.won ? row('Airframe intact bonus', '¢ ' + fmt(r.armorBonus)) : row(r.failed ? esc(r.failed) : 'Aircraft lost', 'No pay')) +
      row('Earned this sortie', '¢ ' + fmt(r.total), 'total') +
      (free ? row('Squadron balance', 'Not banked in freeplay') : row('Squadron balance', '¢ ' + fmt(before) + ' → ¢ ' + fmt(s.credits)));

    const camp = $('db-camp');
    let html = '';
    if (free) html = '<p>Freeplay: campaign progress is unchanged.</p>';
    else if (prog && prog.next) html = `<p>Mission ${missionNumber(r.mission.id)} of ${CAMPAIGN.length} complete. Next: <b>${esc(MISSIONS[prog.next.mission].name)}</b>.</p>`;
    else if (prog) html = r.ngp ? '<p><b>NG+ complete.</b> The war is won again. Continue for the ending.</p>' : '<p><b>Campaign complete.</b> The war is over. Continue for the ending.</p>';
    else if (!r.won) html = `<p>${esc(r.mission.name)} is still on the board. Fly it again when you're ready.</p>`;
    // what this sortie's pay put within reach at the Quartermaster
    const reach = free ? [] : Upgrades.buyables().filter(b => b.price > before && b.price <= s.credits).sort((a, b) => b.price - a.price).slice(0, 5);
    if (reach.length) {
      html += '<div class="unlocks"><span>Now affordable at the Quartermaster</span>' + reach.map(b =>
        `<b><canvas width="36" height="36" data-icon="${b.icon}" aria-hidden="true"></canvas>${esc(b.name)} · ¢ ${fmt(b.price)}</b>`).join('') + '</div>';
    }
    camp.innerHTML = html;
    camp.hidden = !html;
    this.shopFocused = false;
    camp.querySelectorAll('canvas[data-icon]').forEach(cv => drawWeaponIcon(cv, cv.dataset.icon));
    $('btn-return').textContent = prog ? 'Continue' : 'Return to Harrow Field';
    // lost after the boss fight began: fly it again from just before the boss
    const cp = !!r.checkpoint;
    $('btn-checkpoint').hidden = !cp;
    $('btn-return').className = cp ? 'ghost' : 'launch';

    const allDone = r.objs.every(o => o.done), q = r.mission.debrief;
    const [who, quote] = !r.won ? (r.failed && q.failed) || q.lost : allDone ? q.all : q.some;
    $('db-face').src = PORTRAITS[who].toDataURL();
    $('db-who').textContent = CAST[who].name;
    $('db-quote').textContent = quote;
    this.show('debrief');
    setTimeout(() => $(cp ? 'btn-checkpoint' : 'btn-return').focus({ preventScroll: true }), 0);
  },
};

// ---------------------------------------------------------------------------
// Hub backdrop: the Shrike parked on a floodlit apron at night. Painted at a
// third of the window size, dithered to the palette and shown with hard
// pixel edges (CSS image-rendering: pixelated).
// ---------------------------------------------------------------------------
const HUB_PIXEL = 3;

// Pip's sparrow, seen from above with its wings out, head toward the nose.
function drawNoseSparrow(g, x, y, k = 1) {
  g.save(); g.translate(x, y); g.scale(k, k);
  g.lineWidth = 0.14; g.strokeStyle = '#2a1e12';
  // wings, dark-tipped
  both(s => {
    polyS(g, [[0.15, -0.2], [1.15, -0.45], [1.05, -0.05], [0.8, 0.3], [0.2, 0.3]], s); fillStroke(g, '#7a4f2a', '#2a1e12', 0.14);
    polyS(g, [[0.8, -0.38], [1.15, -0.45], [1.05, -0.05], [0.85, 0.08]], s); g.fillStyle = '#4a301a'; g.fill();
  });
  // tail fan
  polyS(g, [[-0.22, 0.6], [0.22, 0.6], [0.32, 1.15], [0, 1.0], [-0.32, 1.15]]); fillStroke(g, '#5a3a1e', '#2a1e12', 0.14);
  // body, chestnut cap, beak
  g.beginPath(); g.ellipse(0, 0.12, 0.34, 0.72, 0, 0, TAU); fillStroke(g, '#9a6a3c', '#2a1e12', 0.14);
  g.beginPath(); g.arc(0, -0.62, 0.34, 0, TAU); fillStroke(g, '#8a4e28', '#2a1e12', 0.14);
  g.fillStyle = '#d8c8a0'; g.fillRect(-0.12, -0.42, 0.24, 0.5);
  polyS(g, [[-0.12, -0.9], [0.12, -0.9], [0, -1.12]]); g.fillStyle = '#d9b13c'; g.fill();
  g.restore();
}

function drawHubBg() {
  const c = $('hub-bg');
  const w = window.innerWidth, h = window.innerHeight;
  if (w < 50 || h < 50) return;
  const k = HUB_PIXEL;
  c.width = Math.ceil(w / k); c.height = Math.ceil(h / k);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(1 / k, 0, 0, 1 / k, 0, 0);
  g.imageSmoothingEnabled = false;
  const R = makeRng(1234);

  // concrete slabs
  g.fillStyle = '#292b27'; g.fillRect(0, 0, w, h);
  const slab = 150;
  for (let y = -slab; y < h + slab; y += slab) {
    for (let x = -slab; x < w + slab; x += slab) {
      const l = R.range(-0.05, 0.05);
      g.fillStyle = l > 0 ? `rgba(255,255,255,${l})` : `rgba(0,0,0,${-l * 1.6})`;
      g.fillRect(x, y, slab, slab);
    }
  }
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2;
  g.beginPath();
  for (let x = 0; x < w + slab; x += slab) { g.moveTo(x, 0); g.lineTo(x, h); }
  for (let y = 0; y < h + slab; y += slab) { g.moveTo(0, y); g.lineTo(w, y); }
  g.stroke();
  for (let i = 0; i < 40; i++) {
    const x = R() * w, y = R() * h, r = R.range(10, 60);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(10,10,8,0.35)'); gr.addColorStop(1, 'rgba(10,10,8,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // oil stains and rust
  for (let i = 0; i < 14; i++) {
    const x = R() * w, y = R() * h, r = R.range(20, 70);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, R() < 0.4 ? 'rgba(90,33,22,0.3)' : 'rgba(14,15,13,0.4)'); gr.addColorStop(1, 'rgba(14,15,13,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const narrow = w < 900;
  const jx = narrow ? w * 0.5 : w * 0.7, jy = narrow ? h * 0.34 : h * 0.52;
  const size = Math.min(h * 0.8 / 68, (narrow ? w * 0.95 : w * 0.46) / 60);
  const rot = -0.32;

  // taxi line and parking box
  g.save();
  g.strokeStyle = 'rgba(232,190,50,0.75)'; g.lineWidth = Math.max(3, size * 0.6);
  g.beginPath(); g.moveTo(jx + w * 0.4, h + 20); g.quadraticCurveTo(jx + size * 10, jy + size * 40, jx, jy);
  g.stroke();
  g.translate(jx, jy); g.rotate(rot);
  g.setLineDash([size * 3, size * 2]);
  g.strokeRect(-size * 36, -size * 40, size * 72, size * 80);
  g.setLineDash([]);
  g.fillStyle = 'rgba(232,190,50,0.55)';
  g.font = `700 ${Math.round(size * 7)}px "Silkscreen", "Courier New", monospace`;
  g.textAlign = 'center';
  g.fillText('K-01', 0, size * 38);
  // hazard stripes at the box head
  g.save();
  g.beginPath(); g.rect(-size * 36, -size * 46, size * 72, size * 5); g.clip();
  for (let x = -size * 40; x < size * 40; x += size * 4) {
    g.fillStyle = 'rgba(226,65,46,0.8)';
    g.beginPath(); g.moveTo(x, -size * 41); g.lineTo(x + size * 2, -size * 41); g.lineTo(x + size * 7, -size * 46); g.lineTo(x + size * 5, -size * 46); g.fill();
  }
  g.restore();
  g.restore();

  // floodlights
  g.globalCompositeOperation = 'lighter';
  for (const [lx, ly, lr, a] of [[jx - size * 30, jy - size * 34, size * 70, 0.22], [jx + size * 34, jy + size * 20, size * 55, 0.14], [w * 0.15, h * 0.9, size * 45, 0.08]]) {
    const gr = g.createRadialGradient(lx, ly, 0, lx, ly, lr);
    gr.addColorStop(0, `rgba(255,220,160,${a})`); gr.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = gr; g.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
  }
  g.globalCompositeOperation = 'source-over';

  // the jet, drawn from its vector art at the backdrop's resolution; once the
  // war's won, a little sparrow rides on the nose ahead of the cockpit
  const spr = makeSprite(60, 68, Tier.open() ? g => { drawShrike(g); drawNoseSparrow(g, -1.65, -24.9, 1.15); } : drawShrike, size / k);
  const shadow = silhouette(spr.img, '#000');
  const jw = 60 * size, jh = 68 * size;
  g.save(); g.translate(jx + size * 3, jy + size * 4); g.rotate(rot); g.globalAlpha = 0.5;
  g.drawImage(shadow, -jw / 2, -jh / 2, jw, jh); g.restore();
  g.save(); g.translate(jx, jy); g.rotate(rot);
  g.drawImage(spr.img, -jw / 2, -jh / 2, jw, jh);
  // chocks and remove-before-flight streamers
  g.fillStyle = '#1b1b19';
  for (const [x, y] of [[0, -20], [-8, 8], [8, 8]]) { g.fillRect(x * size - size * 1.6, y * size + size * 2, size * 3.2, size * 1.4); }
  g.fillStyle = '#e2412e';
  for (const [x, y] of [[-7, -2], [7, -2], [0, -31]]) { g.fillRect(x * size - size * 0.4, y * size, size * 0.8, size * 4); }
  g.restore();

  // props: tool cart, crates, fuel bowser
  const prop = (x, y, wv, hv, col, r2 = 0) => {
    g.save(); g.translate(x, y); g.rotate(r2);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(-wv / 2 + 5, -hv / 2 + 6, wv, hv);
    g.fillStyle = col; g.fillRect(-wv / 2, -hv / 2, wv, hv);
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1.5; g.strokeRect(-wv / 2, -hv / 2, wv, hv);
    g.restore();
  };
  prop(jx - size * 38, jy + size * 18, size * 9, size * 6, '#a4493a', 0.2);
  prop(jx - size * 30, jy + size * 28, size * 6, size * 6, '#6b6248', -0.1);
  prop(jx - size * 37, jy + size * 27, size * 6, size * 6, '#6b6248', 0.3);
  prop(jx + size * 40, jy - size * 22, size * 12, size * 26, '#56603f', -0.32);
  prop(jx + size * 40, jy - size * 33, size * 10, size * 8, '#3f4630', -0.32);

  // legibility gradient behind the UI column + vignette
  if (!narrow) {
    const lg = g.createLinearGradient(0, 0, w * 0.62, 0);
    lg.addColorStop(0, 'rgba(13,16,18,0.92)'); lg.addColorStop(0.55, 'rgba(13,16,18,0.6)'); lg.addColorStop(1, 'rgba(13,16,18,0)');
    g.fillStyle = lg; g.fillRect(0, 0, w, h);
  } else {
    const lg = g.createLinearGradient(0, h * 0.25, 0, h * 0.7);
    lg.addColorStop(0, 'rgba(13,16,18,0)'); lg.addColorStop(1, 'rgba(13,16,18,0.92)');
    g.fillStyle = lg; g.fillRect(0, 0, w, h);
  }
  const vg = g.createRadialGradient(w * 0.6, h * 0.5, Math.min(w, h) * 0.3, w * 0.6, h * 0.5, Math.max(w, h) * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);

  pixelize(g, c.width, c.height, { dither: 18 });
}
