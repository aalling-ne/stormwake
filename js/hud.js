'use strict';
// ---------------------------------------------------------------------------
// HUD, drawn straight onto the 300x400 pixel frame with the bitmap font:
// score, credits, mission progress, armor, gun heat, ammo, boss/ship bars, radio
// chatter with portraits, banners and screen tints.
// ---------------------------------------------------------------------------

const HUD_BG = 'rgba(14,15,13,0.78)';

// 5px diamond pip
function hudPip(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y, 1, 1); ctx.fillRect(x + 1, y + 1, 3, 1); ctx.fillRect(x, y + 2, 5, 1);
  ctx.fillRect(x + 1, y + 3, 3, 1); ctx.fillRect(x + 2, y + 4, 1, 1);
}
// box with a 1px bevel, DOS-panel style
function hudBox(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(14,15,13,${alpha})`; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#494b44'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y, 1, h);
  ctx.fillStyle = '#0e0f0d'; ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 1, y, 1, h);
}

function drawHUD(ctx) {
  const G = Game, p = G.player;

  // screen tints: damage, low armour, whiteout
  if (G.hurt > 0) {
    ctx.fillStyle = `rgba(142,43,38,${G.hurt * 0.45})`;
    ctx.fillRect(0, 0, LW, LH);
  }
  if (p.alive && p.armor / p.maxArmor < 0.3) {
    const a = 0.32 + 0.2 * Math.sin(G.t * 7);
    const vg = ctx.createRadialGradient(LW / 2, LH / 2, LH * 0.3, LW / 2, LH / 2, LH * 0.72);
    vg.addColorStop(0, 'rgba(142,43,38,0)'); vg.addColorStop(1, `rgba(142,43,38,${a})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, LW, LH);
  }
  if (G.empFlash > 0) {
    ctx.fillStyle = `rgba(143,184,201,${G.empFlash * 0.4})`;
    ctx.fillRect(0, 0, LW, LH);
  }
  if (G.whiteout > 0) {
    ctx.fillStyle = `rgba(235,226,200,${G.whiteout})`;
    ctx.fillRect(0, 0, LW, LH);
  }

  // ---- top bar: score, mission progress + zone, credits
  ctx.fillStyle = HUD_BG; ctx.fillRect(0, 0, LW, 21);
  ctx.fillStyle = '#383a35'; ctx.fillRect(0, 21, LW, 1);
  Font.draw(ctx, String(Math.floor(G.stats.score)).padStart(7, '0'), 4, 3, PC.white);
  if (G.ngp) Font.draw(ctx, 'NG+', 4, 11, PC.yellow);
  const M = G.mission;
  if (M.endless) {
    // the simulator: no pay and no end, so no credits and no progress strip
    Font.draw(ctx, 'NO DAMAGE', LW - 4, 3, PC.pink, { align: 'right' });
    Font.draw(ctx, 'VIRTUAL SORTIE', LW / 2, 3, PC.white, { align: 'center' });
    Font.draw(ctx, 'GRID ' + String(Math.floor(G.cam / 100)).padStart(4, '0'), LW / 2, 11, PC.ash, { align: 'center' });
  } else drawProgress(ctx, G);
  drawBottomBar(ctx, G, p);
}

function drawProgress(ctx, G) {
  Font.draw(ctx, '¢' + fmt(G.stats.credits), LW - 4, 3, PC.yellow, { align: 'right' });
  const px0 = 104, px1 = 194, py = 5, M = G.mission, end = M.end;
  const prog = clamp(G.camMax / end, 0, 1);
  ctx.fillStyle = '#383a35'; ctx.fillRect(px0, py, px1 - px0, 2);
  ctx.fillStyle = PC.mustard; ctx.fillRect(px0, py, Math.round((px1 - px0) * prog), 2);
  ctx.fillStyle = '#717068';
  for (const [d] of M.zones) if (d > 0 && d < end) ctx.fillRect(Math.round(px0 + (px1 - px0) * d / end), py - 2, 1, 6);
  hudPip(ctx, px1, py - 1, PC.redHi);
  const mx = Math.round(px0 + (px1 - px0) * prog);
  ctx.fillStyle = PC.yellow; ctx.fillRect(mx - 1, py - 2, 3, 6); ctx.fillStyle = PC.ink; ctx.fillRect(mx, py - 1, 1, 4);
  Font.draw(ctx, zoneName(G.camMax, M.zones).toUpperCase(), (px0 + px1) / 2, 11, PC.ash, { align: 'center' });
}

function drawBottomBar(ctx, G, p) {
  const M = G.mission;

  // ---- bottom bar: armour | gun heat | missiles | bombs
  // each block: a label row on top, a 3px gauge underneath
  ctx.fillStyle = HUD_BG; ctx.fillRect(0, LH - 17, LW, 17);
  ctx.fillStyle = '#383a35'; ctx.fillRect(0, LH - 18, LW, 1);
  const top = LH - 15, low = LH - 6;
  const af = clamp(p.armor / p.maxArmor, 0, 1), segs = 20;
  const col = af > 0.55 ? PC.greenHi : af > 0.3 ? PC.yellow : PC.redHi;
  // fire suppression at work: the readout blinks green as it climbs. Armor
  // reads as a share of the maximum (plating raises the maximum).
  const fixing = p.firesup && p.firesup.on;
  Font.draw(ctx, fixing ? 'REPAIR' : 'ARMOR', 4, top, fixing ? PC.greenHi : PC.ash);
  Font.draw(ctx, Math.ceil(af * 100) + '%', 83, top, fixing && Math.floor(G.t * 4) % 2 ? PC.greenHi : PC.white, { align: 'right' });
  // field repair kit ready: a green tag, blinking once armor is low
  if (p.kit > 0 && !fixing) Font.draw(ctx, 'KIT', 9 + Font.width('ARMOR'), top, af < 0.5 && Math.floor(G.t * 3) % 2 ? PC.white : PC.greenHi);
  for (let i = 0; i < segs; i++) {
    ctx.fillStyle = i < Math.ceil(af * segs) ? col : '#383a35';
    ctx.fillRect(4 + i * 4, low, 3, 3);
  }
  // gun heat
  const gx = 94, gw = 56, hf = clamp(p.heat / 100, 0, 1);
  if (p.overheat) Font.draw(ctx, 'OVERHEAT', gx, top, Math.floor(G.t * 6) % 2 ? PC.redHi : PC.red);
  else Font.draw(ctx, p.gun.short, gx, top, PC.ash);
  ctx.fillStyle = '#383a35'; ctx.fillRect(gx, low, gw, 3);
  ctx.fillStyle = p.overheat ? PC.redHi : hf > 0.75 ? PC.orange : hf > 0.45 ? PC.amber : PC.khaki;
  ctx.fillRect(gx, low, Math.round(gw * hf), 3);
  // missiles and bombs: one tick per round left (they blink after a refill),
  // or a bar when there are too many rounds for ticks. Weapons that fire in
  // salvos (micro-missiles) always get ticks: one per salvo, or one per two
  // salvos (or more) when a big rack wouldn't fit. A recharging weapon shows
  // the next charge filling in; drones show how long they have left.
  const ammo = (x, w, slot, color) => {
    const d = slot.def, fit = Math.floor((w + 1) / 2);
    const per = d.salvo ? d.salvo * Math.ceil(Math.ceil(d.ammo / d.salvo) / fit) : 1;
    const n = Math.ceil(d.ammo / per), have = Math.ceil(slot.ammo / per);
    const lit = slot.flashUntil > G.t && Math.floor(G.t * 10) % 2 ? PC.white : color;
    const label = slot.drones ? `${d.short} ${Math.ceil(slot.drones.t)}S` : d.short;
    Font.draw(ctx, label, x, top, slot.drones ? PC.blueHi : slot.ammo ? PC.ash : '#5c5d55');
    if (n * 2 - 1 > w) {
      ctx.fillStyle = '#383a35'; ctx.fillRect(x, low, w, 3);
      ctx.fillStyle = lit; ctx.fillRect(x, low, Math.round(w * have / n), 3);
      ctx.fillStyle = HUD_BG;
      for (let i = 8; i < n; i += 8) ctx.fillRect(x + Math.round(w * i / n), low, 1, 3);
      return;
    }
    const tw = Math.max(1, Math.floor((w + 1) / n) - 1);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i < have ? lit : '#383a35';
      ctx.fillRect(x + i * (tw + 1), low, tw, 3);
    }
    if (d.recharge && slot.ammo < n) {
      ctx.fillStyle = '#5c5d55';
      ctx.fillRect(x + slot.ammo * (tw + 1), low, Math.max(1, Math.round(tw * slot.rc / d.recharge)), 3);
    }
  };
  ammo(160, 56, p.main, PC.blueHi);
  ammo(226, 70, p.special, PC.mustard);

  // ---- status row above the bar: wingman | protect count | flares
  const sy = LH - 31, sh = 12;
  const w = G.wing;
  if (w) {
    hudBox(ctx, 3, sy, 88, sh);
    ctx.fillStyle = CAST.tinker.color; ctx.fillRect(4, sy + 1, 2, sh - 2);
    if (w.hp > 0) {   // (shot down sends her home with nothing left)
      Font.draw(ctx, 'TINKER', 9, sy + 3, PC.bone);
      const f = clamp(w.hp / w.max, 0, 1), c = f > 0.55 ? PC.greenHi : f > 0.3 ? PC.yellow : PC.redHi;
      for (let i = 0; i < 10; i++) { ctx.fillStyle = i < Math.ceil(f * 10) ? c : '#383a35'; ctx.fillRect(47 + i * 4, sy + 4, 3, 4); }
    } else Font.draw(ctx, 'TINKER  RTB', 9, sy + 3, Math.floor(G.t * 3) % 2 ? PC.amber : PC.ash);
  }
  const pr = G.objectives.find(o => o.protect && o.hud && (!o.until || !G.flags[o.until]) && (!o.from || G.flags[o.from]));
  if (pr) {
    const ok = pr.count >= pr.need, txt = `${pr.hud} ${pr.count}/${pr.total}`;
    const bw = Font.width(txt) + 14, bx = Math.round((LW - bw) / 2);
    hudBox(ctx, bx, sy, bw, sh);
    ctx.fillStyle = ok ? PC.blueHi : PC.redHi; ctx.fillRect(bx + 1, sy + 1, 2, sh - 2);
    Font.draw(ctx, txt, bx + 8, sy + 3, ok ? PC.bone : PC.redHi);
  }
  const fl = p.flares;
  if (fl) {
    const fx0 = LW - 73;
    // blinks when a guided missile is closing on you or your wingman
    const threat = fl.n > 0 && G.eBullets.some(b => b.missile && !b.strike && !b.noHit && !b.dead &&
      (b.target && b.target === w ? dist2(b.x, b.y, w.x, w.y) : dist2(b.x, b.y, p.x, p.y)) < 300 * 300);
    const hot = threat && Math.floor(G.t * 8) % 2 === 0;
    hudBox(ctx, fx0, sy, 70, sh);
    ctx.fillStyle = hot ? PC.redHi : PC.amber; ctx.fillRect(fx0 + 1, sy + 1, 2, sh - 2);
    Font.draw(ctx, threat ? 'FLARE!' : 'FLARES', fx0 + 6, sy + 3, hot ? PC.redHi : fl.n ? PC.bone : '#5c5d55');
    for (let i = 0; i < fl.max; i++) { ctx.fillStyle = i < fl.n ? (hot ? PC.white : PC.amber) : '#383a35'; ctx.fillRect(fx0 + 43 + i * 4, sy + 4, 3, 4); }
  }
  // caught in a searchlight (night): they can see you, and they shoot faster
  if (G.lit > 0 && p.alive) {
    const lx = Math.round(p.x * PX), ly = Math.round(p.y * PX) - 30;
    if (Math.floor(G.t * 5) % 2) Font.draw(ctx, 'SPOTLIGHT', lx, ly, PC.yellow, { align: 'center' });
  }

  // ---- the mission's own overlays (Lantern: camera frame, recon sites, Owl markers)
  if (M.drawHud) M.drawHud(ctx, G);
  if (G.owlWarns.length) drawOwlWarns(ctx, G);

  // ---- health bar for the boss or a set-piece target (the mission decides)
  let ry = 25;
  // (grey until the fight begins: until then the boss can't be hurt)
  const bar = (label, frac, note) => {
    const live = G.bossOn;
    hudBox(ctx, 30, 24, 240, 17);
    Font.draw(ctx, label, 35, 27, live ? PC.redHi : '#8a887c');
    if (note) Font.draw(ctx, note, 265, 27, live ? PC.amber : '#6b6a62', { align: 'right' });
    ctx.fillStyle = '#383a35'; ctx.fillRect(35, 36, 230, 2);
    ctx.fillStyle = live ? PC.redHi : '#6b6a62'; ctx.fillRect(35, 36, Math.round(230 * clamp(frac, 0, 1)), 2);
    ry = 44;
  };
  const bb = M.bar(G);
  if (bb) bar(...bb);

  // ---- radio chatter
  const r = G.radio.cur;
  if (r) {
    const c = CAST[r.who];
    const bx = 5, bw = LW - 10, tx = bx + 38, tw = bw - 44;
    if (!r.lines) r.lines = Font.wrap(r.text, tw);
    const bh = Math.max(36, 16 + r.lines.length * Font.LINE + 3);
    const fadeIn = clamp(r.t * 6, 0, 1), fadeOut = clamp((r.dur - r.t) * 4, 0, 1);
    ctx.globalAlpha = Math.min(fadeIn, fadeOut);
    hudBox(ctx, bx, ry, bw, bh, 0.86);
    ctx.fillStyle = c.color; ctx.fillRect(bx + 1, ry + 1, 2, bh - 2);
    ctx.fillStyle = '#0e0f0d'; ctx.fillRect(bx + 6, ry + 3, 30, 30);
    ctx.drawImage(PORTRAITS_HUD[r.who], bx + 7, ry + 4);
    Font.draw(ctx, c.name.toUpperCase(), tx, ry + 4, c.color);
    let chars = Math.floor(r.t * 60);
    r.lines.forEach((ln, i) => {
      if (chars <= 0) return;
      Font.draw(ctx, ln, tx, ry + 15 + i * Font.LINE, PC.bone, { max: chars });
      chars -= ln.length + 1;
    });
    ctx.globalAlpha = 1;
  }

  // ---- ace approach marker (Operation Crucible)
  if (G.aceWarn) drawAceWarn(ctx, G.aceWarn);

  // ---- threat radar (airframe upgrade): what's about to come on screen
  if (G.radar && p.alive && G.state === 'play') drawThreatRadar(ctx, G);

  // ---- centre banner
  const bn = G.banner;
  if (bn) {
    ctx.globalAlpha = clamp(bn.t * 3, 0, 1) * clamp((bn.dur - bn.t) * 2, 0, 1);
    const y0 = 150, h = bn.sub ? 40 : 28, color = bn.color || PC.white;
    ctx.fillStyle = 'rgba(14,15,13,0.72)'; ctx.fillRect(0, y0, LW, h);
    ctx.fillStyle = color; ctx.fillRect(0, y0, LW, 1); ctx.fillRect(0, y0 + h - 1, LW, 1);
    Font.draw(ctx, bn.title, LW / 2, y0 + 6, color, { align: 'center', scale: 2 });
    if (bn.sub) Font.draw(ctx, bn.sub, LW / 2, y0 + 27, PC.ash, { align: 'center' });
    ctx.globalAlpha = 1;
  }

  // ---- objective notice
  const nt = G.notice;
  if (nt) {
    ctx.globalAlpha = clamp(nt.t * 4, 0, 1) * clamp((nt.dur - nt.t) * 2, 0, 1);
    const w = Math.max(Font.width(nt.title), Font.width(nt.text)) + 16, x = Math.round((LW - w) / 2);
    hudBox(ctx, x, 336, w, 24, 0.86);
    ctx.fillStyle = nt.color; ctx.fillRect(x + 1, 337, 2, 22);
    Font.draw(ctx, nt.title, LW / 2, 339, nt.color, { align: 'center' });
    Font.draw(ctx, nt.text, LW / 2, 349, PC.bone, { align: 'center' });
    ctx.globalAlpha = 1;
  }

  // ---- control hint at the start
  if (G.t < 9 && G.state === 'play') {
    ctx.globalAlpha = clamp((9 - G.t) / 1.5, 0, 1);
    // under the opening banner, clear of the jet
    Font.draw(ctx, 'MOVE: WASD / ARROWS / MOUSE', LW / 2, 204, PC.bone, { align: 'center' });
    Font.draw(ctx, 'GUNS: SPACE / Z / LEFT CLICK', LW / 2, 214, PC.bone, { align: 'center' });
    Font.draw(ctx, 'MISSILES: X / RIGHT CLICK', LW / 2, 224, PC.bone, { align: 'center' });
    Font.draw(ctx, 'BOMBS: C / MIDDLE CLICK   PAUSE: ESC', LW / 2, 234, PC.bone, { align: 'center' });
    const extra = [p.flares && 'FLARES: F / SHIFT', p.kit > 0 && 'REPAIR KIT: R'].filter(Boolean).join('   ');
    if (extra) Font.draw(ctx, extra, LW / 2, 244, PC.bone, { align: 'center' });
    ctx.globalAlpha = 1;
  }
}

// Arrows on the edge of the screen for aircraft and missiles that are about
// to come into view: amber for aircraft, red for missiles. Pixel coords.
const RADAR_REACH = 240;
function drawThreatRadar(ctx, G) {
  const blink = Math.floor(G.t * 6) % 2;
  const mark = (x, y, missile) => {
    // how far off screen, and which edge
    const ox = x < 0 ? -x : x > W ? x - W : 0, oy = y < 0 ? -y : y > H ? y - H : 0;
    if ((!ox && !oy) || ox > RADAR_REACH || oy > RADAR_REACH) return;
    const px = clamp(Math.round(x * PX), 6, LW - 7), py = clamp(Math.round(y * PX), 22, LH - 24);
    ctx.globalAlpha = Math.max(0.55, 1 - Math.max(ox, oy) / RADAR_REACH);
    const col = missile ? (blink ? PC.redHi : PC.white) : PC.amber;
    // a 7px chevron pointing in from the edge it's beyond, on a dark backing
    const bar = (i, len, c) => {
      const h = Math.floor(len / 2);
      ctx.fillStyle = c;
      if (oy && y < 0) ctx.fillRect(px - h, py + i, len, 1);
      else if (oy) ctx.fillRect(px - h, py - i, len, 1);
      else if (x < 0) ctx.fillRect(px + i, py - h, 1, len);
      else ctx.fillRect(px - i, py - h, 1, len);
    };
    for (let i = -1; i < 5; i++) bar(i, 9 - Math.max(0, i) * 2, PC.ink);
    for (let i = 0; i < 4; i++) bar(i, 7 - i * 2, col);
  };
  for (const e of G.air) if (!e.dead) mark(e.x, e.y, false);
  for (const b of G.eBullets) if (b.missile && !b.dead && !b.strike && !b.noHit) mark(b.x, b.y, true);
  ctx.globalAlpha = 1;
}
