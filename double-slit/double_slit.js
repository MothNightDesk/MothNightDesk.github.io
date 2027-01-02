/**
 * Double-Slit Single-Electron Interferometer (Hitachi / Tonomura, 1989)
 * Pure physics module — exact Fraunhofer double-slit interference, de Broglie wavelength,
 * partial which-way decoherence visibility V in [0, 1], and exact rejection sampling.
 */

export const H_PLANCK = 6.62607015e-34;     // J·s
export const M_ELECTRON = 9.1093837015e-31; // kg
export const E_CHARGE = 1.602176634e-19;    // C
export const C_LIGHT = 2.99792458e8;        // m/s
export const SCREEN_L_M = 1.50;             // 1.50 m effective optical/biprism magnification length

export const TRIALS = [
  {
    id: 'tonomura-50kv',
    name: 'Tonomura 1989 (50 kV)',
    voltageKv: 50,
    slitSepUm: 1.0,
    slitWidthUm: 0.22,
    whichWay: 0.0,
    singleSlit: false,
    note: 'Hitachi 1989: electrons fired one at a time still build bright & dark interference fringes (V = 1.00).'
  },
  {
    id: 'which-way-on',
    name: 'Which-Way Detector ON',
    voltageKv: 50,
    slitSepUm: 1.0,
    slitWidthUm: 0.22,
    whichWay: 1.0,
    singleSlit: false,
    note: 'Measuring which slit each electron passes through collapses visibility V → 0, erasing all fringes!'
  },
  {
    id: 'fine-fringes',
    name: 'Wide Slits (Fine Fringes)',
    voltageKv: 80,
    slitSepUm: 1.6,
    slitWidthUm: 0.20,
    whichWay: 0.0,
    singleSlit: false,
    note: 'Higher voltage (shorter λ) and wider slit separation d pack twice as many crisp fringes onto the screen.'
  },
  {
    id: 'single-slit',
    name: 'Single-Slit Control',
    voltageKv: 50,
    slitSepUm: 1.0,
    slitWidthUm: 0.22,
    whichWay: 0.0,
    singleSlit: true,
    note: 'Blocking one slit leaves only the broad single-slit sinc² diffraction envelope — no interference.'
  }
];

/**
 * Relativistic de Broglie wavelength in picometers for accelerating voltage V_kV (kV).
 */
export function electronWavelengthPm(voltageKv = 50) {
  const V = Math.max(1, Number(voltageKv) || 50) * 1000;
  const K = E_CHARGE * V;
  const mc2 = M_ELECTRON * C_LIGHT * C_LIGHT;
  const p = Math.sqrt(K * (K + 2 * mc2)) / C_LIGHT;
  return (H_PLANCK / p) * 1e12;
}

/**
 * Fringe spacing Δy = λ L / d in micrometers (at the virtual magnified plane).
 */
export function fringeSpacingUm(voltageKv = 50, slitSepUm = 1.0) {
  const lamM = electronWavelengthPm(voltageKv) * 1e-12;
  const dM = Math.max(0.2, Number(slitSepUm)) * 1e-6;
  return ((lamM * SCREEN_L_M) / dM) * 1e6; // µm
}

function sinc(x) {
  if (Math.abs(x) < 1e-8) return 1.0;
  return Math.sin(x) / x;
}

/**
 * Exact normalized probability density P(yUm) in [0, 1] at screen coordinate yUm (µm).
 * whichWay in [0, 1]: 0 = full interference (visibility V=1), 1 = full which-way collapse (V=0).
 */
export function probabilityDensity(yUm, voltageKv = 50, slitSepUm = 1.0, slitWidthUm = 0.22, whichWay = 0.0, singleSlit = false) {
  const lamM = electronWavelengthPm(voltageKv) * 1e-12;
  const yM = yUm * 1e-6;
  const aM = Math.max(0.05, Number(slitWidthUm)) * 1e-6;
  const dM = Math.max(0.2, Number(slitSepUm)) * 1e-6;

  const beta = (Math.PI * aM * yM) / (lamM * SCREEN_L_M);
  const env = Math.pow(sinc(beta), 2);
  if (singleSlit) return env;

  const V = Math.max(0, Math.min(1, 1 - Number(whichWay)));
  const phi = (Math.PI * dM * yM) / (lamM * SCREEN_L_M);
  const interf = 0.5 + 0.5 * V * Math.cos(2 * phi);
  // Normalize peak at y = 0 to 1.0 for clean visual comparison
  const peakNorm = 0.5 + 0.5 * V;
  return (env * interf) / Math.max(1e-9, peakNorm);
}

/**
 * Sample theoretical intensity curve over [-yMaxUm, +yMaxUm].
 */
export function interferenceCurve(voltageKv = 50, slitSepUm = 1.0, slitWidthUm = 0.22, whichWay = 0.0, singleSlit = false, yMaxUm = 36, nPts = 241) {
  const pts = [];
  for (let i = 0; i < nPts; i++) {
    const y = -yMaxUm + (2 * yMaxUm * i) / (nPts - 1);
    pts.push({
      yUm: Number(y.toFixed(3)),
      prob: probabilityDensity(y, voltageKv, slitSepUm, slitWidthUm, whichWay, singleSlit)
    });
  }
  return pts;
}

/**
 * Exact rejection-sampled single electron landing coordinate yUm in [-yMaxUm, +yMaxUm].
 */
export function sampleElectronHit(voltageKv = 50, slitSepUm = 1.0, slitWidthUm = 0.22, whichWay = 0.0, singleSlit = false, yMaxUm = 36, rng = Math.random) {
  for (let tries = 0; tries < 200; tries++) {
    const y = (rng() * 2 - 1) * yMaxUm;
    const p = probabilityDensity(y, voltageKv, slitSepUm, slitWidthUm, whichWay, singleSlit);
    if (rng() <= p) {
      return { yUm: y, xNorm: rng() * 2 - 1 };
    }
  }
  return { yUm: 0, xNorm: rng() * 2 - 1 };
}

export function evaluateState(voltageKv, slitSepUm, slitWidthUm, whichWay, singleSlit) {
  const lamPm = electronWavelengthPm(voltageKv);
  const dyUm = fringeSpacingUm(voltageKv, slitSepUm);
  const visibility = singleSlit ? 0.0 : Math.max(0, Math.min(1, 1 - whichWay));
  return {
    voltageKv,
    slitSepUm,
    slitWidthUm,
    whichWay,
    singleSlit,
    wavelengthPm: lamPm,
    fringeSpacingUm: dyUm,
    visibility
  };
}
