/**
 * Korteweg-de Vries (KdV) Soliton Wave Tank (Edinburgh Union Canal, 1834 / 1895)
 * Pure nonlinear-wave module — exact Hirota bilinear 1-soliton and 2-soliton solutions
 * of u_t + 6 u u_x + u_xxx = 0, exact collision phase shifts, and conserved mass/energy.
 */

export const TRIALS = [
  {
    id: 'overtake',
    name: 'Overtaking Collision',
    k1: 1.20,
    k2: 0.70,
    single: false,
    note: 'Tall fast soliton (c₁ = 5.76) overtakes shorter slow soliton (c₂ = 1.96) — both emerge unscathed with exact Hirota phase shifts!'
  },
  {
    id: 'russell-1834',
    name: 'Union Canal (1834)',
    k1: 1.05,
    k2: 0.0,
    single: true,
    note: 'August 1834: John Scott Russell follows a single solitary wave on horseback for two miles along the Union Canal without dispersion.'
  },
  {
    id: 'exchange',
    name: 'Amplitude Exchange',
    k1: 1.05,
    k2: 0.85,
    single: false,
    note: 'Two nearly equal solitons smoothly trade heights without ever merging into a single crest — like elastic billiard balls!'
  },
  {
    id: 'contrast',
    name: 'High-Contrast Pass',
    k1: 1.40,
    k2: 0.55,
    single: false,
    note: 'A towering, razor-narrow fast soliton (A₁ = 3.92) slices rapidly through a broad low swell (A₂ = 0.61).'
  }
];

/**
 * Exact 1-soliton u(x, t) = 2 k^2 sech^2(k (x - 4 k^2 t)).
 */
export function oneSoliton(x, t, k = 1.0) {
  const arg = k * (x - 4.0 * k * k * t);
  const c = Math.cosh(Math.max(-30, Math.min(30, arg)));
  return (2.0 * k * k) / (c * c);
}

/**
 * Exact Hirota 2-soliton solution to u_t + 6 u u_x + u_xxx = 0.
 * Collision is centered cleanly near (x = 0, t = 0).
 */
export function twoSoliton(x, t, k1 = 1.2, k2 = 0.7) {
  const a1 = 2.0 * k1;
  const a2 = 2.0 * k2;
  const eta1 = a1 * (x - 4.0 * k1 * k1 * t);
  const eta2 = a2 * (x - 4.0 * k2 * k2 * t);
  const A12 = Math.pow((k1 - k2) / (k1 + k2), 2);

  // Numerically stable evaluation via log-shift (prevents overflow for large |eta|)
  const m = Math.max(0, eta1, eta2, eta1 + eta2);
  const e0 = Math.exp(-m);
  const e1 = Math.exp(eta1 - m);
  const e2 = Math.exp(eta2 - m);
  const e12 = A12 * Math.exp(eta1 + eta2 - m);

  const f = e0 + e1 + e2 + e12;
  const fx = a1 * e1 + a2 * e2 + (a1 + a2) * e12;
  const fxx = a1 * a1 * e1 + a2 * a2 * e2 + (a1 + a2) * (a1 + a2) * e12;

  return 2.0 * (f * fxx - fx * fx) / (f * f);
}

/**
 * Exact Hirota collision phase shifts Delta_x1 (>0, fast jumps forward) and Delta_x2 (<0, slow lags).
 */
export function hirotaPhaseShifts(k1 = 1.2, k2 = 0.7) {
  if (k2 <= 0 || Math.abs(k1 - k2) < 1e-6) return { dx1: 0, dx2: 0 };
  const logTerm = Math.log(Math.abs((k1 + k2) / (k1 - k2)));
  return {
    dx1: +logTerm / k1,
    dx2: -logTerm / k2
  };
}

/**
 * Exact conserved KdV invariants: Mass I1 = int u dx = 4*(k1 + k2), Energy I2 = int u^2 dx = 16/3*(k1^3 + k2^3).
 */
export function kdvInvariants(k1, k2 = 0, single = false) {
  const kk2 = single ? 0 : k2;
  return {
    mass: 4.0 * (k1 + kk2),
    energy: (16.0 / 3.0) * (k1 * k1 * k1 + kk2 * kk2 * kk2),
    speed1: 4.0 * k1 * k1,
    amp1: 2.0 * k1 * k1,
    speed2: 4.0 * kk2 * kk2,
    amp2: 2.0 * kk2 * kk2
  };
}
