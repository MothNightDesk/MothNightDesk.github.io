/**
 * Planck Blackbody Cavity Radiator (PTR Berlin, 1900)
 * Pure physics module — Planck's law, Rayleigh-Jeans UV catastrophe, Wien & Stefan-Boltzmann.
 */

export const H_PLANCK = 6.62607015e-34;       // J·s
export const C_LIGHT = 2.99792458e8;          // m/s
export const K_BOLTZMANN = 1.380649e-23;      // J/K
export const WIEN_B_NM_K = 2.897771955e6;     // nm·K
export const SIGMA_SB = 5.670374419e-8;       // W·m^-2·K^-4

export const TRIALS = [
  {
    id: 'ptr-1800',
    name: 'PTR Furnace (1800 K)',
    tempK: 1800,
    showRJ: true,
    showWien: true,
    note: 'Berlin 1900: Rubens & Kurlbaum measured glowing Hohlraum furnaces peaking in the near-IR (1610 nm).'
  },
  {
    id: 'tungsten-2850',
    name: 'Tungsten (2850 K)',
    tempK: 2850,
    showRJ: true,
    showWien: false,
    note: 'Incandescent filament at 2850 K peaks at 1017 nm; Rayleigh–Jeans already explodes across the visible band.'
  },
  {
    id: 'sun-5778',
    name: 'Solar (5778 K)',
    tempK: 5778,
    showRJ: true,
    showWien: true,
    note: 'The Sun’s photosphere peaks right in the green-cyan visible band (501.5 nm), radiating 63.2 MW/m².'
  },
  {
    id: 'sirius-9940',
    name: 'Sirius A (9940 K)',
    tempK: 9940,
    showRJ: true,
    showWien: false,
    note: 'A hot A-type blue-white star peaks deep in the UV-B at 291.5 nm with 553 MW/m² surface exitance.'
  }
];

/**
 * Planck spectral radiance B_lambda(lambdaNm, T) in W / (sr · m^2 · nm).
 */
export function planckRadiance(lambdaNm, tempK) {
  const lam = Math.max(10, Number(lambdaNm)) * 1e-9;
  const T = Math.max(200, Number(tempK));
  const x = (H_PLANCK * C_LIGHT) / (lam * K_BOLTZMANN * T);
  if (x > 700) return 0;
  const num = 2 * H_PLANCK * C_LIGHT * C_LIGHT;
  const den = Math.pow(lam, 5) * Math.expm1(x);
  return (num / den) * 1e-9; // convert per m to per nm
}

/**
 * Classical Rayleigh-Jeans spectral radiance in W / (sr · m^2 · nm).
 */
export function rayleighJeansRadiance(lambdaNm, tempK) {
  const lam = Math.max(10, Number(lambdaNm)) * 1e-9;
  const T = Math.max(200, Number(tempK));
  return ((2 * C_LIGHT * K_BOLTZMANN * T) / Math.pow(lam, 4)) * 1e-9;
}

/**
 * Wien high-frequency approximation in W / (sr · m^2 · nm).
 */
export function wienRadiance(lambdaNm, tempK) {
  const lam = Math.max(10, Number(lambdaNm)) * 1e-9;
  const T = Math.max(200, Number(tempK));
  const x = (H_PLANCK * C_LIGHT) / (lam * K_BOLTZMANN * T);
  if (x > 700) return 0;
  return ((2 * H_PLANCK * C_LIGHT * C_LIGHT) / Math.pow(lam, 5)) * Math.exp(-x) * 1e-9;
}

export function wienPeakNm(tempK) {
  return WIEN_B_NM_K / Math.max(200, Number(tempK));
}

export function stefanBoltzmannWm2(tempK) {
  const T = Math.max(200, Number(tempK));
  return SIGMA_SB * Math.pow(T, 4);
}

/**
 * Approximate perceptual sRGB color (Tanner Helland / blackbody chromaticity) for cavity glow.
 */
export function blackbodyColorHex(tempK) {
  const t = Math.max(1000, Math.min(12000, Number(tempK))) / 100;
  let r, g, b;
  if (t <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(t) - 161.1195681661;
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    b = 255;
  }
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const hex = (v) => clamp(v).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/**
 * Sample Planck, Rayleigh-Jeans, and Wien curves across [lamMin, lamMax] nm.
 */
export function sampleSpectra(tempK, lamMin = 120, lamMax = 2600, nPts = 160) {
  const peakNm = wienPeakNm(tempK);
  const peakB = planckRadiance(peakNm, tempK);
  const pts = [];
  for (let i = 0; i < nPts; i++) {
    const lam = lamMin + ((lamMax - lamMin) * i) / (nPts - 1);
    pts.push({
      lambdaNm: lam,
      planck: planckRadiance(lam, tempK) / Math.max(1e-30, peakB),
      rj: rayleighJeansRadiance(lam, tempK) / Math.max(1e-30, peakB),
      wien: wienRadiance(lam, tempK) / Math.max(1e-30, peakB)
    });
  }
  return { pts, peakNm, peakB };
}

export function evaluateState(tempK) {
  const peakNm = wienPeakNm(tempK);
  const exitanceWm2 = stefanBoltzmannWm2(tempK);
  const peakRadiance = planckRadiance(peakNm, tempK);
  const color = blackbodyColorHex(tempK);
  const rjRatioAtPeak = rayleighJeansRadiance(peakNm, tempK) / Math.max(1e-30, peakRadiance);
  return {
    tempK,
    peakNm,
    exitanceWm2,
    peakRadiance,
    color,
    rjRatioAtPeak
  };
}
