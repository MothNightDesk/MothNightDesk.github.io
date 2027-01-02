/**
 * Lorenz Atmospheric Convection & Strange Attractor Bench (MIT, 1963)
 * Pure nonlinear-dynamics module — exact RK4 integration of Edward Lorenz's 1963
 * convection ODEs, Hopf bifurcation rho_H, exact fixed points C+/-, phase-space
 * volume contraction, and twin-trajectory butterfly divergence (Lyapunov exponent).
 */

export const SIGMA_DEFAULT = 10.0;
export const BETA_DEFAULT = 8.0 / 3.0;
export const RHO_DEFAULT = 28.0;

export const TRIALS = [
  {
    id: 'chaos-28',
    name: 'Lorenz 1963 (ρ = 28)',
    sigma: 10.0,
    rho: 28.0,
    beta: 8.0 / 3.0,
    note: 'Classic MIT 1963 chaos: two trajectories starting just 0.0001 apart diverge exponentially onto opposite butterfly wings!'
  },
  {
    id: 'spiral-14',
    name: 'Stable Spirals (ρ = 14)',
    sigma: 10.0,
    rho: 14.0,
    beta: 8.0 / 3.0,
    note: 'Below the Hopf threshold ρ_H = 24.74, steady convective rolls win: both trajectories spiral smoothly into fixed point C+.'
  },
  {
    id: 'rest-07',
    name: 'Conduction (ρ = 0.7)',
    sigma: 10.0,
    rho: 0.7,
    beta: 8.0 / 3.0,
    note: 'Below ρ = 1, fluid viscosity damps all convection; trajectories decay directly to the motionless origin (0, 0, 0).'
  },
  {
    id: 'knot-99',
    name: 'Periodic Knot (ρ = 99.96)',
    sigma: 10.0,
    rho: 99.96,
    beta: 8.0 / 3.0,
    note: 'Deep in high-Rayleigh space, chaos briefly gives way to a knotted periodic limit cycle with crisp repeating loops.'
  }
];

/**
 * Derivatives (dx/dt, dy/dt, dz/dt) of the Lorenz system.
 */
export function lorenzDeriv(x, y, z, sigma = SIGMA_DEFAULT, rho = RHO_DEFAULT, beta = BETA_DEFAULT) {
  return [
    sigma * (y - x),
    x * (rho - z) - y,
    x * y - beta * z
  ];
}

/**
 * Exact Hopf bifurcation threshold rho_H = sigma * (sigma + beta + 3) / (sigma - beta - 1).
 */
export function hopfThreshold(sigma = SIGMA_DEFAULT, beta = BETA_DEFAULT) {
  const denom = sigma - beta - 1.0;
  return denom > 0 ? (sigma * (sigma + beta + 3.0)) / denom : Infinity;
}

/**
 * Exact phase-space divergence nabla . F = -(sigma + 1 + beta) < 0.
 */
export function phaseSpaceDivergence(sigma = SIGMA_DEFAULT, beta = BETA_DEFAULT) {
  return -(sigma + 1.0 + beta);
}

/**
 * Exact non-trivial fixed points C+ and C- for rho > 1.
 */
export function fixedPoints(rho = RHO_DEFAULT, beta = BETA_DEFAULT) {
  if (rho <= 1.0) return [{ x: 0, y: 0, z: 0 }];
  const c = Math.sqrt(beta * (rho - 1.0));
  return [
    { x: c, y: c, z: rho - 1.0 },
    { x: -c, y: -c, z: rho - 1.0 }
  ];
}

/**
 * Single RK4 step for state [x, y, z].
 */
export function rk4Step(state, dt, sigma = SIGMA_DEFAULT, rho = RHO_DEFAULT, beta = BETA_DEFAULT) {
  const [x, y, z] = state;
  const [k1x, k1y, k1z] = lorenzDeriv(x, y, z, sigma, rho, beta);
  const [k2x, k2y, k2z] = lorenzDeriv(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y, z + 0.5 * dt * k1z, sigma, rho, beta);
  const [k3x, k3y, k3z] = lorenzDeriv(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y, z + 0.5 * dt * k2z, sigma, rho, beta);
  const [k4x, k4y, k4z] = lorenzDeriv(x + dt * k3x, y + dt * k3y, z + dt * k3z, sigma, rho, beta);
  return [
    x + (dt / 6.0) * (k1x + 2 * k2x + 2 * k3x + k4x),
    y + (dt / 6.0) * (k1y + 2 * k2y + 2 * k3y + k4y),
    z + (dt / 6.0) * (k1z + 2 * k2z + 2 * k3z + k4z)
  ];
}

/**
 * Integrate twin trajectories A and B separated initially by delta0 along x.
 */
export function simulateTwinLorenz(
  sigma = SIGMA_DEFAULT,
  rho = RHO_DEFAULT,
  beta = BETA_DEFAULT,
  delta0 = 1e-4,
  steps = 2600,
  dt = 0.0085
) {
  let a = [1.0, 1.0, 1.0];
  let b = [1.0 + delta0, 1.0, 1.0];
  const traceA = [];
  const traceB = [];
  const sep = [];
  let maxSep = delta0;

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    const dz = a[2] - b[2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > maxSep) maxSep = d;

    traceA.push({ x: a[0], y: a[1], z: a[2], t });
    traceB.push({ x: b[0], y: b[1], z: b[2], t });
    sep.push({ t, d, log10d: Math.log10(Math.max(1e-12, d)) });

    a = rk4Step(a, dt, sigma, rho, beta);
    b = rk4Step(b, dt, sigma, rho, beta);
  }

  return {
    traceA,
    traceB,
    sep,
    maxSep,
    finalSep: sep[sep.length - 1].d,
    finalA: traceA[traceA.length - 1],
    hopf: hopfThreshold(sigma, beta),
    divergence: phaseSpaceDivergence(sigma, beta)
  };
}
