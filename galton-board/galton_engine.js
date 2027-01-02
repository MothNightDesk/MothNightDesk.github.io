/**
 * Galton Quincunx Bean Machine & Central Limit Theorem Engine
 * Exact Binomial PMF B(N, p), Gaussian CLT envelope N(Np, Np(1-p)),
 * Pascal's Triangle peg multiplicities, and empirical Chi-Square / TVD diagnostics.
 */

export const PRESETS = {
  classic: {
    name: 'Classic Quincunx',
    subtitle: 'Symmetric 12-row brass pegboard (p = 0.50) converging to the bell curve',
    rows: 12,
    p: 0.50
  },
  biased: {
    name: 'Biased Skew',
    subtitle: 'Tilted 12-row board (p = 0.72) showing asymmetric Binomial drift',
    rows: 12,
    p: 0.72
  },
  deep16: {
    name: 'Deep 16-Row',
    subtitle: '16-row De Moivre–Laplace board where Binomial & Gaussian nearly coincide',
    rows: 16,
    p: 0.50
  },
  pascal8: {
    name: 'Compact Pascal 8',
    subtitle: '8-row board highlighting Pascal counts 1·8·28·56·70·56·28·8·1',
    rows: 8,
    p: 0.50
  }
};

export function createRng(seed = 1873) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function logFactorial(n) {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log(i);
  return s;
}

export function binomialCoeff(n, k) {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  const m = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= m; i++) {
    res = (res * (n - m + i)) / i;
  }
  return Math.round(res);
}

export function buildPascalTriangle(rows) {
  const tri = [];
  for (let r = 0; r <= rows; r++) {
    const row = new Array(r + 1);
    for (let c = 0; c <= r; c++) {
      row[c] = c === 0 || c === r ? 1 : tri[r - 1][c - 1] + tri[r - 1][c];
    }
    tri.push(row);
  }
  return tri;
}

export function binomialPMF(n, p) {
  const probs = new Float64Array(n + 1);
  if (p <= 0) { probs[0] = 1; return probs; }
  if (p >= 1) { probs[n] = 1; return probs; }
  const logN = logFactorial(n);
  const logP = Math.log(p);
  const logQ = Math.log(1 - p);
  for (let k = 0; k <= n; k++) {
    const logC = logN - logFactorial(k) - logFactorial(n - k);
    probs[k] = Math.exp(logC + k * logP + (n - k) * logQ);
  }
  return probs;
}

export function gaussianPDF(x, mu, sigma) {
  if (sigma <= 1e-9) return 0;
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/**
 * Simulate one ball path through `rows` pegs with right-move probability `p`.
 * Returns { bin, steps: [0|1, ...] } where bin = sum(steps).
 */
export function simulateBallPath(rows, p, rng = Math.random) {
  const steps = new Uint8Array(rows);
  let bin = 0;
  for (let r = 0; r < rows; r++) {
    const right = rng() < p ? 1 : 0;
    steps[r] = right;
    bin += right;
  }
  return { bin, steps };
}

/**
 * Compute full empirical vs theoretical statistics for bin counts array `bins` (length N+1).
 */
export function computeBoardStats(bins, rows, p) {
  let total = 0;
  let sum = 0;
  for (let k = 0; k < bins.length; k++) {
    total += bins[k];
    sum += k * bins[k];
  }
  const theoryMean = rows * p;
  const theoryVar = rows * p * (1 - p);
  const theoryStd = Math.sqrt(theoryVar);
  const pmf = binomialPMF(rows, p);

  if (total === 0) {
    return {
      total: 0,
      sampleMean: 0,
      sampleStd: 0,
      theoryMean,
      theoryStd,
      chi2: 0,
      df: 0,
      tvd: 0,
      pmf
    };
  }

  const sampleMean = sum / total;
  let sq = 0;
  for (let k = 0; k < bins.length; k++) {
    const d = k - sampleMean;
    sq += bins[k] * d * d;
  }
  const sampleVar = total > 1 ? sq / (total - 1) : 0;
  const sampleStd = Math.sqrt(sampleVar);

  let chi2 = 0;
  let activeBins = 0;
  let tvd = 0;
  for (let k = 0; k < bins.length; k++) {
    const empP = bins[k] / total;
    tvd += 0.5 * Math.abs(empP - pmf[k]);
    const exp = total * pmf[k];
    if (exp >= 5.0) {
      const diff = bins[k] - exp;
      chi2 += (diff * diff) / exp;
      activeBins++;
    }
  }

  return {
    total,
    sampleMean,
    sampleStd,
    theoryMean,
    theoryStd,
    chi2,
    df: Math.max(1, activeBins - 1),
    tvd,
    pmf
  };
}
