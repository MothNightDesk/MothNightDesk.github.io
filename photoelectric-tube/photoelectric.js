/**
 * Millikan–Einstein Photoelectric Phototube (Ryerson, 1916)
 * Pure physics module — exact Einstein photoelectric equation K_max = h*nu - phi.
 */

export const H_PLANCK = 6.62607015e-34;   // J·s
export const C_LIGHT = 2.99792458e8;      // m/s
export const E_CHARGE = 1.602176634e-19;  // C
export const HC_EV_NM = (H_PLANCK * C_LIGHT / E_CHARGE) * 1e9; // 1239.841984 eV·nm
export const H_OVER_E = H_PLANCK / E_CHARGE; // 4.135667696e-15 V·s

export const METALS = {
  Na: { id: 'Na', name: 'Sodium (Na)', phiEv: 2.28, color: '#d6dde8' },
  Cs: { id: 'Cs', name: 'Cesium (Cs)', phiEv: 2.14, color: '#e6d39a' },
  K:  { id: 'K',  name: 'Potassium (K)', phiEv: 2.30, color: '#cfd8e3' },
  Zn: { id: 'Zn', name: 'Zinc (Zn)', phiEv: 4.30, color: '#a8b5c4' }
};

export const HG_LINES = [
  { nm: 546.1, label: '546 nm Green' },
  { nm: 435.8, label: '436 nm Blue' },
  { nm: 404.7, label: '405 nm Violet' },
  { nm: 365.0, label: '365 nm UV-A' },
  { nm: 312.6, label: '313 nm UV-B' },
  { nm: 253.7, label: '254 nm UV-C' }
];

export const TRIALS = [
  {
    id: 'na-365',
    name: 'Na · 365 nm UV-A',
    metal: 'Na',
    wavelengthNm: 365.0,
    intensity: 0.75,
    voltageV: -0.40,
    note: 'Millikan 1916: 365 nm Hg line ejects 1.12 eV photoelectrons from clean Sodium.'
  },
  {
    id: 'na-546',
    name: 'Na · 546 nm Cutoff',
    metal: 'Na',
    wavelengthNm: 546.1,
    intensity: 1.00,
    voltageV: 1.00,
    note: 'Just below Sodium cutoff (543.8 nm): even 100% intensity yields zero photoelectrons!'
  },
  {
    id: 'cs-436',
    name: 'Cs · 436 nm Blue',
    metal: 'Cs',
    wavelengthNm: 435.8,
    intensity: 0.80,
    voltageV: -0.71,
    note: 'Cesium (φ = 2.14 eV) responds strongly to blue light; stopping potential = 0.705 V.'
  },
  {
    id: 'zn-254',
    name: 'Zn · 254 nm UV-C',
    metal: 'Zn',
    wavelengthNm: 253.7,
    intensity: 0.85,
    voltageV: 0.20,
    note: 'Zinc (φ = 4.30 eV) ignores visible light; only deep UV-C (253.7 nm) liberates electrons.'
  }
];

export function photonEnergyEv(wavelengthNm) {
  const lam = Math.max(100, Number(wavelengthNm) || 365);
  return HC_EV_NM / lam;
}

export function frequencyThz(wavelengthNm) {
  const lamM = Math.max(100, Number(wavelengthNm) || 365) * 1e-9;
  return (C_LIGHT / lamM) * 1e-12;
}

export function cutoffWavelengthNm(metalId = 'Na') {
  const m = METALS[metalId] || METALS.Na;
  return HC_EV_NM / m.phiEv;
}

/**
 * Maximum photoelectron kinetic energy (eV) and stopping potential V_s (V >= 0).
 */
export function maxKineticEnergyEv(wavelengthNm, metalId = 'Na') {
  const m = METALS[metalId] || METALS.Na;
  const ePhot = photonEnergyEv(wavelengthNm);
  return Math.max(0, ePhot - m.phiEv);
}

export function stoppingPotentialV(wavelengthNm, metalId = 'Na') {
  return maxKineticEnergyEv(wavelengthNm, metalId);
}

/**
 * Photocurrent I(V) in microamperes (µA) for collector bias V in [-4, +4] V.
 * Zero if K_max == 0 or V <= -V_s. Scales linearly with light intensity.
 */
export function photocurrentUa(voltageV, wavelengthNm, intensity = 0.75, metalId = 'Na') {
  const kMax = maxKineticEnergyEv(wavelengthNm, metalId);
  if (kMax <= 1e-9 || intensity <= 0) return 0.0;
  const Vs = kMax; // numerically equal in V
  if (voltageV <= -Vs) return 0.0;
  // Quantum efficiency gently rises above threshold; linear in intensity
  const iSat = 18.0 * Math.max(0, Math.min(1, intensity)) * (0.45 + 0.55 * Math.min(1, kMax / 2.2));
  const u = (voltageV + Vs) / Math.max(0.18, Vs + 0.35);
  // Smooth knee saturating above V >= 0.4 V
  const frac = 1.0 - Math.exp(-3.4 * Math.max(0, u));
  return iSat * frac;
}

/**
 * Linear regression of Millikan V_s(nu) over all active Hg spectral lines for a metal,
 * recovering Planck's constant h (J·s) and work function phi (eV).
 */
export function fitPlanckFromHgLines(metalId = 'Na') {
  const pts = [];
  for (const line of HG_LINES) {
    const Vs = stoppingPotentialV(line.nm, metalId);
    if (Vs > 0.02) {
      pts.push({
        nm: line.nm,
        nuHz: (C_LIGHT / (line.nm * 1e-9)),
        nuThz: frequencyThz(line.nm),
        Vs
      });
    }
  }
  if (pts.length < 2) {
    return { pts, slopeVs: null, hMeasured: null, phiMeasuredEv: null };
  }
  const n = pts.length;
  const meanX = pts.reduce((s, p) => s + p.nuHz, 0) / n;
  const meanY = pts.reduce((s, p) => s + p.Vs, 0) / n;
  let num = 0, den = 0;
  for (const p of pts) {
    num += (p.nuHz - meanX) * (p.Vs - meanY);
    den += (p.nuHz - meanX) * (p.nuHz - meanX);
  }
  const slope = num / den; // h / e in V·s
  const intercept = meanY - slope * meanX; // -phi / e in V
  return {
    pts,
    slopeVs: slope,
    hMeasured: slope * E_CHARGE,
    phiMeasuredEv: -intercept
  };
}

/**
 * Wavelength to approximate visible/UV RGB hex string for canvas beam coloring.
 */
export function wavelengthToColor(nm) {
  if (nm < 380) return '#9f7bff';      // UV violet-lavender
  if (nm < 440) return '#7c6bff';      // Violet
  if (nm < 490) return '#4bb8ff';      // Blue
  if (nm < 515) return '#3de8b0';      // Cyan-green
  if (nm < 565) return '#5ef27c';      // Green
  if (nm < 595) return '#f2d95c';      // Yellow
  if (nm < 625) return '#ff9447';      // Orange
  return '#ff5947';                    // Red
}

export function evaluateState(voltageV, wavelengthNm, intensity, metalId = 'Na') {
  const m = METALS[metalId] || METALS.Na;
  const ePhot = photonEnergyEv(wavelengthNm);
  const nuThz = frequencyThz(wavelengthNm);
  const cutoffNm = cutoffWavelengthNm(metalId);
  const kMax = maxKineticEnergyEv(wavelengthNm, metalId);
  const Vs = stoppingPotentialV(wavelengthNm, metalId);
  const currentUa = photocurrentUa(voltageV, wavelengthNm, intensity, metalId);
  const emitting = kMax > 1e-9 && intensity > 0;
  const collected = emitting && voltageV > -Vs;
  return {
    metal: m,
    voltageV,
    wavelengthNm,
    intensity,
    photonEnergyEv: ePhot,
    frequencyThz: nuThz,
    cutoffWavelengthNm: cutoffNm,
    kMaxEv: kMax,
    stoppingPotentialV: Vs,
    currentUa,
    emitting,
    collected
  };
}
