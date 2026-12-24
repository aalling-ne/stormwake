'use strict';
// ---------------------------------------------------------------------------
// Relief: a tiny 3D modeller for pixel art. A model is a few solid parts
// (boxes, gables, cylinders, domes, cones...) laid out on a height field at
// four samples per game pixel. It is lit by one sun from the upper left,
// casts real shadows (on itself and on the ground), and is seen from almost
// straight above, tipped just enough that south walls show. The result is
// averaged down to game pixels and snapped to the palette.
//
// Every colour is a ramp of palette entries, dark to light; the light picks
// the step. So a red roof stays red in shade, the way it would if a person
// had pixelled it.
//
// Also here: Noise, a tileable noise field for painting ground pixel by pixel.
// ---------------------------------------------------------------------------

const TILT = 0.42;                 // how far a point one unit up shifts up the screen
const SUN = (() => { const v = [-0.50, -0.56, 0.80], l = Math.hypot(...v); return v.map(c => c / l); })();
const HALF = (() => { const v = [SUN[0], SUN[1], SUN[2] + 1], l = Math.hypot(...v); return v.map(c => c / l); })();
const SHADOW_RGB = [10, 14, 12], SHADOW_A = 0.46;

const ramp = (...hex) => hex.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
function rampAt(r, t) {
  const f = clamp(t, 0, 1) * (r.length - 1), i = Math.min(r.length - 2, f | 0), k = f - i, a = r[i], b = r[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

// Materials: each a ramp, dark to light
const MAT = {
  // roofs
  tile:     ramp('#2a2018', '#4a2a20', '#744032', '#9c5a3e', '#b9775a'),
  tileOld:  ramp('#2a2018', '#4f3b2a', '#6e4a36', '#8a6248', '#a37e5e'),
  slate:    ramp('#1b1d1a', '#2c3034', '#43484c', '#5b6266', '#788084'),
  thatch:   ramp('#2a2018', '#4f3b2a', '#7d5f3f', '#977650', '#b0915f'),
  tin:      ramp('#292b27', '#494b44', '#717068', '#a09c8d', '#b9b3a0'),
  rusty:    ramp('#2a2018', '#4f3b2a', '#6e4a36', '#8f5a38', '#a37e5e'),
  green:    ramp('#1d2616', '#28331d', '#424f2e', '#636e40', '#76804c'),
  tar:      ramp('#0e0f0d', '#1b1d1a', '#292b27', '#383a35', '#494b44'),
  // walls and hard things
  plaster:  ramp('#4f3b2a', '#717068', '#a09c8d', '#c8bda2', '#ebe2c8'),
  brick:    ramp('#2a2018', '#4a2a20', '#744032', '#8f5440', '#b9775a'),
  stone:    ramp('#292b27', '#494b44', '#717068', '#88867b', '#a09c8d'),
  concrete: ramp('#292b27', '#494b44', '#717068', '#a09c8d', '#b9b3a0'),
  timber:   ramp('#2a2018', '#3b2d21', '#5c4430', '#7d5f3f', '#977650'),
  steel:    ramp('#1b1d1a', '#383a35', '#5c5d55', '#88867b', '#b9b3a0'),
  dark:     ramp('#0e0f0d', '#1b1d1a', '#292b27', '#383a35', '#5c5d55'),
  white:    ramp('#494b44', '#88867b', '#b9b3a0', '#d3cbb4', '#ebe2c8'),
  olive:    ramp('#1d2616', '#28331d', '#424f2e', '#525e36', '#76804c'),
  // Directorate paint
  redPaint: ramp('#2a2018', '#5a2116', '#7e2f1b', '#8e2b26', '#b8483a'),
  oliveHi:  ramp('#1d2616', '#344126', '#525e36', '#76804c', '#8c935a'),
  heavy:    ramp('#0e0f0d', '#292b27', '#494b44', '#717068', '#a09c8d'),
  sandy:    ramp('#2a2018', '#57503c', '#7f7556', '#a08a5c', '#c4aa74'),
  canvas:   ramp('#28331d', '#45402f', '#6b6248', '#8c935a', '#968a66'),
  canvasPale: ramp('#45402f', '#6b6248', '#968a66', '#b9b3a0', '#d3cbb4'),
  hangar:   ramp('#1b1d1a', '#383a35', '#5c5d55', '#7f7f70', '#a09c8d'),
  deck:     ramp('#292b27', '#45402f', '#6b6248', '#88867b', '#a09c8d'),
  redTin:   ramp('#2a2018', '#4a2a20', '#7e2f1b', '#8f4434', '#a9563f'),
  sandbag:  ramp('#3b2d21', '#664c34', '#977650', '#b0915f', '#c4aa74'),
  soil:     ramp('#2a2018', '#3b2d21', '#4f3b2a', '#664c34', '#7d5f3f'),
  coal:     ramp('#0e0f0d', '#1b1d1a', '#292b27', '#383a35', '#494b44'),
  slag:     ramp('#292b27', '#383a35', '#4f4a42', '#6b645a', '#88867b'),
  straw:    ramp('#4f3b2a', '#7d5f3f', '#a39048', '#bda75a', '#d6c47e'),
  glass:    ramp('#131c22', '#22353e', '#38545a', '#5f7c79', '#7b958c'),
  // the Republic's slate, and its yellow recognition panels
  slateRep: ramp('#131c22', '#22353e', '#38545a', '#5f7c79', '#8a9ea6'),
  repYellow: ramp('#4f3b2a', '#a39048', '#c79a2e', '#e3c24e', '#f7d88a'),
  silk:     ramp('#5c5d55', '#a09c8d', '#c8bda2', '#d3cbb4', '#ebe2c8'),
  // canopies
  leaf:     ramp('#1d2616', '#28331d', '#3a4a28', '#525e36', '#6f7f3a'),
  leafB:    ramp('#1d2616', '#2c3a20', '#424f2e', '#5f6e3a', '#869447'),
  leafC:    ramp('#1b1d1a', '#28331d', '#344126', '#4a5a30', '#636e40'),
  pine:     ramp('#131c1a', '#1c2c22', '#2a4030', '#3c573e', '#56704a'),
  pineB:    ramp('#141c16', '#1d2616', '#28331d', '#344a2c', '#4c6238'),
  dry:      ramp('#2a2018', '#45402f', '#6b6248', '#8c935a', '#a39048'),
};

// ---------------------------------------------------------------------------
class Relief {
  // w, h: ground footprint in units, centred on the model's origin. Leave
  // room at the lower right for the shadow. px: units per output pixel.
  constructor(w, h, opt = {}) {
    // turned scenery needs room for its long side whichever way it lies
    if (opt.rot && !opt.split && !opt.base) { const c = Math.abs(Math.cos(opt.rot)), s = Math.abs(Math.sin(opt.rot)), w0 = w; w = Math.max(w, w * c + h * s); h = Math.max(h, w0 * s + h * c); }
    this.px = opt.px || 1 / PX;
    this.ss = opt.ss || 4;                      // samples per output pixel
    this.cell = this.px / this.ss;
    this.ow = Math.ceil(w / this.px / 2) * 2; this.oh = Math.ceil(h / this.px / 2) * 2;
    this.nx = this.ow * this.ss; this.ny = this.oh * this.ss;
    const n = this.nx * this.ny;
    this.H = new Float32Array(n); this.P = new Uint8Array(n);
    this.LX = new Float32Array(n); this.LY = new Float32Array(n);   // where on the part each sample sits
    this.GX = new Float32Array(n); this.GY = new Float32Array(n);   // slope, in world axes
    this.parts = [null];
    this.maxH = 0; this.rot = opt.rot || 0;
    this.dither = opt.dither || 0; this.edge = opt.edge === undefined ? 1 : opt.edge;
    this.outline = opt.outline ? hexToU32(opt.outline) : 0;
    this.noShadow = !!opt.noShadow;
    this.base = opt.base || 0;      // the model floats: nothing is drawn below this height (turrets)
    this.split = !!opt.split;       // hand the shadow back as its own canvas
    this.hover = !!opt.hover;       // with base: still shade the ground it stands clear of
    this.fill = opt.fill || null;   // a second, weaker light: { dir: [x, y, z], c: [r, g, b] }
  }
  // f(lx, ly) → height of the surface there, or -1 outside. rad: how far the
  // part reaches from (x, y). mat: { top, wall, tone(lx, ly, h), face(u, z, side) }
  add(f, rad, x, y, a, mat, opt = {}) {
    const ca0 = Math.cos(this.rot), sa0 = Math.sin(this.rot);
    const wx = x * ca0 - y * sa0, wy = x * sa0 + y * ca0, aa = a + this.rot;
    const ca = Math.cos(aa), sa = Math.sin(aa), c = this.cell;
    const id = this.parts.length, bx = opt.box;      // box: [x0, y0, x1, y1], where the part can be, to save calls
    this.parts.push(Object.assign({ ca, sa }, mat, opt));
    const ox = this.nx / 2, oy = this.ny / 2;
    const i0 = Math.max(0, Math.floor((wx - rad) / c + ox)), i1 = Math.min(this.nx - 1, Math.ceil((wx + rad) / c + ox));
    const j0 = Math.max(0, Math.floor((wy - rad) / c + oy)), j1 = Math.min(this.ny - 1, Math.ceil((wy + rad) / c + oy));
    if (i1 < i0 || j1 < j0) return this;
    // the part on its own, with a border, so slopes stay its own at the edges
    const bw = i1 - i0 + 3, F = new Float32Array(bw * (j1 - j0 + 3)).fill(-1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = (i + 0.5 - ox) * c - wx, dy = (j + 0.5 - oy) * c - wy;
      const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
      if (bx && (lx < bx[0] || ly < bx[1] || lx > bx[2] || ly > bx[3])) continue;
      F[(j - j0 + 1) * bw + i - i0 + 1] = f(lx, ly);
    }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = (j - j0 + 1) * bw + i - i0 + 1, h = F[q], k = j * this.nx + i;
      if (h < 0 || h <= this.H[k]) continue;
      let a1 = F[q + 1], a0 = F[q - 1], b1 = F[q + bw], b0 = F[q - bw];
      if (a1 < 0) a1 = h; if (a0 < 0) a0 = h; if (b1 < 0) b1 = h; if (b0 < 0) b0 = h;
      const dx = (i + 0.5 - ox) * c - wx, dy = (j + 0.5 - oy) * c - wy;
      this.H[k] = h; this.P[k] = id; this.LX[k] = dx * ca + dy * sa; this.LY[k] = -dx * sa + dy * ca;
      this.GX[k] = (a1 - a0) / (2 * c); this.GY[k] = (b1 - b0) / (2 * c);
      if (h > this.maxH) this.maxH = h;
    }
    return this;
  }
  // ---- parts: x, y centre; w across, l along (before turning by a); z base ----
  box(x, y, w, l, h, mat, a = 0) {
    const hw = w / 2, hl = l / 2;
    return this.add((u, v) => (Math.abs(u) <= hw && Math.abs(v) <= hl ? h : -1), Math.hypot(hw, hl) + 1, x, y, a, mat, { hw, hl });
  }
  // a pitched roof with its ridge along l; eave and ridge heights; hip > 0
  // slopes the gable ends too
  gable(x, y, w, l, eave, ridge, mat, a = 0, hip = 0) {
    const hw = w / 2, hl = l / 2, rise = ridge - eave;
    return this.add((u, v) => {
      if (Math.abs(u) > hw || Math.abs(v) > hl) return -1;
      let t = 1 - Math.abs(u) / hw;
      if (hip) t = Math.min(t, (hl - Math.abs(v)) / hip);
      return eave + rise * t;
    }, Math.hypot(hw, hl) + 1, x, y, a, mat, { hw, hl });
  }
  // a lean-to: rises from h0 at the -u side to h1 at +u
  shed(x, y, w, l, h0, h1, mat, a = 0) {
    const hw = w / 2, hl = l / 2;
    return this.add((u, v) => (Math.abs(u) <= hw && Math.abs(v) <= hl ? h0 + (h1 - h0) * (u + hw) / w : -1), Math.hypot(hw, hl) + 1, x, y, a, mat, { hw, hl });
  }
  // saw-tooth factory roof: n teeth across l
  sawtooth(x, y, w, l, eave, rise, n, mat, a = 0) {
    const hw = w / 2, hl = l / 2, p = l / n;
    return this.add((u, v) => {
      if (Math.abs(u) > hw || Math.abs(v) > hl) return -1;
      const t = ((v + hl) % p) / p;
      return eave + rise * (t < 0.82 ? t / 0.82 : (1 - t) / 0.18);
    }, Math.hypot(hw, hl) + 1, x, y, a, mat, { hw, hl, pitch: p });
  }
  // barrel vault (hangars, Nissen huts)
  vault(x, y, w, l, eave, ridge, mat, a = 0) {
    const hw = w / 2, hl = l / 2, rise = ridge - eave;
    return this.add((u, v) => (Math.abs(u) <= hw && Math.abs(v) <= hl ? eave + rise * Math.sqrt(Math.max(0, 1 - (u / hw) ** 2)) : -1), Math.hypot(hw, hl) + 1, x, y, a, mat, { hw, hl });
  }
  cyl(x, y, r, h, mat) { return this.add((u, v) => (u * u + v * v <= r * r ? h : -1), r + 1, x, y, 0, mat, { round: r }); }
  // cylinder with a coned or domed cap rising `cap` above h
  tank(x, y, r, h, cap, mat, dome = false) {
    return this.add((u, v) => {
      const q = Math.sqrt(u * u + v * v) / r;
      return q > 1 ? -1 : h + cap * (dome ? Math.sqrt(1 - q * q) : 1 - q);
    }, r + 1, x, y, 0, mat, { round: r });
  }
  cone(x, y, r, h, mat, z = 0) { return this.add((u, v) => { const q = Math.sqrt(u * u + v * v) / r; return q > 1 ? -1 : z + (h - z) * (1 - q); }, r + 1, x, y, 0, mat, { round: r }); }
  ring(x, y, r, inner, h, mat) { return this.add((u, v) => { const q = u * u + v * v; return q > r * r || q < inner * inner ? -1 : h; }, r + 1, x, y, 0, mat, { round: r }); }
  // a smooth mound with a noisy edge (heaps, bushes, rocks). pow < 1: blunter
  mound(x, y, r, h, mat, { seed = 1, rough = 0.25, lump = 0, pow = 0.5, squash = 1 } = {}) {
    return this.add((u, v) => {
      const vv = v / squash, a = Math.atan2(vv, u), rr = r * (1 - rough + rough * (0.5 + 0.5 * Math.sin(a * 3 + seed)) * (0.6 + 0.4 * Math.sin(a * 5 + seed * 2.7)) * 1.6);
      const q = (u * u + vv * vv) / (rr * rr);
      if (q > 1) return -1;
      const b = lump ? lump * (Noise.at((u + seed * 37) * 0.9, (v + seed * 91) * 0.9) - 0.5) : 0;
      return Math.max(0.2, h * Math.pow(1 - q, pow) + b * (1 - q));
    }, r * 1.4 + 1, x, y, 0, mat, { round: r });
  }

  // Render to { img, ax, ay }: draw img with its (ax, ay) pixel on the origin.
  render() {
    const { nx, ny, H, P, ss, cell, parts, maxH } = this;
    const up = Math.ceil(maxH * TILT / cell / ss) * ss;       // rows added above
    const rows = ny + up;
    const kind = new Uint8Array(nx * rows), R = new Float32Array(nx * rows), G = new Float32Array(nx * rows), B = new Float32Array(nx * rows);
    // the march toward the sun, in cells
    const hl = Math.hypot(SUN[0], SUN[1]), sx = SUN[0] / hl, sy = SUN[1] / hl, climb = SUN[2] / hl * cell;
    const stride = Math.max(1.7, maxH / climb / 40);
    const lit = (i, j, h) => {
      for (let t = 1.5; ; t += t < 10 ? 1 : stride) {
        const z = h + t * climb;
        if (z > maxH) return 1;
        const x = Math.round(i + sx * t), y = Math.round(j + sy * t);
        if (x < 0 || y < 0 || x >= nx || y >= ny) return 1;
        if (H[y * nx + x] > z + 0.4) return 0;
      }
    };
    const put = (q, c) => { kind[q] = 1; R[q] = c[0]; G[q] = c[1]; B[q] = c[2]; };
    const wallCol = (p, k, z) => {
      const lx = this.LX[k], ly = this.LY[k];
      let nxl, nyl, u, side;
      if (p.round) { const l = Math.hypot(lx, ly) || 1; nxl = lx / l; nyl = ly / l; u = Math.atan2(lx, ly) * p.round; side = 0; }
      else {
        const ex = p.hw - Math.abs(lx), ey = p.hl - Math.abs(ly);
        if (ex < ey) { nxl = Math.sign(lx); nyl = 0; u = ly; side = lx > 0 ? 1 : 3; } else { nxl = 0; nyl = Math.sign(ly); u = lx; side = ly > 0 ? 2 : 0; }
      }
      const wx = nxl * p.ca - nyl * p.sa, wy = nxl * p.sa + nyl * p.ca;
      const L = 0.46 + 0.42 * (wx * SUN[0] + wy * SUN[1]) + Math.min(0.1, z * 0.006);
      const f = p.face && p.face(u, z, side);
      if (Array.isArray(f)) return f;
      return rampAt(p.wall || p.top, L + (f || 0));
    };
    for (let i = 0; i < nx; i++) {
      let low = rows;                       // lowest screen row still unfilled below
      let ph = this.base;
      for (let j = ny - 1; j >= 0; j--) {
        const k = j * nx + i, h = H[k], id = P[k];
        const top = j + up - h * TILT / cell;
        const r0 = Math.max(0, Math.ceil(top));
        if (!id && this.base) {
          if (this.hover && !this.noShadow && !kind[(j + up) * nx + i] && !lit(i, j, 0)) kind[(j + up) * nx + i] = 2;
          ph = this.base; continue;
        }
        if (this.base) low = Math.min(low, Math.ceil(j + 1 + up - Math.min(ph, h) * TILT / cell));
        if (r0 < low) {
          if (!id) {
            if (!this.noShadow && !lit(i, j, 0)) kind[r0 * nx + i] = 2;
          } else {
            const p = parts[id];
            const steep = h - ph > 1.0;
            let topC = null;
            for (let r = low - 1; r >= r0; r--) {
              if (steep && r >= top + 1) { if (!p.open) put(r * nx + i, wallCol(p, k, (j + 1 + up - r) * cell / TILT)); continue; }
              if (!topC) {
                const gx = this.GX[k], gy = this.GY[k], l = Math.sqrt(gx * gx + gy * gy + 1);
                let d = Math.max(0, (-gx * SUN[0] - gy * SUN[1] + SUN[2]) / l);
                if (!lit(i, j, h)) d *= 0.32;
                const L = 0.12 + 0.88 * d;
                const t = p.tone && p.tone(this.LX[k], this.LY[k], h);
                topC = Array.isArray(t) ? (typeof t[0] === 'number' ? t.map(v => v * (0.55 + 0.5 * d)) : rampAt(t, L)) : rampAt(p.top, L + (t || 0));
                if (this.fill) {
                  const F = this.fill, q = Math.max(0, (-gx * F.dir[0] - gy * F.dir[1] + F.dir[2]) / l);
                  topC = [topC[0] * (1 + F.c[0] * q), topC[1] * (1 + F.c[1] * q), topC[2] * (1 + F.c[2] * q)];
                }
                if (p.shine) {      // a glint where the surface faces between the lamp and the eye
                  const q = Math.max(0, (-gx * HALF[0] - gy * HALF[1] + HALF[2]) / l), s = Math.pow(q, p.gloss || 40) * p.shine * (d > 0.33 ? 1 : 0.2);
                  topC = [topC[0] + 235 * s, topC[1] + 230 * s, topC[2] + 205 * s];
                }
              }
              put(r * nx + i, topC);
            }
          }
          low = r0;
        }
        ph = h;
      }
    }
    // down to pixels
    const ow = this.ow, oh = rows / ss;
    const cv = document.createElement('canvas'); cv.width = ow; cv.height = oh;
    const g = cv.getContext('2d'), im = g.createImageData(ow, oh), u = new Uint32Array(im.data.buffer);
    const solid = new Uint8Array(ow * oh), n2 = ss * ss;
    let cast = null, us = null, cg, cim;
    if (this.split && !this.noShadow) { cast = document.createElement('canvas'); cast.width = ow; cast.height = oh; cg = cast.getContext('2d'); cim = cg.createImageData(ow, oh); us = new Uint32Array(cim.data.buffer); }
    for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
      let n = 0, s = 0, r = 0, gg = 0, b = 0;
      for (let v = 0; v < ss; v++) for (let q = (y * ss + v) * nx + x * ss, e = q + ss; q < e; q++) {
        if (kind[q] === 1) { n++; r += R[q]; gg += G[q]; b += B[q]; } else if (kind[q] === 2) s++;
      }
      const o = y * ow + x;
      if (n * 2 >= n2) {
        const t = this.dither ? BAYER[(y & 3) * 4 + (x & 3)] * this.dither : 0;
        u[o] = snapRgb(r / n + t, gg / n + t, b / n + t); solid[o] = 1;
      } else if (s + n > 1) {
        const a = Math.min(1, (s + n) / n2) * SHADOW_A;
        if (this.split && this.noShadow) continue;
        (us || u)[o] = ((Math.round(a * 255) << 24) | (SHADOW_RGB[2] << 16) | (SHADOW_RGB[1] << 8) | SHADOW_RGB[0]) >>> 0;
      }
    }
    if (this.outline) {
      const u2 = u.slice();
      for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
        const o = y * ow + x;
        if (solid[o]) continue;
        if ((x > 0 && solid[o - 1]) || (x < ow - 1 && solid[o + 1]) || (y > 0 && solid[o - ow]) || (y < oh - 1 && solid[o + ow])) u2[o] = this.outline;
      }
      u.set(u2);
    } else if (this.edge) {
      // a darker lower-right rim sets the model off from the ground
      for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
        const o = y * ow + x;
        if (!solid[o]) continue;
        if ((y < oh - 1 && !solid[o + ow]) || (x < ow - 1 && !solid[o + 1])) {
          const p = u[o], k = 1 - 0.3 * this.edge;
          u[o] = snapRgb((p & 255) * k, ((p >>> 8) & 255) * k, ((p >>> 16) & 255) * k);
        }
      }
    }
    g.putImageData(im, 0, 0);
    if (cast) cg.putImageData(cim, 0, 0);
    return { img: cv, cast, ax: ow / 2, ay: up / ss + this.oh / 2 };
  }
}
function snapRgb(r, g, b) {
  r = r < 0 ? 0 : r > 255 ? 255 : r | 0; g = g < 0 ? 0 : g > 255 ? 255 : g | 0; b = b < 0 ? 0 : b > 255 ? 255 : b | 0;
  return LUT[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)];
}

// ---------------------------------------------------------------------------
// Stamps: rendered models, kept for the session and shared by every mission.
// ---------------------------------------------------------------------------
const Stamps = {
  cache: new Map(),
  TURN: TAU / 72,                    // models are turned in 5 degree steps
  get(key, make) {
    let s = this.cache.get(key);
    if (!s) { s = make(); this.cache.set(key, s); }
    return s;
  },
  // draw at world (x, d) into a chunk (or any canvas mapped the same way)
  put(g, s, x, d, d1) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(s.img, Math.round((x + CHUNK_PAD) * PX) - s.ax, Math.round((d1 - d) * PX) - s.ay);
    g.restore();
  },
};

// ---------------------------------------------------------------------------
// Tileable noise, 256 cells square. at(u, v): smooth 0..1; big blotches are
// about 32 cells across. grain(i, j): unsmoothed, one value per cell.
// ---------------------------------------------------------------------------
const Noise = (() => {
  const N = 256, t = new Float32Array(N * N), w = new Float32Array(N * N), R = makeRng(90210);
  for (let i = 0; i < w.length; i++) w[i] = R();
  let tot = 0;
  for (const [n, a] of [[8, 1], [16, 0.6], [32, 0.36], [64, 0.2], [128, 0.1]]) {
    const L = new Float32Array(n * n), s = N / n; tot += a;
    for (let i = 0; i < L.length; i++) L[i] = R();
    for (let y = 0; y < N; y++) {
      const fy = y / s, y0 = fy | 0, ty = fy - y0, uy = ty * ty * (3 - 2 * ty), r0 = (y0 % n) * n, r1 = ((y0 + 1) % n) * n;
      for (let x = 0; x < N; x++) {
        const fx = x / s, x0 = fx | 0, tx = fx - x0, ux = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % n;
        t[y * N + x] += a * lerp(lerp(L[r0 + x0], L[r0 + x1], ux), lerp(L[r1 + x0], L[r1 + x1], ux), uy);
      }
    }
  }
  // stretch to fill 0..1
  let lo = 9, hi = 0;
  for (let i = 0; i < t.length; i++) { t[i] /= tot; if (t[i] < lo) lo = t[i]; if (t[i] > hi) hi = t[i]; }
  for (let i = 0; i < t.length; i++) t[i] = (t[i] - lo) / (hi - lo);
  return {
    at(u, v) {
      const iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv;
      const x0 = iu & 255, x1 = (iu + 1) & 255, r0 = (iv & 255) << 8, r1 = ((iv + 1) & 255) << 8;
      const a = t[r0 + x0], b = t[r0 + x1], c = t[r1 + x0], d = t[r1 + x1];
      return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
    },
    grain: (i, j) => w[((j & 255) << 8) + (i & 255)],
  };
})();
