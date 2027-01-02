/**
 * LIGO Gravitational-Wave Chirp Interferometer (Hanford & Livingston, 2015)
 * Pure physics module — quadrupole inspiral-merger-ringdown strain h(t),
 * chirp mass M_c, 4 km Fabry-Perot arm displacement dL = h * L, and frequency sweep f(t).
 */

export const G_SI = 6.67430e-11;
export const C_SI = 2.99792458e8;
export const M_SUN_KG = 1.98847e30;
export const ARM_LENGTH_M = 4000.0;        // 4.0 km LIGO Fabry-Perot arms
export const MPC_M = 3.08567758e22;
export const PROTON_DIAMETER_M = 1.68e-15; // m

export const TRIALS = [
  {
    id: 'gw150914',
    name: 'GW150914 (First Detection)',
    m1: 36,
    m2: 29,
    distanceMpc: 410,
    note: 'Sept 14, 2015: 36 + 29 M☉ black holes merge 1.3 billion light-years away, stretching LIGO’s 4 km arms by 4×10⁻¹⁸ m!'
  },
  {
    id: 'gw151226',
    name: 'GW151226 (Boxing Day)',
    m1: 14.2,
    m2: 7.5,
    distanceMpc: 440,
    note: 'Lighter binary black holes orbit closer before merger, sweeping to a higher-pitched ~450 Hz chirp.'
  },
  {
    id: 'gw190521',
    name: 'GW190521 (Heavy Merger)',
    m1: 85,
    m2: 66,
    distanceMpc: 1800,
    note: 'Massive 85 + 66 M☉ collision forms an intermediate-mass black hole with a brief, deep ~75 Hz gravitational thump.'
  },
  {
    id: 'gw170817',
    name: 'GW170817 (Neutron Stars)',
    m1: 1.46,
    m2: 1.27,
    distanceMpc: 40,
    note: 'Nearby binary neutron star inspiral at 40 Mpc: crisp, high-frequency chirp followed 1.7 s later by a gamma-ray burst!'
  }
];

/**
 * Chirp mass M_c = (m1 * m2)^(3/5) / (m1 + m2)^(1/5) in solar masses.
 */
export function chirpMassSolar(m1, m2) {
  const a = Math.max(0.5, Number(m1));
  const b = Math.max(0.5, Number(m2));
  return Math.pow(a * b, 0.6) / Math.pow(a + b, 0.2);
}

/**
 * Approximate merger/ringdown peak gravitational-wave frequency in Hz:
 * scales inversely with total mass M = m1 + m2 (calibrated to GW150914: 65 M☉ -> ~250 Hz).
 */
export function mergerFrequencyHz(m1, m2) {
  const M = Math.max(1.0, Number(m1) + Number(m2));
  return Math.min(1400, 16250.0 / M);
}

/**
 * Quasi-normal ringdown damping time tau_rd in seconds (scales linearly with total mass M).
 */
export function ringdownTauSec(m1, m2) {
  const M = Math.max(1.0, Number(m1) + Number(m2));
  return 0.0042 * (M / 65.0);
}

/**
 * Peak dimensionless strain h_peak at merger (calibrated to GW150914: 36+29 M☉ @ 410 Mpc -> 1.05e-21).
 * Scales as h_peak ~ (M_c / D_L) * (M_c * f_merge)^(2/3) ~ M_c^(5/3) * M^(-2/3) / D_L.
 */
export function peakStrain(m1, m2, distanceMpc) {
  const mc = chirpMassSolar(m1, m2);
  const M = Math.max(1.0, Number(m1) + Number(m2));
  const d = Math.max(1.0, Number(distanceMpc));
  const mcRef = chirpMassSolar(36, 29);
  const MRef = 65.0;
  const dRef = 410.0;
  const scale =
    Math.pow(mc / mcRef, 5 / 3) *
    Math.pow(MRef / M, 2 / 3) *
    (dRef / d);
  return 1.05e-21 * scale;
}

/**
 * Generate full inspiral-merger-ringdown waveform h(t) and instantaneous frequency f(t)
 * over t in [-0.22, +0.04] seconds around merger t = 0.
 */
export function simulateChirp(m1 = 36, m2 = 29, distanceMpc = 410, steps = 900) {
  const mc = chirpMassSolar(m1, m2);
  const fMerge = mergerFrequencyHz(m1, m2);
  const tauRd = ringdownTauSec(m1, m2);
  const hPeak = peakStrain(m1, m2, distanceMpc);
  const mcKg = mc * M_SUN_KG;
  const tChar = (G_SI * mcKg) / (C_SI * C_SI * C_SI); // G M_c / c^3 in seconds

  // Post-Newtonian chirp rate coefficient k_PN = (256/5) * pi^(8/3) * tChar^(5/3)
  const kPN = (256.0 / 5.0) * Math.pow(Math.PI, 8 / 3) * Math.pow(tChar, 5 / 3);
  const fMerge83 = Math.pow(fMerge, 8 / 3);

  const tStart = -0.22;
  const tEnd = 0.04;
  const dt = (tEnd - tStart) / steps;

  const trace = [];
  let phase = 0;
  let maxAbsH = 0;

  for (let i = 0; i <= steps; i++) {
    const t = tStart + i * dt;
    let fInst;
    let env;

    if (t <= 0) {
      const tau = -t;
      // Exact Newtonian quadrupole chirp f(t) = fMerge * (1 + kPN * fMerge^(8/3) * tau)^(-3/8)
      fInst = fMerge * Math.pow(1.0 + kPN * fMerge83 * tau, -3 / 8);
      // Strain amplitude grows as f(t)^(2/3)
      env = Math.pow(fInst / fMerge, 2 / 3);
    } else {
      fInst = fMerge;
      env = Math.exp(-t / tauRd);
    }

    if (i > 0) {
      phase += 2.0 * Math.PI * fInst * dt;
    }

    const h = hPeak * env * Math.cos(phase);
    if (Math.abs(h) > maxAbsH) maxAbsH = Math.abs(h);
    trace.push({ t, f: fInst, h, env });
  }

  // Final remnant mass (~95.4% of M for equal-ish BBH, ~98% for BNS)
  const M = Number(m1) + Number(m2);
  const radiatedFrac = M > 10 ? 0.046 : 0.018;
  const radiatedSolar = M * radiatedFrac;
  const deltaL = maxAbsH * ARM_LENGTH_M;

  return {
    trace,
    chirpMass: mc,
    totalMass: M,
    radiatedSolar,
    fMerge,
    tauRd,
    peakStrain: maxAbsH,
    deltaL,
    protonRatio: deltaL / PROTON_DIAMETER_M
  };
}
