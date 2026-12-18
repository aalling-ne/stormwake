'use strict';
// ---------------------------------------------------------------------------
// Act III kit: what missions 14-20 share.
//   act3Map / paintAct3   a terrain generator driven by a spec (roads, rails,
//                         a canal, rivers, paved lots, terraces or ruins,
//                         rocks, snow, a runway, craters, fields, trees)
//   marks                 rocket and shell impact zones marked on the ground:
//                         a red ring that closes, then the blast
//   sabre                 Sabre interceptor: a fast diving pass, a twin
//                         burst, sometimes a missile, then it climbs away
//   ripsaw                rocket artillery truck that marks a salvo around you
//   flakturm              a concrete flak tower: four corner guns and a
//                         ring of rounds from the roof
//   barge                 armored canal barge with a deck gun
// Missions supply the rest in their own files.
// ---------------------------------------------------------------------------

// ============================== TERRAIN ====================================

const SNOW_TREES = [['#2a372b', '#56664f'], ['#24301f', '#4a5a44'], ['#30402f', '#6b7a62'], ['#283426', '#5d6c55']];
const DRY_TREES = [['#2f3424', '#3f4630'], ['#343826', '#474c33'], ['#3b3426', '#4f4432'], ['#2a2f20', '#3b412c']];

// spec: { salt, stops, end,
//   road: { x, amp, from, to, fn }   (fn(d) overrides the curve)
//   rail: { x, amp, from, to }
//   canal: { x, hw, from, to }       a waterway up the screen
//   rivers: [{ d, hw }]              waterways across it (the road bridges them)
//   lakes: [{ x, d, rx, ry, isl: [{ x, d, rx, ry }], dyke: { x, hw } }]
//                                    a lake with a wobbly shore; islands in it
//                                    are land, and so is a dyke (a causeway
//                                    straight up through it, e.g. for a canal)
//   lots: [[d0, d1, x0, x1, kind]]   'c' concrete, 'g' gravel, 's' snowy concrete
//   streets: [d]                      east-west streets out to the road
//   houses: [[d0, d1]], ruin: bool    terraces (or bombed-out ones)
//   rocks: [[d0, d1, n, rMin, rMax]]  rock outcrops (nothing is placed on them)
//   craters: [[d0, d1, n]]            old shell holes
//   fields: [[d0, d1]]                a patchwork of fields
//   runway: { x, d0, d1, hw }
//   trees: { step, cols, skip: [[d0, d1, p]] }
//   snow: bool }
function act3Map(seed, spec) {
  const R = makeRng(seed ^ (spec.salt || 0x3a3a3a3a));
  const m = { seed, stops: spec.stops, paint: paintAct3, spec, end: spec.end || 30000 };
  const p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;

  const rd = spec.road || { x: 486, amp: 14 };
  m.roadX = rd.fn || (d => rd.x + rd.amp * Math.sin(d * 0.0009 + p1) + 6 * Math.sin(d * 0.0031 + 1.1));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = rd.from ?? -200; m.road1 = rd.to ?? m.end;
  m.onRoad = (x, d, r) => d > m.road0 - r && d < m.road1 + r && Math.abs(x - m.roadX(d)) < 16 + r;
  m.noRoad = !!spec.noRoad;
  if (m.noRoad) m.onRoad = () => false;

  if (spec.rail) {
    const rl = spec.rail;
    m.railX = d => rl.x + (rl.amp ?? 10) * Math.sin(d * 0.0011 + p2);
    m.railRot = d => headingOf(m.railX(d + 1) - m.railX(d - 1), -2);
    m.rail0 = rl.from ?? -200; m.rail1 = rl.to ?? m.end;
  }
  const onRail = (x, d, r) => m.railX && d > m.rail0 && d < m.rail1 && Math.abs(x - m.railX(d)) < 14 + r;

  if (spec.canal) {
    const c = spec.canal;
    m.canalX = c.fn || (d => c.x + (c.amp ?? 0) * Math.sin(d * 0.0007 + p3));
    m.canal = c;
  }
  const inCanal = (x, d, pad = 0) => m.canal && d > m.canal.from - pad && d < m.canal.to + pad && Math.abs(x - m.canalX(d)) < m.canal.hw + pad;
  m.rivers = spec.rivers || [];
  const inRiver = (x, d, pad = 0) => m.rivers.some(rv => Math.abs(d - rv.d) < rv.hw + pad);
  const wob = () => [R() * TAU, R() * TAU, R() * TAU];
  m.lakes = (spec.lakes || []).map(L => Object.assign({}, L, { ph: L.ph || wob(), isl: (L.isl || []).map(i => Object.assign({}, i, { ph: wob() })) }));
  // pad > 0 also counts the shore near the water (keeping things back from it)
  const inLake = (x, d, pad = 0) => m.lakes.some(L => inLakeShape(L, x, d, pad) && !L.isl.some(i => inLakeShape(i, x, d, -pad)) &&
    !(L.dyke && Math.abs(x - L.dyke.x) < L.dyke.hw - pad));
  m.inLake = inLake;
  m.onWater = (x, d) => inCanal(x, d) || inRiver(x, d) || inLake(x, d);

  m.runway = spec.runway || null;
  const onRunway = (x, d, r) => m.runway && d > m.runway.d0 - r && d < m.runway.d1 + r && Math.abs(x - m.runway.x) < m.runway.hw + r;

  m.lots = (spec.lots || []).map(([d0, d1, x0, x1, kind]) => ({ d0, d1, x0, x1, kind: kind || 'c' }));
  m.streets = spec.streets || [];
  const inLot = (x, d, pad = 0) => m.lots.some(L => x > L.x0 - pad && x < L.x1 + pad && d > L.d0 - pad && d < L.d1 + pad);
  m.stains = [];
  for (const L of m.lots) {
    const n = Math.round((L.x1 - L.x0) * (L.d1 - L.d0) / 2800);
    for (let i = 0; i < n; i++) m.stains.push({ x: R.range(L.x0, L.x1), d: R.range(L.d0, L.d1), r: R.range(8, 28), rust: R.chance(0.3) });
  }
  m.stains.sort((a, b) => a.d - b.d);

  // rock outcrops
  m.rocks = [];
  for (const [a, b, n, r0, r1] of spec.rocks || []) {
    for (let i = 0, tries = 0; i < n && tries < n * 25; tries++) {
      const r = R.range(r0 || 30, r1 || 70), x = R.range(-20, W + 20), d = R.range(a, b);
      if (m.onRoad(x, d, r + 10) || onRail(x, d, r + 6) || inCanal(x, d, r + 10) || inRiver(x, d, r + 10) || inLake(x, d, r + 10) || onRunway(x, d, r + 10) || inLot(x, d, r + 8)) continue;
      if (m.rocks.some(k => dist2(k.x, k.d, x, d) < (k.r + r + 10) ** 2)) continue;
      m.rocks.push(makeBlob(R, x, d, r, 14, 0.75)); i++;
    }
  }
  const onRock = (x, d, r) => m.rocks.some(k => dist2(k.x, k.d, x, d) < (k.r * 0.95 + r) ** 2);

  m.reserved = (x, d, r) => onRail(x, d, r) || onRunway(x, d, r) || inRiver(x, d, r + 10) || inCanal(x, d, r + 12) || inLake(x, d, r + 8) || onRock(x, d, r) ||
    m.streets.some(s => Math.abs(d - s) < 13 + r && x < m.roadX(d) + 10) || (m.reserve && m.reserve(x, d, r));

  // terraces (whole or bombed out)
  m.houses = [];
  m.ruin = !!spec.ruin;
  const houseFree = (x, d, w) => !m.onRoad(x, d, w / 2 + 14) && !onRail(x, d, w / 2 + 10) && !inCanal(x, d, w / 2 + 14) && !inRiver(x, d, 30) && !inLake(x, d, w / 2 + 16) &&
    !inLot(x, d, w / 2 + 8) && !onRock(x, d, w / 2 + 6) && !onRunway(x, d, w / 2 + 20) && !m.streets.some(s => Math.abs(d - s) < 26);
  for (const [a, b] of spec.houses || []) {
    for (let d = a; d < b; d += R.range(48, 60)) {
      let x = R.range(-20, 10);
      while (x < W + 20) {
        const w = R.range(48, 120);
        if (houseFree(x + w / 2, d, w) && R.chance(m.ruin ? 0.85 : 0.92)) {
          m.houses.push({ x: x + w / 2, d, w, h: R.range(16, 20), col: R.pick(ROOFS), dmg: m.ruin ? R.range(0.25, 0.9) : 0, s: R.int(0, 1e6) });
        }
        x += w + R.range(12, 30);
      }
    }
  }
  const inHouse = (x, d, r) => m.houses.some(h => Math.abs(h.d - d) < h.h / 2 + r && Math.abs(h.x - x) < h.w / 2 + r);
  m.inHouse = inHouse;

  m.craters = [];
  for (const [a, b, n] of spec.craters || []) {
    for (let i = 0; i < n; i++) {
      const x = R.range(0, W), d = R.range(a, b), r = R.range(6, 18);
      if (!m.onRoad(x, d, r) && !m.onWater(x, d) && !inLot(x, d, r)) m.craters.push({ x, d, r });
    }
  }
  m.craters.sort((a, b) => a.d - b.d);

  m.fields = [];
  for (const [a, b] of spec.fields || []) {
    for (let d = a; d < b;) {
      const h = R.range(120, 260);
      let x = R.range(-40, 0);
      while (x < W + 40) {
        const w = R.range(110, 240);
        if (R.chance(0.8)) m.fields.push({ x0: x, x1: x + w - 8, d0: d, d1: d + h - 8, col: R.pick(FIELD_COLS), rows: R.chance(0.5), rot: R.chance(0.5) });
        x += w;
      }
      d += h;
    }
  }

  // trees (or snowy firs) wherever nothing is built
  const T = spec.trees || {};
  m.treeCols = T.cols || (spec.snow ? SNOW_TREES : DRY_TREES);
  m.snow = !!spec.snow;
  const blocked = (x, d, r) => m.onRoad(x, d, r + 4) || m.reserved(x, d, r + 2) || inLot(x, d, r + 6) || inHouse(x, d, r + 3) || m.onWater(x, d);
  m.trees = [];
  for (let d = -100; d < m.end; d += R.range(T.step || 50, (T.step || 50) * 1.8)) {
    const skip = (T.skip || []).find(([a, b]) => d > a && d < b);
    if (skip && R.chance(skip[2] ?? 0.85)) continue;
    const cx = R.range(-30, W + 30), rad = R.range(16, 50);
    const n = Math.round(rad * (T.dense || 0.2));
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * rad;
      const x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(3, 6.5);
      if (!blocked(x, dd, r)) m.trees.push({ x, d: dd, r, c: R.int(0, m.treeCols.length - 1), o: R() * TAU });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  return m;
}

// A lake's shore: an ellipse with a gentle wobble (the same shape for the
// water test and the paint)
const lakeWob = (E, a) => 1 + 0.06 * Math.sin(3 * a + E.ph[0]) + 0.04 * Math.sin(5 * a + E.ph[1]) + 0.025 * Math.sin(9 * a + E.ph[2]);
function inLakeShape(E, x, d, pad = 0) {
  const nx = (x - E.x) / Math.max(1, E.rx + pad), nd = (d - E.d) / Math.max(1, E.ry + pad);
  const k = lakeWob(E, Math.atan2(nd, nx));
  return nx * nx + nd * nd < k * k;
}
function lakePath(g, E, grow = 0) {
  g.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * TAU, k = lakeWob(E, a);
    const x = E.x + Math.cos(a) * (E.rx + grow) * k, d = E.d + Math.sin(a) * (E.ry + grow) * k;
    if (i) g.lineTo(x, -d); else g.moveTo(x, -d);
  }
  g.closePath();
}

function paintAct3(g, c) {
  const { m, k, d0, d1, X0, X1, near } = c, S = m.spec;
  g.lineJoin = 'round';
  const vline = (fx, a, b, step = 10) => {
    const p = new Path2D(), lo = Math.max(a, d0 - 60), hi = Math.min(b, d1 + 60);
    if (lo > hi) return null;
    for (let d = lo, first = true; d <= hi + 0.01; d += step, first = false) {
      const x = fx(Math.min(d, hi));
      if (first) p.moveTo(x, -d); else p.lineTo(x, -d);
    }
    return p;
  };

  // fields
  for (const f of m.fields) {
    if (f.d1 < d0 - 10 || f.d0 > d1 + 10) continue;
    g.fillStyle = f.col[0]; g.fillRect(f.x0, -f.d1, f.x1 - f.x0, f.d1 - f.d0);
    if (f.rows) {
      g.strokeStyle = f.col[1]; g.lineWidth = 2; g.beginPath();
      if (f.rot) for (let x = f.x0 + 6; x < f.x1; x += 9) { g.moveTo(x, -f.d1); g.lineTo(x, -f.d0); }
      else for (let d = f.d0 + 6; d < f.d1; d += 9) if (near(d, 2)) { g.moveTo(f.x0, -d); g.lineTo(f.x1, -d); }
      g.stroke();
    }
    g.strokeStyle = 'rgba(40,44,28,0.5)'; g.lineWidth = 2; g.strokeRect(f.x0, -f.d1, f.x1 - f.x0, f.d1 - f.d0);
  }

  // craters
  const ci0 = lowerBound(m.craters, d0 - 24);
  for (let i = ci0; i < m.craters.length && m.craters[i].d < d1 + 24; i++) {
    const q = m.craters[i];
    g.fillStyle = 'rgba(20,16,10,0.45)'; g.beginPath(); g.arc(q.x, -q.d, q.r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(160,150,120,0.18)'; g.beginPath(); g.arc(q.x - q.r * 0.25, -q.d - q.r * 0.25, q.r * 0.7, 0, TAU); g.fill();
    g.fillStyle = 'rgba(14,12,8,0.5)'; g.beginPath(); g.arc(q.x + q.r * 0.1, -q.d + q.r * 0.1, q.r * 0.55, 0, TAU); g.fill();
  }

  // paved lots
  for (const L of m.lots) {
    if (L.d1 < d0 - 10 || L.d0 > d1 + 10) continue;
    const x = L.x0, y = -L.d1, w = L.x1 - L.x0, h = L.d1 - L.d0;
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - 4, y - 4, w + 8, h + 8);
    g.fillStyle = L.kind === 'g' ? '#4a4942' : L.kind === 's' ? '#8a8c86' : '#5d5c55'; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (L.kind === 'g') {
      const r = makeRng(hashSeed(m.seed, k, 33)), dots = new Path2D();
      for (let i = 0; i < 400; i++) dots.rect(r.range(x, x + w), -r.range(d0, d1), 2, 2);
      g.fillStyle = 'rgba(160,156,141,0.18)'; g.fill(dots);
    } else {
      g.strokeStyle = L.kind === 's' ? 'rgba(60,62,58,0.3)' : 'rgba(27,29,26,0.3)'; g.lineWidth = 1.2; g.beginPath();
      for (let xx = x + 46; xx < x + w; xx += 46) { g.moveTo(xx, -Math.min(L.d1, d1 + 4)); g.lineTo(xx, -Math.max(L.d0, d0 - 4)); }
      for (let dd = L.d0 + 46; dd < L.d1; dd += 46) if (near(dd, 2)) { g.moveTo(x, -dd); g.lineTo(x + w, -dd); }
      g.stroke();
    }
    const i0 = lowerBound(m.stains, d0 - 32);
    for (let i = i0; i < m.stains.length && m.stains[i].d < d1 + 32; i++) {
      const s = m.stains[i];
      const gr = g.createRadialGradient(s.x, -s.d, 0, s.x, -s.d, s.r);
      gr.addColorStop(0, s.rust ? 'rgba(90,33,22,0.32)' : 'rgba(14,15,13,0.38)'); gr.addColorStop(1, 'rgba(14,15,13,0)');
      g.fillStyle = gr; g.fillRect(s.x - s.r, -s.d - s.r, s.r * 2, s.r * 2);
    }
    g.restore();
    g.strokeStyle = L.kind === 's' ? '#b5b6ae' : '#88867b'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
  }

  // streets
  for (const sd of m.streets) {
    if (!near(sd, 20)) continue;
    const xe = m.noRoad ? X1 : m.roadX(sd);
    g.fillStyle = '#4f4e48'; g.fillRect(X0, -sd - 15, xe - X0, 30);
    g.fillStyle = '#2f302b'; g.fillRect(X0, -sd - 11, xe - X0, 22);
    g.save(); g.setLineDash([10, 10]); g.strokeStyle = 'rgba(160,156,141,0.45)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(X0, -sd); g.lineTo(xe - 14, -sd); g.stroke(); g.restore();
  }

  // rivers across the screen
  for (const rv of m.rivers) {
    if (!near(rv.d, rv.hw + 20)) continue;
    const top = -(rv.d + rv.hw), h = rv.hw * 2;
    g.fillStyle = S.snow ? '#7d8682' : '#4a4733'; g.fillRect(X0, top - 8, X1 - X0, h + 16);
    g.fillStyle = S.ice ? '#8fa8b0' : '#22353e'; g.fillRect(X0, top, X1 - X0, h);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X0, top, X1 - X0, 6);
    const r = makeRng(hashSeed(m.seed, rv.d | 0, 9));
    g.strokeStyle = 'rgba(123,149,140,0.3)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = r.range(X0, X1), y = top + r.range(8, h - 6), len = r.range(8, 22);
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y - 3, x + len, y); g.stroke();
    }
  }

  // lakes: a muddy shore, dark water with ripples (or ice), islands. Each
  // layer goes down for every lake before the next, so lakes that overlap
  // read as one body of water.
  const nearLakes = m.lakes.filter(L => near(L.d, L.ry * 1.15 + 30));
  for (const L of nearLakes) { lakePath(g, L, 14); g.fillStyle = S.snow ? '#7d8682' : '#4a4733'; g.fill(); }
  for (const L of nearLakes) { lakePath(g, L, 6); g.fillStyle = S.snow ? '#6a726e' : '#3b3a2b'; g.fill(); }
  // (a darker band under the bank: the water's edge, then the water inset
  // over it, so the band only shows where the shore really is)
  const wcol = S.ice ? '#8fa8b0' : '#22353e';
  for (const L of nearLakes) { lakePath(g, L, 0); g.fillStyle = wcol; g.fill(); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fill(); }
  for (const L of nearLakes) { lakePath(g, L, -8); g.fillStyle = wcol; g.fill(); }
  if (nearLakes.length) {
    g.save(); g.beginPath();
    for (const L of nearLakes) for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * TAU, kk = lakeWob(L, a), x = L.x + Math.cos(a) * (L.rx - 4) * kk, y = -(L.d + Math.sin(a) * (L.ry - 4) * kk);
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.clip('nonzero');
    const r = makeRng(hashSeed(m.seed, k, 57));
    if (S.ice) {
      // ice: clear dark patches, wind-blown snow, and cracks
      for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(52,80,92,0.22)'; g.beginPath(); g.ellipse(r.range(X0, X1), -r.range(d0 - 40, d1 + 40), r.range(20, 60), r.range(8, 22), r.range(-0.4, 0.4), 0, TAU); g.fill(); }
      for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(235,233,224,0.32)'; g.beginPath(); g.ellipse(r.range(X0, X1), -r.range(d0 - 40, d1 + 40), r.range(14, 46), r.range(3, 7), r.range(-0.3, 0.3), 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(46,70,80,0.4)'; g.lineWidth = 1.2;
      for (let i = 0; i < 7; i++) {
        let x = r.range(X0, X1), y = -r.range(d0 - 20, d1 + 20), a = r.range(0, TAU);
        g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 6; s++) { a += r.range(-0.7, 0.7); x += Math.cos(a) * r.range(8, 20); y += Math.sin(a) * r.range(8, 20); g.lineTo(x, y); }
        g.stroke();
      }
    } else {
      g.strokeStyle = 'rgba(123,149,140,0.28)'; g.lineWidth = 2;
      for (let i = 0; i < 40; i++) {
        const x = r.range(X0, X1), y = -r.range(d0 - 20, d1 + 20), len = r.range(8, 22);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y - 3, x + len, y); g.stroke();
      }
    }
    g.restore();
  }
  for (const L of nearLakes) {
    for (const I of L.isl) {
      lakePath(g, I, 8); g.fillStyle = '#4a4733'; g.fill();
      lakePath(g, I, 0); g.fillStyle = S.snow ? '#c9cbc4' : '#5a5e40'; g.fill();
      lakePath(g, I, -I.rx * 0.45); g.fillStyle = S.snow ? '#ebe9e0' : '#666b48'; g.fill();
    }
  }

  // the canal up the screen: stone walls, dark water (missions may redraw the
  // water themselves, e.g. Lockstep's pounds that drain)
  if (m.canal && !m.canal.selfDrawn) {
    const C = m.canal, hw = C.hw;
    const lo = Math.max(C.from, d0 - 40), hi = Math.min(C.to, d1 + 40);
    if (lo < hi) {
      for (const [pad, col] of [[10, '#5c5d55'], [0, '#22353e']]) {
        g.fillStyle = col; g.beginPath();
        for (let d = lo; d <= hi; d += 10) g.lineTo(m.canalX(d) - hw - pad, -d);
        for (let d = hi; d >= lo; d -= 10) g.lineTo(m.canalX(d) + hw + pad, -d);
        g.closePath(); g.fill();
      }
    }
  }

  // the rails
  if (m.railX) {
    const rp = vline(m.railX, m.rail0, m.rail1, 8);
    if (rp) {
      g.lineCap = 'butt';
      g.strokeStyle = S.snow ? '#7a776e' : '#5c574e'; g.lineWidth = 17; g.stroke(rp);
      g.save(); g.setLineDash([2, 4]); g.strokeStyle = '#3b2d21'; g.lineWidth = 12; g.stroke(rp); g.restore();
      for (const off of [-4, 4]) { g.save(); g.translate(off, 0); g.strokeStyle = '#88867b'; g.lineWidth = 2; g.stroke(rp); g.restore(); }
    }
  }

  // the road, with bridges over the rivers
  if (!m.noRoad) {
    const road = vline(m.roadX, m.road0, m.road1, 16);
    if (road) {
      g.lineCap = 'butt';
      g.strokeStyle = S.snow ? '#9a9b94' : '#4f4e48'; g.lineWidth = 30; g.stroke(road);
      g.strokeStyle = S.snow ? '#5d5f5a' : '#2f302b'; g.lineWidth = 24; g.stroke(road);
      g.save(); g.setLineDash([12, 12]); g.strokeStyle = 'rgba(199,154,46,0.6)'; g.lineWidth = 2; g.stroke(road); g.restore();
    }
    for (const rv of m.rivers) {
      if (!near(rv.d, rv.hw + 20)) continue;
      if (rv.d + rv.hw < m.road0 || rv.d - rv.hw > m.road1) continue;   // no road there, so no bridge
      const rx = m.roadX(rv.d), top = -(rv.d + rv.hw + 10), h = rv.hw * 2 + 20;
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(rx + 17, top + 10, 8, h - 20);
      g.fillStyle = '#5c5d55'; g.fillRect(rx - 17, top, 34, h);
      g.fillStyle = '#2f302b'; g.fillRect(rx - 12, top, 24, h);
      g.fillStyle = '#a09c8d'; g.fillRect(rx - 17, top, 2, h); g.fillRect(rx + 15, top, 2, h);
    }
  }

  // runway, taxi lines and threshold bars
  if (m.runway && near((m.runway.d0 + m.runway.d1) / 2, (m.runway.d1 - m.runway.d0) / 2 + 30)) {
    const Rw = m.runway, x = Rw.x - Rw.hw, top = -Rw.d1, h = Rw.d1 - Rw.d0;
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 6, top - 6, Rw.hw * 2 + 12, h + 12);
    g.fillStyle = S.snow ? '#6a6c67' : '#3d3e39'; g.fillRect(x, top, Rw.hw * 2, h);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (let d = Rw.d0 + 30; d < Rw.d1; d += 70) if (near(d, 30)) g.fillRect(Rw.x - 8, -d - 20, 16, 40);
    g.fillStyle = '#d3cbb4';
    for (let d = Rw.d0 + 60; d < Rw.d1 - 40; d += 50) if (near(d, 20)) g.fillRect(Rw.x - 1.5, -d - 14, 3, 28);
    for (const dd of [Rw.d0 + 18, Rw.d1 - 18]) if (near(dd, 20)) for (let i = 0; i < 8; i++) g.fillRect(x + 6 + i * (Rw.hw * 2 - 12) / 8, -dd - 10, 4, 20);
    g.strokeStyle = '#d3cbb4'; g.lineWidth = 1.5; g.strokeRect(x + 3, top + 3, Rw.hw * 2 - 6, h - 6);
  }

  // rock outcrops
  for (const r of m.rocks) {
    if (!near(r.d, r.r * 1.3)) continue;
    const snow = S.snow;
    g.save(); g.translate(8, 10); blobPath(g, r, 1.0); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(); g.restore();
    blobPath(g, r, 1.0); g.fillStyle = '#383a35'; g.fill();
    blobPath(g, r, 0.82); g.fillStyle = '#5c5d55'; g.fill();
    g.save(); g.translate(-r.r * 0.18, -r.r * 0.16); blobPath(g, r, 0.58); g.fillStyle = snow ? '#c9cbc4' : '#717068'; g.fill(); g.restore();
    g.save(); g.translate(-r.r * 0.28, -r.r * 0.26); blobPath(g, r, 0.32); g.fillStyle = snow ? '#ebe9e0' : '#88867b'; g.fill(); g.restore();
  }

  // terraces
  for (const h of m.houses) {
    if (!near(h.d, 16)) continue;
    const x = h.x - h.w / 2, y = -h.d - h.h / 2;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 4, y + 5, h.w, h.h);
    g.fillStyle = h.col[0]; g.fillRect(x, y, h.w, h.h / 2);
    g.fillStyle = h.col[1]; g.fillRect(x, y + h.h / 2, h.w, h.h / 2);
    if (S.snow) { g.fillStyle = 'rgba(235,233,224,0.75)'; g.fillRect(x, y, h.w, h.h / 2 - 1); }
    g.fillStyle = 'rgba(0,0,0,0.28)';
    for (let i = 1; i < h.w / 15; i++) g.fillRect(x + i * 15, y, 1.5, h.h);
    if (h.dmg) {
      // bombed out: roofs gone to the rafters, rubble spilling into the street
      const r = makeRng(h.s);
      for (let i = 0; i < Math.ceil(h.w / 30 * h.dmg); i++) {
        const hx = x + r.range(2, h.w - 16), hw = r.range(10, 22);
        g.fillStyle = '#1b1d1a'; g.fillRect(hx, y + 2, hw, h.h - 4);
        g.fillStyle = '#5a2116'; for (let j = 0; j < 3; j++) g.fillRect(hx + 2 + j * hw / 3, y + 2, 1.5, h.h - 4);
      }
      g.fillStyle = 'rgba(110,104,92,0.8)';
      for (let i = 0; i < h.w * 0.3; i++) g.fillRect(x + r.range(-6, h.w + 6), y + h.h + r.range(-2, 8), r.range(2, 4), r.range(2, 3));
    }
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.4; g.strokeRect(x, y, h.w, h.h);
  }

  paintTrees(g, m.trees, d0, d1, m.treeCols);
  if (S.snow) {
    // snow on the firs
    const i0 = lowerBound(m.trees, d0 - 16), p = new Path2D();
    for (let i = i0; i < m.trees.length && m.trees[i].d < d1 + 16; i++) {
      const t = m.trees[i];
      p.moveTo(t.x - t.r * 0.2 + t.r * 0.4, -t.d - t.r * 0.25); p.arc(t.x - t.r * 0.2, -t.d - t.r * 0.25, t.r * 0.4, 0, TAU);
    }
    g.fillStyle = 'rgba(235,233,224,0.65)'; g.fill(p);
  }
  if (m.paintExtra) return m.paintExtra(g, c);
  return null;
}

// ============================== MARKED IMPACTS =============================

// A red ring on the ground that closes over `dur` seconds; then the round
// lands and anything inside `r` takes `dmg`. src: where it was fired from, so
// the round can be drawn coming in.
function addMark(x, y, opts = {}) {
  const G = Game;
  const mk = Object.assign({ x, d: worldD(y), r: 36, t: 0, dur: 1.6, dmg: 14, src: null, fly: 0.55 }, opts);
  (G.marks || (G.marks = [])).push(mk);
  return mk;
}

function updateMarks(dt) {
  const G = Game, L = G.marks;
  if (!L || !L.length) return;
  const p = G.player;
  for (let i = L.length - 1; i >= 0; i--) {
    const mk = L[i];
    mk.t += dt;
    if (mk.t < mk.dur) continue;
    const y = groundY(mk.d);
    explosion(mk.x, y, mk.r * 0.75, { ground: true });
    smokePuff(mk.x + rand(-6, 6), y + rand(-6, 6), mk.r * 0.35, { alpha: 0.45 });
    if (!onWater(mk.x, mk.d)) Terrain.decal(mk.x, mk.d, mk.r * 0.6, mk.scorch ? decalScorch(mk.r * 0.45, mk.r * 0.4) : decalCrater(mk.r * 0.4));
    if (p.alive && dist2(p.x, p.y, mk.x, y) < (mk.r + 7) ** 2) damagePlayer(p, mk.dmg);
    if (mk.onLand) mk.onLand(mk);
    L[i] = L[L.length - 1]; L.pop();
  }
}

function drawMarks(ctx) {
  const L = Game.marks;
  if (!L || !L.length) return;
  for (const mk of L) {
    const y = groundY(mk.d), u = clamp(mk.t / mk.dur, 0, 1);
    if (y < -60 || y > H + 60) continue;
    const blink = mk.dur - mk.t < 0.4 ? Math.floor(Game.t * 16) % 2 === 0 : true;
    // a dark rim under the ring so it reads on any ground, then the ring
    ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(mk.x, y, mk.r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = blink ? PC.redHi : PC.yellow; ctx.lineWidth = 3; ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(mk.x, y, mk.r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(mk.x, y, mk.r * (1 - u) + 3, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.3; ctx.fillStyle = PC.redHi;
    ctx.beginPath(); ctx.arc(mk.x, y, mk.r * u, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    // the round coming in over the last part of the countdown
    const left = mk.dur - mk.t;
    if (mk.src && left < mk.fly) {
      const v = 1 - left / mk.fly, sx = mk.src[0], sy = groundY(mk.src[1]), arc = mk.arc || 120;
      const at = q => [lerp(sx, mk.x, q), lerp(sy, y, q) - Math.sin(q * Math.PI) * arc];
      const [bx, by] = at(v);
      if (mk.glob) {
        // a glob of burning slag: its shadow runs straight along the ground
        // while the glob arcs over, trailing flame, bigger at the top
        ctx.globalAlpha = 0.4; ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(lerp(sx, mk.x, v), lerp(sy, y, v), 7, 4, 0, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 1; k <= 5; k++) {
          const q = v - k * 0.045;
          if (q <= 0) break;
          const [tx, ty] = at(q), s = 16 - k * 2.4;
          ctx.globalAlpha = 0.85 - k * 0.14;
          ctx.drawImage(SPR.glowO.img, tx - s, ty - s, s * 2, s * 2);
        }
        const lift = Math.sin(v * Math.PI), s = 18 + lift * 8;
        ctx.globalAlpha = 0.9;
        ctx.drawImage(SPR.glowO.img, bx - s, by - s, s * 2, s * 2);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        const r = 6 + lift * 4;
        ctx.fillStyle = PC.rust; ctx.beginPath(); ctx.arc(bx, by, r + 2, 0, TAU); ctx.fill();
        ctx.fillStyle = PC.orange; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill();
        ctx.fillStyle = PC.hot; ctx.beginPath(); ctx.arc(bx - 1, by - 1, r * 0.45, 0, TAU); ctx.fill();
        continue;
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowO.img, bx - 8, by - 8, 16, 16);
      ctx.drawImage(SPR.glowY.img, bx - 3, by - 3, 6, 6);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

// ============================== UNITS ======================================

function drawSabre(g) {
  // a heavy twin-engined interceptor, bigger than a Dart: broad clipped wings
  // with a missile on each tip, canards, twin fins, and an oxblood band
  const metal = linGrad(g, 0, -8, 0, 22, ['#5e554b', '#2a2622']);
  both(s => {
    polyS(g, [[5, -6], [24, 8], [24, 15], [6, 14]], s); fillStroke(g, metal, '#0e0f0d', 0.8);
    polyS(g, [[12.5, -0.5], [16.5, 2.5], [16.5, 14.6], [12.5, 14.4]], s); g.fillStyle = EN_RED; g.fill();
    polyS(g, [[4, 15], [13, 21], [13, 24.5], [4, 24]], s); fillStroke(g, metal, '#0e0f0d', 0.6);
    polyS(g, [[4.2, -15], [10, -10.5], [10, -9], [4.2, -10.5]], s); fillStroke(g, metal, '#0e0f0d', 0.5);
    // wingtip missiles
    g.beginPath(); g.roundRect(s * 25.2 - 1.3, -1, 2.6, 19, 1); fillStroke(g, '#9a988c', '#0e0f0d', 0.5);
    g.fillStyle = EN_RED; g.fillRect(s * 25.2 - 1.3, -1, 2.6, 2.5);
    // twin fins, canted out
    g.beginPath(); g.moveTo(4.6 * s, 11); g.lineTo(8.2 * s, 23.5); g.strokeStyle = '#1b1915'; g.lineWidth = 2.4; g.stroke();
  });
  symPath(g, [[0, -28], [2.4, -22], [4.6, -12], [5.4, 0], [6.4, 12], [6.4, 22], [5, 25.5], [0, 25.5]]);
  fillStroke(g, linGrad(g, -6.4, 0, 6.4, 0, ['#2a2622', '#7a7064', '#2e2a25']), '#0e0f0d', 0.9);
  canopy(g, 0, -15, 2.4, 5.6, ['#e08236', '#5a2116']);
  polyS(g, [[0, -28], [1.9, -23.5], [-1.9, -23.5]]); g.fillStyle = EN_RED; g.fill();
  both(s => { g.beginPath(); g.arc(2.9 * s, 25.2, 2.4, 0, TAU); fillStroke(g, '#121310', '#0b0c0a', 0.5); });
}

function drawRipsaw(g) {
  // a six-wheeled lorry with the rack bed behind the cab (nose up)
  g.beginPath(); g.roundRect(-11, -26, 22, 52, 3); fillStroke(g, linGrad(g, -11, 0, 11, 0, ['#2f3424', '#56603a', '#2f3424']), '#121310', 1);
  g.fillStyle = '#1b1d1a'; for (const y of [-18, 6, 17]) for (const s of [-1, 1]) g.fillRect(s * 12 - (s < 0 ? 2 : 0), y - 4, 2, 8);
  g.beginPath(); g.roundRect(-9, -26, 18, 13, 2); fillStroke(g, '#3f4630', '#121310', 0.8);
  g.fillStyle = '#2c444c'; g.fillRect(-7, -24, 14, 4);
  g.fillStyle = EN_RED; g.fillRect(-11, -11, 22, 2);
}
function drawRipsawRack(g) {
  // a box launcher of twelve tubes (nose up = the way it fires)
  g.beginPath(); g.roundRect(-9, -14, 18, 24, 2); fillStroke(g, '#4c5433', '#121310', 0.9);
  g.fillStyle = '#121310';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { g.beginPath(); g.arc(-5 + c * 5, -10 + r * 5, 1.6, 0, TAU); g.fill(); }
  g.fillStyle = '#383a35'; g.fillRect(-4, 10, 8, 5);
}

function drawFlakturm(g) {
  // a square concrete tower with a gun platform at each corner
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-30, -24, 64, 62);
  g.beginPath(); g.rect(-36, -36, 72, 72); fillStroke(g, linGrad(g, -36, -36, 36, 36, ['#9a988c', '#717068', '#4f4e48']), '#1b1d1a', 1.4);
  g.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = -30; i < 36; i += 12) { g.fillRect(i, -36, 1.5, 72); g.fillRect(-36, i, 72, 1.5); }
  g.beginPath(); g.rect(-16, -16, 32, 32); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
  g.beginPath(); g.arc(0, 0, 8, 0, TAU); fillStroke(g, '#383a35', '#1b1d1a', 0.8);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    g.beginPath(); g.arc(sx * 26, sy * 26, 11, 0, TAU); fillStroke(g, '#88867b', '#1b1d1a', 1);
    g.beginPath(); g.arc(sx * 26, sy * 26, 7, 0, TAU); g.fillStyle = '#4f4e48'; g.fill();
  }
  g.fillStyle = EN_RED; g.fillRect(-36, -2, 6, 4); g.fillRect(30, -2, 6, 4);
}

function drawBarge(g) {
  // an armored canal barge, bow up: a long hull, a casemate and a deck gun ring
  polyS(g, [[0, -46], [11, -38], [13, -26], [13, 40], [10, 46], [-10, 46], [-13, 40], [-13, -26], [-11, -38]]);
  fillStroke(g, linGrad(g, -13, 0, 13, 0, ['#2b2c26', '#5a5b52', '#2b2c26']), '#0e0f0d', 1.1);
  g.fillStyle = '#3d3e37'; g.fillRect(-10, -20, 20, 54);
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = -16; y < 34; y += 8) g.fillRect(-10, y, 20, 1.5);
  g.beginPath(); g.roundRect(-8, 18, 16, 16, 2); fillStroke(g, '#4c4d45', '#0e0f0d', 0.8);
  g.fillStyle = '#2c444c'; g.fillRect(-6, 20, 12, 3);
  g.beginPath(); g.arc(0, -12, 8, 0, TAU); fillStroke(g, '#4c4d45', '#0e0f0d', 0.8);
  g.fillStyle = EN_RED; g.fillRect(-13, 36, 26, 2.4);
}

function buildAct3Sprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.sabre = P(58, 60, drawSabre);
  SPR.ripsaw = P(30, 56, drawRipsaw);
  SPR.ripsawRack = P(22, 34, drawRipsawRack);
  SPR.flakturm = P(78, 78, drawFlakturm);
  SPR.barge = P(30, 96, drawBarge);
}

// --- Sabre interceptor ------------------------------------------------------
AIR_TYPES.sabre = {
  spr: 'sabre', hp: 40, r: 19, score: 900, credits: 120, size: 32, fire: fireSabre,
  hull: [[0, -28], [5, -6], [26.5, 8], [26.5, 17], [13, 21], [13, 24.5], [0, 25.5]],
};
// A pass: down at you fast, a twin burst, sometimes a missile, then it banks
// away and climbs out the side.
function spawnSabre(x, w = {}) {
  const p = Game.player, tx = clamp(p.x + rand(-70, 70), 70, W - 70), side = w.side || (x < W / 2 ? -1 : 1);
  const P0 = [x, -50], P1 = [tx, clamp(p.y - rand(110, 180), 260, 520)], P2 = [tx - side * 560, rand(80, 240)];
  return spawnAir('sabre', bezPath(P0, P1, P2, w.dur || 2.7), { fireT: 0.6, volley: 0, missile: w.missile ?? chance(0.4), drop: w.drop || null });
}
WAVE_TYPES.sabre = (w, at) => (w.xs || [200, 400]).forEach((x, i) => at(i * (w.gap || 0.35), () => spawnSabre(x, i === 0 ? w : Object.assign({}, w, { drop: null }))));
function fireSabre(e) {
  e.volley++;
  if (e.volley <= 3) {
    e.fireT = 0.11;
    const aim = aimFrom(e.x, e.y);
    for (const s of [-1, 1]) eShot(e.x + s * 5, e.y + 10, aim + rand(-0.03, 0.03), 300, SPR.bRed, 6, 5);
    Sfx.eshot();
  } else if (e.volley === 4 && e.missile && e.y < Game.player.y - 80) {
    e.fireT = 9;
    launchMissile(e.x, e.y + 8, aimFrom(e.x, e.y));
  } else e.fireT = 9;
}

// --- Ripsaw rocket artillery ----------------------------------------------
Object.assign(GROUND_TYPES, {
  ripsaw: { spr: 'ripsaw', turret: 'ripsawRack', hp: 60, r: 16, score: 900, credits: 160, size: 26, sh: 3, turn: 1.6, wreck: 22, fire: fireRipsaw },
  flakturm: { spr: 'flakturm', hp: 340, rect: [36, 36], score: 4000, credits: 500, size: 60, sh: 0, update: updateFlakturm, draw: drawFlakturmGuns },
  barge: { spr: 'barge', turret: 'flakTurret', hp: 160, rect: [13, 44], score: 1500, credits: 180, size: 40, sh: 0, water: true, sink: 2.4, turn: 2.2, update: updateBarge, fire: fireBarge },
});

// Marks five spots around where you are (and where you're heading); the
// rockets come in on them a second and a half later.
function fireRipsaw(o, dt, aim) {
  const G = Game, p = G.player;
  o.fireT -= dt * (G.lit > 0 ? LIT_FIRE : 1);
  if (o.fireT > 0 || o.sy > H * 0.6) return;
  o.fireT = rand(6.2, 7.4) / G.diff; o.muzzle = 0.4;
  // The salvo lands where you're heading and out in front of you: one just
  // ahead of where you'll be, one straight ahead, two on the diagonals and
  // one further out. The rings are painted on the ground and scroll down as
  // they count, so each is laid that much higher to land on its spot.
  const spots = [[0, -20], [0, -110], [-80, -70], [80, -70], [rand(-120, 120), rand(-190, -140)]];
  spots.forEach(([ox, oy], i) => G.later(i * 0.12, () => {
    if (G.state !== 'play') return;
    const dur = 1.5 + i * 0.12, lead = dur * 0.5;
    const lx = clamp(p.x + p.vx * lead + ox, 40, W - 40);
    const ly = clamp(p.y + p.vy * lead + oy, 110, H - 70);
    addMark(lx, Math.max(40, ly - G.scroll * dur), { r: 34, dur, dmg: 12, src: [o.sx, o.d] });
    smokePuff(o.sx + rand(-6, 6), o.sy + rand(-6, 6), 8, { alpha: 0.5 });
  }));
  Sfx.missile();
  // (each battery's first salvo may get a call from Tinker)
  if (!o.called) { o.called = true; callout('rockets', 1.2); }
}

// --- Flakturm ---------------------------------------------------------------
// The four corner guns take turns: aimed flak, one after another; every few
// seconds a ring of rounds from the roof.
function updateFlakturm(o, dt) {
  const G = Game, p = G.player;
  o.guns = o.guns || [Math.PI, Math.PI, Math.PI, Math.PI];
  o.gi = o.gi || 0; o.gunT = o.gunT ?? rand(0.8, 1.6); o.ringT = o.ringT ?? rand(3, 5);
  for (let i = 0; i < 4; i++) {
    const [gx, gy] = flakturmCorner(o, i);
    o.guns[i] = turnToward(o.guns[i], headingOf(p.x - gx, p.y - gy), 3 * dt);
  }
  o.tx = o.sx; o.ty = o.sy;
  if (o.deck || !p.alive || G.state !== 'play' || o.sy < 20 || o.sy > H - 120 || o.sy > p.y - 40) return false;
  const fast = o.fast || 1;
  o.gunT -= dt * fast * (G.lit > 0 ? LIT_FIRE : 1);
  if (o.gunT <= 0) {
    o.gunT = rand(1.1, 1.4) / G.diff;
    const i = o.gi++ % 4, [gx, gy] = flakturmCorner(o, i);
    o.muzzle = 0.1; o.gm = i;
    flakShell(gx + dirX(o.guns[i]) * 12, gy + dirY(o.guns[i]) * 12, p.x + rand(-30, 30), p.y + rand(-24, 16), 260, 8);
    Sfx.cannon();
  }
  o.ringT -= dt * fast;
  if (o.ringT <= 0) {
    o.ringT = rand(5, 6) / G.diff;
    const a0 = rand(0, TAU);
    for (let k = 0; k < 12; k++) eShot(o.sx, o.sy, a0 + (k / 12) * TAU, 140, SPR.bPink, 6, 5);
    Sfx.eshot();
  }
  return false;
}
const flakturmCorner = (o, i) => [o.sx + (i % 2 ? 26 : -26), o.sy + (i < 2 ? -26 : 26)];
function drawFlakturmGuns(ctx, o) {
  if (!o.guns) return;
  for (let i = 0; i < 4; i++) {
    const [gx, gy] = flakturmCorner(o, i);
    drawSpr(ctx, SPR.flakTurret, gx, gy, o.guns[i]);
    if (o.flash > 0) drawSpr(ctx, SPR.flakTurret, gx, gy, o.guns[i], 1, 0.6, 1, 'white');
    if (o.muzzle > 0 && o.gm === i) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowY.img, gx + dirX(o.guns[i]) * 14 - 9, gy + dirY(o.guns[i]) * 14 - 9, 18, 18);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

// --- armored barge ------------------------------------------------------------
// Pushes up the canal at walking pace (a mission can strand it: o.stranded).
function updateBarge(o, dt) {
  const m = Game.map;
  if (!o.stranded && m.canalX) {
    o.d += (o.speed ?? 14) * dt;
    o.x = m.canalX(o.d) + (o.lane || 0);
    o.sx = o.x; o.sy = groundY(o.d);
    if (chance(dt * 8)) FX.add({ kind: 'ring', x: o.sx + rand(-10, 10), y: o.sy + 46, size: 4, grow: 26, life: 0.7, alpha: 0.35, ground: true, layer: 'ground', color: PC.bone });
  }
  if (o.stranded) o.rot = approach(o.rot, o.tilt || 0.08, 0.05, dt);
  return true;
}
function fireBarge(o, dt, aim) {
  const G = Game, p = G.player;
  o.fireT -= dt;
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.25;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.12; o.muzzle = 0.06;
      eShot(o.tx + dirX(o.trot) * 14, o.ty + dirY(o.trot) * 14, o.trot + rand(-0.05, 0.05), 230, SPR.bOrange, 6);
      Sfx.eshot();
    }
  } else if (o.fireT <= 0 && aligned) {
    o.volley = (o.volley || 0) + 1;
    if (o.volley % 3 === 0) {
      o.fireT = rand(2.6, 3.2) * (o.slow || 1) / G.diff; o.muzzle = 0.12;
      flakShell(o.tx, o.ty, p.x, p.y, 250, 8);
    } else { o.burst = o.stranded ? 3 : 4; o.burstT = 0; o.fireT = rand(1.8, 2.4) * (o.slow || 1) * (o.stranded ? 1.5 : 1) / G.diff; }
  }
}

// ============================== HELPERS ====================================

// Waves on a loop while `alive()` holds, every `every` seconds, starting
// after `delay`.
function loopWaves(G, seq, every, alive, delay = 6) {
  let i = 0;
  const next = () => {
    if (!alive() || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(typeof every === 'function' ? every() : every, next);
  };
  G.later(delay, next);
}

// Air-to-air boss parts: a part list → seeker targets
function pushParts(L, b, parts) {
  for (const q of parts) if (q.alive) L.push({ ref: q, x: b.x + q.ox, y: b.y + q.oy, seek: true });
}
