/**
 * Maiman Ruby Optical Laser Cavity (Malibu, 1960)
 * Pure physics module — three-level Cr3+:Al2O3 (694.3 nm) rate equations,
 * population inversion threshold, cavity reflectivity loss & relaxation oscillations.
 */

export const LAMBDA_RUBY_NM = 694.3;       // nm (deep crimson R1 line)
export const PHOTON_EV = 1239.841984 / LAMBDA_RUBY_NM; // 1.7857 eV
export const TAU_21_MS = 3.0;              // ms upper metastable lifetime

export const TRIALS = [
  {
    id: 'maiman-1960',
    name: 'Maiman 1960 Lasing',
    pumpRate: 2.6,
    reflectivity: 0.92,
    qSwitch: false,
    note: 'May 16, 1960: intense xenon flashlamp pushes N₂ > N₁, igniting coherent 694.3 nm relaxation-oscillation spikes!'
  },
  {
    id: 'below-threshold',
    name: 'Below Threshold (LED)',
    pumpRate: 0.65,
    reflectivity: 0.92,
    qSwitch: false,
    note: 'Below threshold (N₂ < N₁), the ruby rod only emits incoherent spontaneous fluorescence — no lasing beam.'
  },
  {
    id: 'high-pump',
    name: 'High-Pump Strong Beam',
    pumpRate: 4.5,
    reflectivity: 0.94,
    qSwitch: false,
    note: 'Stronger optical pumping drives faster inversion buildup, higher peak spikes, and strong steady-state output.'
  },
  {
    id: 'q-switch',
    name: 'Q-Switched Giant Pulse',
    pumpRate: 3.4,
    reflectivity: 0.92,
    qSwitch: true,
    note: 'Holding the cavity Q closed lets inversion climb to n ≈ +0.58 before snapping open into one colossal laser pulse!'
  }
];

/**
 * Cavity decay rate gamma_c (in units of 1/ms) from output mirror reflectivity R2.
 */
export function cavityLossRate(reflectivity = 0.92) {
  const R2 = Math.max(0.30, Math.min(0.995, Number(reflectivity)));
  return 520.0 * (-Math.log(R2) + 0.04);
}

/**
 * Threshold population inversion n_th = gamma_c / G (with G = 1200.0 / tau).
 */
export function thresholdInversion(reflectivity = 0.92) {
  const G = 1200.0;
  return cavityLossRate(reflectivity) / G;
}

/**
 * Threshold pump rate W_p,th required to reach n = n_th in steady state:
 *   W_p (1 - n_th) = gamma_21 (1 + n_th)  =>  W_p,th = gamma_21 * (1 + n_th) / (1 - n_th).
 */
export function thresholdPumpRate(reflectivity = 0.92) {
  const gamma21 = 1.0; // normalized time in units of tau_21
  const nth = Math.min(0.95, thresholdInversion(reflectivity));
  return (gamma21 * (1 + nth)) / (1 - nth);
}

/**
 * Integrate three-level ruby laser rate equations via RK4 over t in [0, tMax] (units of tau_21).
 */
export function simulateLaser(pumpRate = 2.6, reflectivity = 0.92, qSwitch = false, tMax = 4.5, steps = 2000) {
  const dt = tMax / steps;
  const gamma21 = 1.0;
  const G = 1200.0;
  const B = 120.0;
  const betaSp = 0.0025;
  const gammaC_open = cavityLossRate(reflectivity);
  const nth = thresholdInversion(reflectivity);
  const wpTh = thresholdPumpRate(reflectivity);

  let n = -1.0; // all Cr3+ ions start in ground state E1
  let q = 0.0;
  const trace = [];
  let peakPower = 0;
  let maxInversion = -1;

  const deriv = (t, nn, qq) => {
    const gc = (qSwitch && t < 1.8) ? 2500.0 : gammaC_open;
    const dn = pumpRate * (1 - nn) - gamma21 * (1 + nn) - 2 * B * qq * nn;
    const dq = G * qq * nn - gc * qq + betaSp * Math.max(0, 1 + nn);
    return [dn, dq];
  };

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const outPower = (qSwitch && t < 1.8) ? 0 : q * (1 - reflectivity) * 42.0;
    if (outPower > peakPower) peakPower = outPower;
    if (n > maxInversion) maxInversion = n;
    trace.push({ t, n, q, power: outPower });

    const [k1n, k1q] = deriv(t, n, q);
    const [k2n, k2q] = deriv(t + dt * 0.5, n + k1n * dt * 0.5, Math.max(0, q + k1q * dt * 0.5));
    const [k3n, k3q] = deriv(t + dt * 0.5, n + k2n * dt * 0.5, Math.max(0, q + k2q * dt * 0.5));
    const [k4n, k4q] = deriv(t + dt, n + k3n * dt, Math.max(0, q + k3q * dt));

    n = Math.max(-1, Math.min(1, n + (dt / 6) * (k1n + 2 * k2n + 2 * k3n + k4n)));
    q = Math.max(0, q + (dt / 6) * (k1q + 2 * k2q + 2 * k3q + k4q));
  }

  const last = trace[trace.length - 1];
  return {
    trace,
    thresholdInversion: nth,
    thresholdPumpRate: wpTh,
    lasing: pumpRate > wpTh,
    peakPower,
    steadyPower: last.power,
    finalInversion: last.n,
    maxInversion
  };
}
