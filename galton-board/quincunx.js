// Sir Francis Galton's Quincunx & Probability Board (1873)
// Exact Binomial / De Moivre–Laplace Gaussian engine + ballistic pin-bounce beads

export const PRESETS = {
  fair12: {
    id: 'fair12',
    name: 'Symmetric 12-Row',
    rows: 12,
    bias: 0.50,
    note: 'Classic 1873 Royal Institution Quincunx — symmetric bell curve (p = 0.50).'
  },
  skew_right: {
    id: 'skew_right',
    name: 'Tilted Right (p=0.68)',
    rows: 12,
    bias: 0.68,
    note: 'Board tilted 6° right — asymmetric binomial drift toward upper bins.'
  },
  skew_left: {
    id: 'skew_left',
    name: 'Tilted Left (p=0.30)',
    rows: 12,
    bias: 0.30,
    note: 'Board tilted 7° left — negatively skewed binomial concentration.'
  },
  fine16: {
    id: 'fine16',
    name: '16-Row Fine Lattice',
    rows: 16,
    bias: 0.50,
    note: '136 brass pins — tighter relative convergence to the Normal curve.'
  },
  coarse8: {
    id: 'coarse8',
    name: '8-Row Pascal Ratios',
    rows: 8,
    bias: 0.50,
    note: 'Crisp Pascal row 8 ratios: 1 : 8 : 28 : 56 : 70 : 56 : 28 : 8 : 1.'
  }
};

export function createRng(seed) {
  if (seed === undefined || seed === null) return () => Math.random();
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function binomialCoeff(n, k) {
  if (k < 0 || k > n) return 0;
  const m = Math.min(k, n - k);
  let c = 1;
  for (let i = 1; i <= m; i++) {
    c = (c * (n - m + i)) / i;
  }
  return c;
}

export function binomialPMF(n, k, p) {
  if (k < 0 || k > n) return 0;
  return binomialCoeff(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

export function gaussianPDF(x, mu, sigma) {
  if (sigma <= 1e-9) return 0;
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

export function computeStats(bins, rows, p) {
  const numBins = rows + 1;
  let total = 0;
  for (let k = 0; k < numBins; k++) total += bins[k];

  const theoMean = rows * p;
  const theoVar = rows * p * (1 - p);
  const theoStd = Math.sqrt(theoVar);

  const pmf = new Array(numBins);
  const expected = new Array(numBins);
  for (let k = 0; k < numBins; k++) {
    pmf[k] = binomialPMF(rows, k, p);
    expected[k] = total * pmf[k];
  }

  let mean = 0;
  let variance = 0;
  let chiSquared = 0;
  let chiBins = 0;

  if (total > 0) {
    let sum = 0;
    for (let k = 0; k < numBins; k++) sum += k * bins[k];
    mean = sum / total;

    let sq = 0;
    for (let k = 0; k < numBins; k++) {
      const d = k - mean;
      sq += bins[k] * d * d;
    }
    variance = sq / total;

    for (let k = 0; k < numBins; k++) {
      if (expected[k] >= 1.0) {
        const diff = bins[k] - expected[k];
        chiSquared += (diff * diff) / expected[k];
        chiBins++;
      }
    }
  }

  return {
    total,
    mean,
    std: Math.sqrt(variance),
    theoMean,
    theoStd,
    pmf,
    expected,
    chiSquared,
    df: Math.max(1, chiBins - 1)
  };
}

export class GaltonBoard {
  constructor(presetId = 'fair12', seed = null) {
    this.rng = createRng(seed);
    this.loadPreset(presetId);
  }

  loadPreset(presetId) {
    const p = PRESETS[presetId] || PRESETS.fair12;
    this.presetId = p.id;
    this.preset = p;
    this.rows = p.rows;
    this.bias = p.bias;
    this.clear();
  }

  setParams({ rows, bias } = {}) {
    let changed = false;
    if (rows !== undefined) {
      const clamped = Math.max(8, Math.min(16, Math.round(rows)));
      if (clamped !== this.rows) { this.rows = clamped; changed = true; }
    }
    if (bias !== undefined) {
      const clamped = Math.max(0.20, Math.min(0.80, bias));
      if (Math.abs(clamped - this.bias) > 1e-6) { this.bias = clamped; changed = true; }
    }
    if (changed) this.clear();
  }

  clear() {
    this.bins = new Array(this.rows + 1).fill(0);
    this.beads = [];
    this.pinFlashes = new Map(); // "r,c" -> flash [0..1]
    this.totalSpawned = 0;
    this.lastLandedBin = -1;
    this.events = [];
  }

  spawnBead() {
    const firstDir = this.rng() < this.bias ? 1 : -1;
    this.beads.push({
      row: 0,           // current pin row index [0..rows-1]; row === rows means falling into bin
      col: 0,           // horizontal offset in half-pin units from center (at row r, col in [-r, +r] step 2)
      nextDir: firstDir,
      t: 0,             // progress [0..1] between row and row+1
      speed: 5.2 + this.rng() * 0.8, // rows per second
      trail: [],
      highlight: this.totalSpawned % 12 === 0 // occasional golden tracer bead
    });
    this.totalSpawned++;
  }

  // Instant statistical drop of N beads using exact Bernoulli row walks
  dropBatch(count = 100) {
    for (let i = 0; i < count; i++) {
      let rights = 0;
      for (let r = 0; r < this.rows; r++) {
        if (this.rng() < this.bias) rights++;
      }
      this.bins[rights]++;
      this.lastLandedBin = rights;
    }
    this.totalSpawned += count;
  }

  step(dt, speedMult = 1.0) {
    this.events = [];
    // Decay pin impact flashes
    for (const [key, val] of this.pinFlashes.entries()) {
      const nv = val - dt * 4.5;
      if (nv <= 0) this.pinFlashes.delete(key);
      else this.pinFlashes.set(key, nv);
    }

    const alive = [];
    for (let i = 0; i < this.beads.length; i++) {
      const b = this.beads[i];
      b.t += dt * b.speed * speedMult;

      while (b.t >= 1.0 && b.row < this.rows) {
        // Impact pin at (b.row, b.col) -> advance to next row
        const pinIdx = Math.round((b.col + b.row) / 2);
        this.pinFlashes.set(`${b.row},${pinIdx}`, 1.0);
        this.events.push({ type: 'pin', row: b.row, pin: pinIdx, dir: b.nextDir });

        b.col += b.nextDir;
        b.row += 1;
        b.t -= 1.0;

        if (b.row < this.rows) {
          b.nextDir = this.rng() < this.bias ? 1 : -1;
        }
      }

      if (b.row >= this.rows) {
        // Landed in bin k = (col + rows) / 2
        const bin = Math.max(0, Math.min(this.rows, Math.round((b.col + this.rows) / 2)));
        this.bins[bin]++;
        this.lastLandedBin = bin;
        this.events.push({ type: 'land', bin });
      } else {
        alive.push(b);
      }
    }
    this.beads = alive;
    return this.events;
  }

  getStats() {
    return computeStats(this.bins, this.rows, this.bias);
  }
}
