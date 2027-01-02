/**
 * Bayes-Laplace Beta-Binomial Inference & Posterior Updating Engine
 * Exact Lanczos logGamma, Beta PDF, regularized incomplete beta CDF I_x(a, b),
 * 95% credible intervals, conjugate updating, and KL divergence information gain.
 */

export const PRESETS = {
  laplace: {
    name: 'Laplace Uniform',
    subtitle: 'Flat Beta(1, 1) prior with true rate θ* = 0.70 (Laplace Rule of Succession)',
    alpha0: 1.0,
    beta0: 1.0,
    trueTheta: 0.70
  },
  jeffreys: {
    name: 'Jeffreys Prior',
    subtitle: 'Scale-invariant Beta(0.5, 0.5) U-shaped prior with true rate θ* = 0.35',
    alpha0: 0.5,
    beta0: 0.5,
    trueTheta: 0.35
  },
  skeptic: {
    name: 'Skeptical Prior',
    subtitle: 'Strong fair-coin prior Beta(16, 16) challenged by a biased θ* = 0.78 coin',
    alpha0: 16.0,
    beta0: 16.0,
    trueTheta: 0.78
  },
  rare: {
    name: 'Rare Beacon',
    subtitle: 'Asymmetric low-rate prior Beta(1.5, 8.5) tracking a θ* = 0.18 signal',
    alpha0: 1.5,
    beta0: 8.5,
    trueTheta: 0.18
  }
};

export function createRng(seed = 1763) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// High-precision Lanczos approximation for ln(Gamma(z))
const LANCZOS_G = 7;
const LANCZOS_P = [
  0.99999999999980993,
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7
];

export function logGamma(z) {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm1 = z - 1;
  let x = LANCZOS_P[0];
  for (let i = 1; i < LANCZOS_P.length; i++) {
    x += LANCZOS_P[i] / (zm1 + i);
  }
  const t = zm1 + LANCZOS_G + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm1 + 0.5) * Math.log(t) - t + Math.log(x);
}

export function logBeta(a, b) {
  return logGamma(a) + logGamma(b) - logGamma(a + b);
}

export function betaPDF(x, a, b) {
  if (x <= 0 || x >= 1) {
    if (x === 0 && a === 1) return b;
    if (x === 1 && b === 1) return a;
    return 0;
  }
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logBeta(a, b));
}

// Digamma function psi(x) via recurrence + asymptotic expansion
export function digamma(x) {
  let res = 0;
  let z = x;
  while (z < 7) {
    res -= 1 / z;
    z += 1;
  }
  const inv = 1 / z;
  const inv2 = inv * inv;
  res += Math.log(z) - 0.5 * inv - inv2 * (1 / 12 - inv2 * (1 / 120 - inv2 / 252));
  return res;
}

/**
 * Exact KL divergence D_KL(Beta(a1, b1) || Beta(a0, b0)) in nats.
 */
export function betaKLDivergence(a1, b1, a0, b0) {
  const psiA1 = digamma(a1);
  const psiB1 = digamma(b1);
  const psiS1 = digamma(a1 + b1);
  return (
    logBeta(a0, b0) -
    logBeta(a1, b1) +
    (a1 - a0) * psiA1 +
    (b1 - b0) * psiB1 +
    (a0 - a1 + b0 - b1) * psiS1
  );
}

// Continued fraction for regularized incomplete beta I_x(a, b) (Numerical Recipes / Lentz)
function betacf(a, b, x) {
  const MAXIT = 200;
  const EPS = 3e-12;
  const FPMIN = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

export function betaCDF(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

export function betaQuantile(q, a, b) {
  if (q <= 0) return 0;
  if (q >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi);
    if (betaCDF(mid, a, b) < q) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/**
 * Compute full conjugate posterior summary for Beta(alpha0 + k, beta0 + n - k).
 */
export function computePosterior(alpha0, beta0, heads, trials) {
  const a = alpha0 + heads;
  const b = beta0 + (trials - heads);
  const mean = a / (a + b);
  const variance = (a * b) / ((a + b) * (a + b) * (a + b + 1));
  const std = Math.sqrt(variance);
  const mode = a > 1 && b > 1 ? (a - 1) / (a + b - 2) : mean;
  const ciLow = betaQuantile(0.025, a, b);
  const ciHigh = betaQuantile(0.975, a, b);
  const klNats = Math.max(0, betaKLDivergence(a, b, alpha0, beta0));
  const klBits = klNats / Math.LN2;
  return { alpha: a, beta: b, mean, std, mode, ciLow, ciHigh, klNats, klBits };
}
