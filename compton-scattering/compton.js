/**
 * Compton X-Ray Scattering Spectrometer (St. Louis, 1923)
 * Pure physics module — relativistic photon-electron collision & Klein-Nishina cross-section.
 */

export const H_PLANCK = 6.62607015e-34;    // J·s
export const C_LIGHT = 2.99792458e8;       // m/s
export const M_ELECTRON = 9.1093837015e-31;// kg
export const E_CHARGE = 1.602176634e-19;   // C
export const M_E_C2_KEV = (M_ELECTRON * C_LIGHT * C_LIGHT) / (E_CHARGE * 1000); // 510.99895 keV
export const LAMBDA_C_PM = (H_PLANCK / (M_ELECTRON * C_LIGHT)) * 1e12;          // 2.4263102 pm
export const HC_KEV_PM = (H_PLANCK * C_LIGHT / (E_CHARGE * 1000)) * 1e12;       // 1239.84198 keV·pm

export const SOURCES = {
  Mo: { id: 'Mo', name: 'Mo Kα (17.48 keV)', lambdaPm: 70.93 },
  Ag: { id: 'Ag', name: 'Ag Kα (22.16 keV)', lambdaPm: 55.94 },
  W:  { id: 'W',  name: 'W Kα (59.32 keV)',  lambdaPm: 20.90 }
};

export const TRIALS = [
  {
    id: 'mo-90',
    name: 'Mo Kα · 90° (1 λ_C)',
    source: 'Mo',
    angleDeg: 90,
    note: 'Compton 1923: at 90°, Mo Kα shifts by exactly 1 Compton wavelength (Δλ = 2.426 pm).'
  },
  {
    id: 'mo-135',
    name: 'Mo Kα · 135° (1.71 λ_C)',
    source: 'Mo',
    angleDeg: 135,
    note: 'Compton’s 135° spectrum cleanly separates the unshifted Thomson line from the shifted peak.'
  },
  {
    id: 'mo-45',
    name: 'Mo Kα · 45° (0.29 λ_C)',
    source: 'Mo',
    angleDeg: 45,
    note: 'Forward 45° scattering produces a small 0.711 pm shift; both peaks partially overlap.'
  },
  {
    id: 'w-180',
    name: 'W Kα · 180° Backscatter',
    source: 'W',
    angleDeg: 180,
    note: 'Hard 59.3 keV Tungsten X-rays at 180° transfer 11.2 keV to the recoiling electron (2 λ_C).'
  }
];

export function photonEnergyKev(lambdaPm) {
  return HC_KEV_PM / Math.max(1e-3, lambdaPm);
}

/**
 * Exact Compton wavelength shift in picometers: Δλ = λ_C (1 - cos θ).
 */
export function comptonShiftPm(angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return LAMBDA_C_PM * (1 - Math.cos(rad));
}

/**
 * Scattered photon wavelength (pm), energy (keV), recoil electron energy (keV),
 * recoil electron angle phi (deg), and normalized Klein-Nishina intensity.
 */
export function evaluateCollision(sourceId = 'Mo', angleDeg = 90) {
  const src = SOURCES[sourceId] || SOURCES.Mo;
  const theta = Math.max(0, Math.min(180, Number(angleDeg)));
  const rad = (theta * Math.PI) / 180;
  const dLam = comptonShiftPm(theta);
  const lamPrime = src.lambdaPm + dLam;
  const e0 = photonEnergyKev(src.lambdaPm);
  const ePrime = photonEnergyKev(lamPrime);
  const recoilKev = Math.max(0, e0 - ePrime);

  // Recoil electron angle: cot(phi) = (1 + E0 / (m_e c^2)) * tan(theta/2)
  let phiDeg = 90.0;
  if (theta > 1e-4) {
    if (theta >= 179.999) {
      phiDeg = 0.0;
    } else {
      const cotPhi = (1 + e0 / M_E_C2_KEV) * Math.tan(rad / 2);
      phiDeg = (Math.atan(1 / cotPhi) * 180) / Math.PI;
    }
  }

  // Klein-Nishina relative differential cross-section (normalized to 1 at theta = 0)
  const ratio = ePrime / e0;
  const sinT = Math.sin(rad);
  const knRel = 0.5 * ratio * ratio * (ratio + 1 / ratio - sinT * sinT);

  return {
    source: src,
    angleDeg: theta,
    lambda0Pm: src.lambdaPm,
    deltaLambdaPm: dLam,
    lambdaPrimePm: lamPrime,
    e0Kev: e0,
    ePrimeKev: ePrime,
    recoilKev,
    recoilAngleDeg: phiDeg,
    kleinNishinaRel: knRel
  };
}

/**
 * Dual-peak Bragg spectrometer trace over [lambda0 - 2.0, lambda0 + 6.5] pm:
 *   unshifted bound-electron Rayleigh peak at lambda0 + shifted Compton peak at lambda0 + dLam.
 */
export function spectrometerCurve(sourceId = 'Mo', angleDeg = 90, nPts = 140) {
  const ev = evaluateCollision(sourceId, angleDeg);
  const lamMin = ev.lambda0Pm - 1.8;
  const lamMax = ev.lambda0Pm + 6.2;
  const sigma0 = 0.34; // instrumental Bragg resolution (pm)
  const sigmaC = 0.44; // Doppler broadening from bound electron momentum
  // Unshifted Rayleigh amplitude weakens slightly at high angles; Compton scales with Klein-Nishina
  const aUnshifted = 0.42 + 0.25 * Math.pow(Math.cos((angleDeg * Math.PI) / 180), 2);
  const aCompton = 0.95 * (0.45 + 0.55 * ev.kleinNishinaRel);

  const pts = [];
  let maxI = 1e-6;
  for (let i = 0; i < nPts; i++) {
    const lam = lamMin + ((lamMax - lamMin) * i) / (nPts - 1);
    const g0 = aUnshifted * Math.exp(-0.5 * Math.pow((lam - ev.lambda0Pm) / sigma0, 2));
    const gC = aCompton * Math.exp(-0.5 * Math.pow((lam - ev.lambdaPrimePm) / sigmaC, 2));
    const val = 0.04 + g0 + gC;
    if (val > maxI) maxI = val;
    pts.push({ lambdaPm: Number(lam.toFixed(3)), intensity: val });
  }
  for (const p of pts) p.intensity /= maxI;
  return { pts, lamMin, lamMax, ev };
}
