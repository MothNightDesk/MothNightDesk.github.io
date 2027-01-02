/**
 * Kuramoto Coupled-Oscillator Synchronization Ring (Kyoto, 1975)
 * Pure nonlinear-dynamics module — N coupled phase oscillators:
 *   d(theta_i)/dt = omega_i + K * R * sin(psi - theta_i)
 * with Lorentzian natural frequencies (scale gamma), exact critical coupling K_c = 2*gamma,
 * and exact bifurcation order parameter R(K) = sqrt(1 - K_c / K) for K > K_c.
 */

export const TRIALS = [
  {
    id: 'firefly',
    name: 'Firefly Swarm (K=3.2)',
    K: 3.2,
    gamma: 0.6,
    note: 'Above K_c = 1.20, Southeast Asian fireflies and cardiac pacemaker cells lock into a single glowing rhythm (R ≈ 0.79)!'
  },
  {
    id: 'critical',
    name: 'Critical Edge (K=1.25)',
    K: 1.25,
    gamma: 0.6,
    note: 'Right above Yoshiki Kuramoto’s exact critical threshold K_c = 2γ = 1.20: coherence flickers into existence.'
  },
  {
    id: 'incoherent',
    name: 'Incoherent Drift (K=0.25)',
    K: 0.25,
    gamma: 0.6,
    note: 'Below K_c, individual frequency diversity overwhelms coupling — all 64 oscillators drift independently (R ≈ 0).'
  },
  {
    id: 'locked',
    name: 'Crystal Lock (K=6.0)',
    K: 6.0,
    gamma: 0.6,
    note: 'Strong mean-field coupling snaps nearly the entire ring into a tight, unison phase cluster (R > 0.94).'
  }
];

/**
 * Exact critical coupling K_c = 2 * gamma for a Lorentzian frequency distribution.
 */
export function criticalCoupling(gamma = 0.6) {
  return 2.0 * Math.max(0.05, Number(gamma));
}

/**
 * Exact theoretical Kuramoto order parameter R_exact(K, gamma) in the N -> infinity limit.
 */
export function exactOrderParam(K, gamma = 0.6) {
  const kc = criticalCoupling(gamma);
  if (K <= kc) return 0.0;
  return Math.sqrt(1.0 - kc / K);
}

/**
 * Compute complex order parameter R * exp(i * psi) = (1/N) sum exp(i * theta_j).
 */
export function computeOrderParam(thetas) {
  let sumCos = 0;
  let sumSin = 0;
  const N = thetas.length;
  for (let i = 0; i < N; i++) {
    sumCos += Math.cos(thetas[i]);
    sumSin += Math.sin(thetas[i]);
  }
  const cx = sumCos / N;
  const cy = sumSin / N;
  return {
    R: Math.hypot(cx, cy),
    psi: Math.atan2(cy, cx),
    cx,
    cy
  };
}

/**
 * Create N oscillators with deterministic quantile-sampled Lorentzian natural frequencies
 * (smoothly matching g(omega) = (gamma/pi)/(omega^2 + gamma^2)) and random initial phases.
 */
export function createEnsemble(N = 64, gamma = 0.6, rng = Math.random) {
  const thetas = new Float64Array(N);
  const omegas = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    thetas[i] = rng() * Math.PI * 2.0;
    // Stratified Cauchy quantile in (0.04, 0.96) avoids extreme outlier tails on finite N
    const p = 0.04 + ((i + 0.5) / N) * 0.92;
    omegas[i] = gamma * Math.tan(Math.PI * (p - 0.5));
  }
  return { N, thetas, omegas, gamma };
}

/**
 * Advance ensemble by dt using 2nd-order midpoint / Heun integration.
 */
export function stepKuramoto(ens, K = 3.2, dt = 0.025) {
  const { N, thetas, omegas } = ens;
  const ord1 = computeOrderParam(thetas);
  const mid = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const d1 = omegas[i] + K * ord1.R * Math.sin(ord1.psi - thetas[i]);
    mid[i] = thetas[i] + 0.5 * dt * d1;
  }
  const ord2 = computeOrderParam(mid);
  const twoPi = Math.PI * 2.0;
  for (let i = 0; i < N; i++) {
    const d2 = omegas[i] + K * ord2.R * Math.sin(ord2.psi - mid[i]);
    let th = (thetas[i] + dt * d2) % twoPi;
    if (th < 0) th += twoPi;
    thetas[i] = th;
  }
  return computeOrderParam(thetas);
}
