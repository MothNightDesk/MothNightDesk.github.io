/**
 * Davisson–Germer Electron Diffraction Chamber (Bell Labs, 1927)
 * Pure physics module — de Broglie matter-wave diffraction from Ni(111).
 */

export const H_PLANCK = 6.62607015e-34;   // J·s
export const M_ELECTRON = 9.1093837015e-31; // kg
export const E_CHARGE = 1.602176634e-19;   // C
export const NI_111_D_NM = 0.215;          // nm, Ni(111) surface row spacing

export const TRIALS = [
  {
    id: '54v-peak',
    name: '54 V Peak (50°)',
    voltageV: 54.0,
    angleDeg: 50.9,
    crystalMode: 'single',
    dSpacingNm: 0.215,
    note: 'Bell Labs April 1927: sharp 50° spur at 54 V proves λ = h/p = 0.167 nm.'
  },
  {
    id: '40v-diffuse',
    name: '40 V Broad',
    voltageV: 40.0,
    angleDeg: 64.4,
    crystalMode: 'single',
    dSpacingNm: 0.215,
    note: 'Longer λ = 0.194 nm pushes the 1st-order lobe outward to ~64.4° with weaker 3D match.'
  },
  {
    id: '65v-shifted',
    name: '65 V Shifted',
    voltageV: 65.0,
    angleDeg: 45.0,
    crystalMode: 'single',
    dSpacingNm: 0.215,
    note: 'Higher accelerating voltage shortens λ = 0.152 nm, pulling the Bragg lobe inward to ~45°.'
  },
  {
    id: 'poly-powder',
    name: 'Polycrystalline',
    voltageV: 54.0,
    angleDeg: 50.9,
    crystalMode: 'poly',
    dSpacingNm: 0.215,
    note: 'Before the accidental vacuum anneal, randomly oriented grains smear out the 50° peak.'
  }
];

/**
 * Exact non-relativistic de Broglie wavelength in nanometers:
 *   λ = h / sqrt(2 m_e e V)
 */
export function deBroglieWavelengthNm(voltageV) {
  const V = Math.max(1.0, Number(voltageV) || 54.0);
  const p = Math.sqrt(2 * M_ELECTRON * E_CHARGE * V);
  return (H_PLANCK / p) * 1e9;
}

/**
 * Electron speed in m/s (non-relativistic, accurate to <0.02% below 100 V).
 */
export function electronSpeedMs(voltageV) {
  const V = Math.max(1.0, Number(voltageV) || 54.0);
  return Math.sqrt((2 * E_CHARGE * V) / M_ELECTRON);
}

/**
 * 1st-order surface grating Bragg angle in degrees: d sin(theta) = lambda.
 * Returns null if lambda > d (no 1st-order diffracted beam).
 */
export function braggAngleDeg(voltageV, dSpacingNm = NI_111_D_NM) {
  const lam = deBroglieWavelengthNm(voltageV);
  const s = lam / Math.max(0.05, dSpacingNm);
  if (s >= 1.0) return null;
  return (Math.asin(s) * 180) / Math.PI;
}

/**
 * Coherent surface grating structure factor for N = 10 Ni(111) atomic rows.
 */
export function gratingFactor(angleDeg, voltageV, dSpacingNm = NI_111_D_NM, nRows = 10) {
  const rad = (angleDeg * Math.PI) / 180;
  const lam = deBroglieWavelengthNm(voltageV);
  const pathDiff = dSpacingNm * Math.sin(rad);
  const u = Math.PI * (pathDiff / lam);
  const sinU = Math.sin(u);
  if (Math.abs(sinU) < 1e-9) return 1.0;
  const val = Math.sin(nRows * u) / (nRows * sinU);
  // Suppress n=0 specular back-scatter lobe (angle < 16 deg) since gun blocks it
  const zeroOrderMask = 1 - Math.exp(-Math.pow(angleDeg / 16.0, 4));
  return val * val * zeroOrderMask;
}

/**
 * 3D Bragg-plane + inner-potential resonance envelope peaking at 54 V.
 */
export function voltageResonance(voltageV) {
  const V = Math.max(1.0, Number(voltageV) || 54.0);
  return 0.22 + 0.78 * Math.exp(-Math.pow(V - 54.0, 2) / (2 * 11.5 * 11.5));
}

/**
 * Faraday cup collector current in nanoamperes (nA) at detector angle theta (deg).
 */
export function detectorCurrentNa(angleDeg, voltageV, crystalMode = 'single', dSpacingNm = NI_111_D_NM) {
  const theta = Math.max(10, Math.min(90, Number(angleDeg)));
  const rad = (theta * Math.PI) / 180;
  const bg = 0.16 + 0.11 * Math.pow(Math.cos(rad - 0.25), 2);
  let rel = bg;
  if (crystalMode === 'single') {
    const g = gratingFactor(theta, voltageV, dSpacingNm, 10);
    const res = voltageResonance(voltageV);
    rel = bg + 0.96 * res * g;
  } else {
    // Polycrystalline diffuse smear
    const smear = 0.15 * Math.exp(-Math.pow(theta - 44.0, 2) / (2 * 26.0 * 26.0));
    rel = bg + smear;
  }
  return rel * 12.5; // scale to realistic ~2–15 nA Faraday cup current
}

/**
 * Sweep detector angle across [minDeg, maxDeg] and return curve + peak info.
 */
export function scanPolarCurve(voltageV, crystalMode = 'single', dSpacingNm = NI_111_D_NM, minDeg = 12, maxDeg = 88, stepDeg = 0.5) {
  const points = [];
  let peakAngle = minDeg;
  let peakCurrent = -1;
  let sumBg = 0;
  let bgCount = 0;

  for (let a = minDeg; a <= maxDeg + 1e-6; a += stepDeg) {
    const I = detectorCurrentNa(a, voltageV, crystalMode, dSpacingNm);
    points.push({ angleDeg: Number(a.toFixed(2)), currentNa: I });
    if (I > peakCurrent) {
      peakCurrent = I;
      peakAngle = a;
    }
    if (a >= 20 && a <= 30) {
      sumBg += I;
      bgCount += 1;
    }
  }
  const baselineNa = bgCount > 0 ? sumBg / bgCount : 2.5;
  return {
    points,
    peakAngleDeg: Number(peakAngle.toFixed(2)),
    peakCurrentNa: peakCurrent,
    baselineNa,
    contrastRatio: peakCurrent / Math.max(1e-6, baselineNa)
  };
}

/**
 * Full live readout bundle for UI display.
 */
export function evaluateState(voltageV, angleDeg, crystalMode = 'single', dSpacingNm = NI_111_D_NM) {
  const lam = deBroglieWavelengthNm(voltageV);
  const speed = electronSpeedMs(voltageV);
  const bragg = braggAngleDeg(voltageV, dSpacingNm);
  const currentNa = detectorCurrentNa(angleDeg, voltageV, crystalMode, dSpacingNm);
  const pathDiffNm = dSpacingNm * Math.sin((angleDeg * Math.PI) / 180);
  const orderN = pathDiffNm / lam;
  return {
    voltageV,
    angleDeg,
    crystalMode,
    dSpacingNm,
    wavelengthNm: lam,
    speedMs: speed,
    braggAngleDeg: bragg,
    currentNa,
    pathDiffNm,
    orderN
  };
}
