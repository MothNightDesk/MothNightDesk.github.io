// Sumi — Pure ES-module wet-ink bristle & capillary paper diffusion engine
// Deterministic, testable in Node (verify_brush.mjs) and driven by index.html.

export const PIGMENTS = {
  sumi: {
    id: 'sumi',
    name: 'Nōboku (Deep Sumi)',
    rgb: [24, 24, 28],
    bleed: 0.92,
    granulation: 0.35,
  },
  tanboku: {
    id: 'tanboku',
    name: 'Tanboku (Mist Wash)',
    rgb: [64, 68, 76],
    bleed: 1.35,
    granulation: 0.55,
  },
  ai: {
    id: 'ai',
    name: 'Ai (Indigo Mineral)',
    rgb: [34, 58, 92],
    bleed: 1.15,
    granulation: 0.48,
  },
  shu: {
    id: 'shu',
    name: 'Shu (Vermilion)',
    rgb: [188, 52, 40],
    bleed: 0.72,
    granulation: 0.25,
  },
  ochre: {
    id: 'ochre',
    name: 'Ōdo (Warm Ochre)',
    rgb: [152, 108, 52],
    bleed: 0.95,
    granulation: 0.42,
  },
};

export const BRUSH_PRESETS = {
  fine: {
    id: 'fine',
    name: 'Mensō (Fine)',
    radius: 5.5,
    bristles: 9,
    capacity: 1.0,
    depletion: 0.00075,
  },
  medium: {
    id: 'medium',
    name: 'Chūfude (Medium)',
    radius: 13.5,
    bristles: 15,
    capacity: 1.0,
    depletion: 0.00055,
  },
  broad: {
    id: 'broad',
    name: 'Ōfude (Broad)',
    radius: 26.0,
    bristles: 21,
    capacity: 1.0,
    depletion: 0.00042,
  },
  hake: {
    id: 'hake',
    name: 'Hake (Wash Flat)',
    radius: 38.0,
    bristles: 25,
    capacity: 1.0,
    depletion: 0.00038,
    flat: true,
  },
};

export const SEALS = {
  moth: { id: 'moth', glyph: '蛾', label: 'Moth Seal (蛾)' },
  kiri: { id: 'kiri', glyph: '霧', label: 'Cape Kiri (霧)' },
  haru: { id: 'haru', glyph: '春', label: 'New Year (春)' },
};

export const STUDIES = {
  plum: { id: 'plum', name: 'Ume · New Year Plum', subtitle: 'Gnarled winter branch & vermilion buds' },
  bamboo: { id: 'bamboo', name: 'Take · Coastal Bamboo', subtitle: 'Arched culms & sharp sasa leaves' },
  pine: { id: 'pine', name: 'Matsu · Cape Kiri Pine', subtitle: 'Wind-bent needles above sea mist' },
  blank: { id: 'blank', name: 'Blank Gasenshi', subtitle: 'Unruled mulberry paper for kakizome' },
};

// Deterministic hash for kozo paper fiber grain (returns 0..1)
export function hash2D(x, y, seed = 1337) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

export class PaperField {
  constructor(cols = 200, rows = 125, seed = 2027) {
    this.cols = cols;
    this.rows = rows;
    this.size = cols * rows;
    this.seed = seed;

    // Static kozo paper fiber permeability (0.45 .. 1.0)
    this.fiber = new Float32Array(this.size);
    this.fiberAnisoX = new Float32Array(this.size);

    // Dynamic wet-ink buffers (premultiplied-like pigment mass + water)
    this.water = new Float32Array(this.size);
    this.rMass = new Float32Array(this.size);
    this.gMass = new Float32Array(this.size);
    this.bMass = new Float32Array(this.size);
    this.density = new Float32Array(this.size);

    // Scratch buffers for diffusion step
    this._wNext = new Float32Array(this.size);
    this._rNext = new Float32Array(this.size);
    this._gNext = new Float32Array(this.size);
    this._bNext = new Float32Array(this.size);
    this._dNext = new Float32Array(this.size);

    this.activeWetCells = 0;
    this._initFibers();
  }

  _initFibers() {
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const i = y * this.cols + x;
        const n1 = hash2D(x, y, this.seed);
        const n2 = hash2D(x >> 1, y >> 1, this.seed + 79);
        const streak = hash2D(x >> 2, y, this.seed + 193);
        this.fiber[i] = 0.52 + 0.24 * n1 + 0.14 * n2 + 0.10 * streak;
        // Slight horizontal paper-screen (sugeta) laid-line bias
        this.fiberAnisoX[i] = 0.92 + 0.22 * streak;
      }
    }
  }

  clear() {
    this.water.fill(0);
    this.rMass.fill(0);
    this.gMass.fill(0);
    this.bMass.fill(0);
    this.density.fill(0);
    this.activeWetCells = 0;
  }

  snapshot() {
    return {
      water: new Float32Array(this.water),
      rMass: new Float32Array(this.rMass),
      gMass: new Float32Array(this.gMass),
      bMass: new Float32Array(this.bMass),
      density: new Float32Array(this.density),
      activeWetCells: this.activeWetCells,
    };
  }

  restore(snap) {
    if (!snap) return;
    this.water.set(snap.water);
    this.rMass.set(snap.rMass);
    this.gMass.set(snap.gMass);
    this.bMass.set(snap.bMass);
    this.density.set(snap.density);
    this.activeWetCells = snap.activeWetCells;
  }

  // Deposit ink at normalized paper coordinates u,v in [0,1]
  deposit(u, v, radiusNorm, amount, waterAmt, rgb) {
    const cx = u * this.cols;
    const cy = v * this.rows;
    const rx = Math.max(1.0, radiusNorm * this.cols);
    const ry = Math.max(1.0, radiusNorm * this.rows * (this.cols / this.rows) * (this.rows / this.cols));
    const r = Math.max(1.1, rx);

    const x0 = Math.max(0, Math.floor(cx - r - 1));
    const x1 = Math.min(this.cols - 1, Math.ceil(cx + r + 1));
    const y0 = Math.max(0, Math.floor(cy - r - 1));
    const y1 = Math.min(this.rows - 1, Math.ceil(cy + r + 1));

    const rInv = 1 / r;
    const pr = rgb[0] / 255;
    const pg = rgb[1] / 255;
    const pb = rgb[2] / 255;

    for (let y = y0; y <= y1; y++) {
      const dy = (y + 0.5 - cy) * rInv;
      const dy2 = dy * dy;
      if (dy2 >= 1) continue;
      const rowOff = y * this.cols;
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) * rInv;
        const d2 = dx * dx + dy2;
        if (d2 >= 1) continue;

        const i = rowOff + x;
        const falloff = (1 - d2) * (1 - d2);
        const fGrain = this.fiber[i];
        const dep = amount * falloff * (0.72 + 0.38 * fGrain);
        const wDep = waterAmt * falloff * fGrain;

        const prevD = this.density[i];
        const nextD = Math.min(1.65, prevD + dep);
        const added = Math.max(0, nextD - prevD);

        if (added > 0.0001) {
          this.rMass[i] += pr * added;
          this.gMass[i] += pg * added;
          this.bMass[i] += pb * added;
          this.density[i] = nextD;
        }
        if (wDep > 0.001) {
          const prevW = this.water[i];
          this.water[i] = Math.min(1.5, prevW + wDep);
          if (prevW <= 0.015 && this.water[i] > 0.015) {
            this.activeWetCells++;
          }
        }
      }
    }
  }

  // Advance capillary ink diffusion & evaporation by dt seconds
  step(dt = 0.016) {
    if (this.activeWetCells === 0) return false;

    const cols = this.cols;
    const rows = this.rows;
    const water = this.water;
    const rMass = this.rMass;
    const gMass = this.gMass;
    const bMass = this.bMass;
    const density = this.density;
    const fiber = this.fiber;
    const anisoX = this.fiberAnisoX;

    const wNext = this._wNext;
    const rNext = this._rNext;
    const gNext = this._gNext;
    const bNext = this._bNext;
    const dNext = this._dNext;

    wNext.set(water);
    rNext.set(rMass);
    gNext.set(gMass);
    bNext.set(bMass);
    dNext.set(density);

    const diffRate = Math.min(0.22, dt * 5.2);
    const evapRate = dt * 0.34;
    let wetCount = 0;

    for (let y = 1; y < rows - 1; y++) {
      const rowOff = y * cols;
      for (let x = 1; x < cols - 1; x++) {
        const i = rowOff + x;
        const w = water[i];
        if (w <= 0.015) continue;

        const d = density[i];
        const f = fiber[i];
        const ax = anisoX[i];

        // 4-neighbor capillary flow weighted by fiber permeability
        const nL = i - 1;
        const nR = i + 1;
        const nU = i - cols;
        const nD = i + cols;

        const fL = Math.max(0, w - water[nL]) * fiber[nL] * ax;
        const fR = Math.max(0, w - water[nR]) * fiber[nR] * ax;
        const fU = Math.max(0, w - water[nU]) * fiber[nU] * 0.92;
        const fD = Math.max(0, w - water[nD]) * fiber[nD] * 0.92;

        const totalFlow = fL + fR + fU + fD;
        if (totalFlow > 0.0005) {
          const outW = Math.min(w * 0.42, totalFlow * diffRate * f);
          const pigCarry = outW * (d > 0.001 ? 0.62 / Math.max(0.25, w) : 0);
          const clampedPigFrac = Math.min(0.32, pigCarry);

          const invFlow = 1 / totalFlow;
          const kL = fL * invFlow;
          const kR = fR * invFlow;
          const kU = fU * invFlow;
          const kD = fD * invFlow;

          wNext[i] -= outW;
          wNext[nL] += outW * kL;
          wNext[nR] += outW * kR;
          wNext[nU] += outW * kU;
          wNext[nD] += outW * kD;

          if (clampedPigFrac > 0.0002 && d > 0.001) {
            const dOut = d * clampedPigFrac;
            const rOut = rMass[i] * clampedPigFrac;
            const gOut = gMass[i] * clampedPigFrac;
            const bOut = bMass[i] * clampedPigFrac;

            dNext[i] -= dOut;
            rNext[i] -= rOut;
            gNext[i] -= gOut;
            bNext[i] -= bOut;

            dNext[nL] += dOut * kL; rNext[nL] += rOut * kL; gNext[nL] += gOut * kL; bNext[nL] += bOut * kL;
            dNext[nR] += dOut * kR; rNext[nR] += rOut * kR; gNext[nR] += gOut * kR; bNext[nR] += bOut * kR;
            dNext[nU] += dOut * kU; rNext[nU] += rOut * kU; gNext[nU] += gOut * kU; bNext[nU] += bOut * kU;
            dNext[nD] += dOut * kD; rNext[nD] += rOut * kD; gNext[nD] += gOut * kD; bNext[nD] += bOut * kD;
          }
        }

        // Evaporation (faster on low-water fringes)
        const nextW = Math.max(0, wNext[i] - evapRate * (0.75 + 0.45 * (1 - f)));
        wNext[i] = nextW;
        if (nextW > 0.015) wetCount++;
      }
    }

    // Swap references
    this.water.set(wNext);
    this.rMass.set(rNext);
    this.gMass.set(gNext);
    this.bMass.set(bNext);
    this.density.set(dNext);
    this.activeWetCells = wetCount;
    return true;
  }

  // Total ink mass on paper (useful for verification & stats)
  totalInkMass() {
    let sum = 0;
    for (let i = 0; i < this.size; i++) sum += this.density[i];
    return sum;
  }
}

export class BrushEngine {
  constructor(width = 1000, height = 625) {
    this.width = width;
    this.height = height;
    this.paper = new PaperField(200, 125, 2027);

    this.presetId = 'medium';
    this.pigmentId = 'sumi';
    this.inkLoad = 0.92;
    this.waterLoad = 0.58;

    this.isDown = false;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.strokeDistance = 0;
    this.bristleInk = [];
    this.prevBristles = [];
    this.seals = []; // { x, y, sealId, angle, seed }
    this._resetBristles();
  }

  _resetBristles() {
    const preset = BRUSH_PRESETS[this.presetId];
    this.bristleInk = new Float32Array(preset.bristles);
    this.prevBristles = new Array(preset.bristles).fill(null);
    for (let i = 0; i < preset.bristles; i++) {
      // Slight natural variation in per-bristle ink load for realistic kasure splitting
      const centerDist = Math.abs((i / Math.max(1, preset.bristles - 1)) * 2 - 1);
      const jitter = (hash2D(i, 17, 901) - 0.5) * 0.14;
      this.bristleInk[i] = Math.max(0.05, Math.min(1.0, this.inkLoad * (1.04 - centerDist * 0.18 + jitter)));
    }
  }

  setPreset(presetId) {
    if (!BRUSH_PRESETS[presetId]) return;
    this.presetId = presetId;
    this._resetBristles();
  }

  setPigment(pigmentId) {
    if (!PIGMENTS[pigmentId]) return;
    this.pigmentId = pigmentId;
  }

  dipInk(ink = 0.95, water = null) {
    this.inkLoad = Math.max(0.08, Math.min(1.0, ink));
    if (water !== null) {
      this.waterLoad = Math.max(0.05, Math.min(1.0, water));
    }
    this._resetBristles();
  }

  beginStroke(x, y) {
    this.isDown = true;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.strokeDistance = 0;
    this.prevBristles = new Array(BRUSH_PRESETS[this.presetId].bristles).fill(null);
    return this._emitDab(x, y, 0.15, 0, true);
  }

  moveStroke(nx, ny, dt = 0.016) {
    if (!this.isDown) return [];
    const dx = nx - this.x;
    const dy = ny - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.75) return [];

    const speed = dist / Math.max(0.004, dt); // px/sec
    this.vx = this.vx * 0.45 + (dx / Math.max(0.004, dt)) * 0.55;
    this.vy = this.vy * 0.45 + (dy / Math.max(0.004, dt)) * 0.55;
    this.angle = Math.atan2(dy, dx);

    const preset = BRUSH_PRESETS[this.presetId];
    const stepSize = Math.max(1.8, preset.radius * 0.28);
    const steps = Math.max(1, Math.ceil(dist / stepSize));
    const dabs = [];

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = this.x + dx * t;
      const sy = this.y + dy * t;
      this.strokeDistance += dist / steps;
      const dab = this._emitDab(sx, sy, speed / 950, dist / steps, false);
      if (dab) dabs.push(dab);
    }

    this.x = nx;
    this.y = ny;
    return dabs;
  }

  endStroke() {
    this.isDown = false;
    this.prevBristles.fill(null);
  }

  _emitDab(x, y, speedNorm, segLen, isStart = false) {
    const preset = BRUSH_PRESETS[this.presetId];
    const pigment = PIGMENTS[this.pigmentId];
    const clampedSpeed = Math.max(0, Math.min(2.2, speedNorm));

    // Classic sumi-e physics: slower strokes press wider & wetter; faster strokes thin & split (kasure)
    const widthFactor = Math.max(0.32, 1.18 - clampedSpeed * 0.36);
    const effectiveRadius = preset.radius * widthFactor * (0.72 + 0.28 * this.inkLoad);

    // Kasure (flying white) probability rises with speed and low inkLoad
    const kasureThreshold = Math.max(0, (clampedSpeed * 0.38) + (1 - this.inkLoad) * 0.68 - this.waterLoad * 0.25);

    const perpX = -Math.sin(this.angle);
    const perpY = Math.cos(this.angle);

    const bristlesOut = [];
    const n = preset.bristles;
    let avgLoad = 0;

    for (let i = 0; i < n; i++) {
      const frac = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; // -1..1
      const spreadScale = isStart ? 0.22 : (preset.flat ? 1.05 : 0.84);
      const spread = effectiveRadius * spreadScale;
      const jitterPerp = (hash2D(i, 31, 419) - 0.5) * effectiveRadius * 0.14;

      const bx = x + perpX * (frac * spread + jitterPerp);
      const by = y + perpY * (frac * spread + jitterPerp);

      // Deplete bristle ink along stroke
      const edgeFactor = 0.8 + 0.45 * Math.abs(frac);
      const drain = segLen * preset.depletion * edgeFactor * (0.75 + 0.4 * clampedSpeed);
      this.bristleInk[i] = Math.max(0, this.bristleInk[i] - drain);
      const bLoad = this.bristleInk[i];
      avgLoad += bLoad;

      // Paper tooth skip for kasure dry-brush effect
      const paperTooth = hash2D(Math.floor(bx * 0.35), Math.floor(by * 0.35), 2027 + i);
      const skipped = bLoad <= 0.02 || (!isStart && paperTooth < kasureThreshold - bLoad * 0.45);
      const prev = this.prevBristles[i];

      if (skipped) {
        this.prevBristles[i] = null;
        continue;
      }

      const bRad = Math.max(0.9, (effectiveRadius / Math.sqrt(n)) * (preset.flat ? 1.25 : 1.5) * (0.65 + 0.45 * bLoad));
      const alpha = Math.min(0.88, (0.12 + 0.56 * bLoad) * (1.0 - this.waterLoad * 0.38));

      bristlesOut.push({
        x: bx,
        y: by,
        prevX: prev ? prev.x : bx,
        prevY: prev ? prev.y : by,
        r: bRad,
        alpha,
      });
      this.prevBristles[i] = { x: bx, y: by };
    }

    this.inkLoad = avgLoad / Math.max(1, n);

    // Deposit into wet capillary PaperField for real-time nijimi bleed
    if (bristlesOut.length > 0 && this.waterLoad > 0.08) {
      const u = x / this.width;
      const v = y / this.height;
      const rNorm = (effectiveRadius * 0.95) / this.width;
      const inkDep = (0.08 + 0.34 * this.inkLoad) * (1.1 - this.waterLoad * 0.35) * (1 / (1 + clampedSpeed * 0.8));
      const waterDep = this.waterLoad * pigment.bleed * (0.22 + 0.45 * this.inkLoad) * (1 / (1 + clampedSpeed * 0.9));
      this.paper.deposit(u, v, rNorm, inkDep, waterDep, pigment.rgb);
    }

    return {
      x,
      y,
      radius: effectiveRadius,
      speedNorm: clampedSpeed,
      pigment: pigment.rgb,
      bristles: bristlesOut,
      kasure: kasureThreshold > 0.45,
    };
  }

  stampSeal(x, y, sealId = 'moth', angle = 0) {
    if (!SEALS[sealId]) return null;
    const seal = {
      x,
      y,
      sealId,
      glyph: SEALS[sealId].glyph,
      angle,
      seed: Math.floor(x * 13 + y * 31) & 0xffff,
    };
    this.seals.push(seal);
    return seal;
  }
}
