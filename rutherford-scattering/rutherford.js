// Rutherford Gold-Foil Alpha-Scattering Chamber (Manchester, 1911)
// Exact Coulomb hyperbolic trajectories & Geiger-Marsden csc^4(theta/2) cross-section

export const KE_E2_MEV_FM = 1.43996455; // e^2 / (4 pi eps0) in MeV·fm
export const Z_ALPHA = 2;

export const FOILS = {
  Au: { id: 'Au', name: 'Gold (Au)', Z: 79, color: '#f2c15a', atomicNum: 79 },
  Ag: { id: 'Ag', name: 'Silver (Ag)', Z: 47, color: '#cbd5e1', atomicNum: 47 },
  Al: { id: 'Al', name: 'Aluminum (Al)', Z: 13, color: '#94b8d8', atomicNum: 13 }
};

export const TRIALS = [
  {
    id: 'gold-45',
    name: 'Gold Foil · 5.5 MeV',
    short: '1 · Gold 45°',
    foil: 'Au',
    energyMeV: 5.5,
    detectorDeg: 45,
    model: 'rutherford',
    note: 'Geiger & Marsden’s 1911 gold foil (Z=79) under 5.5 MeV Ra-226 alphas: strong forward peak with steady wide-angle flashes.'
  },
  {
    id: 'backscatter',
    name: '150° Backscatter',
    short: '2 · 150° Rebound',
    foil: 'Au',
    energyMeV: 5.5,
    detectorDeg: 150,
    model: 'rutherford',
    note: 'Swinging the ZnS microscope to 150° catches rare near-head-on nuclear rebounds — impossible in Thomson’s diffuse atom.'
  },
  {
    id: 'aluminum',
    name: 'Aluminum Foil (Z=13)',
    short: '3 · Aluminum',
    foil: 'Al',
    energyMeV: 5.5,
    detectorDeg: 45,
    model: 'rutherford',
    note: 'Replacing Gold (Z=79) with Aluminum (Z=13) drops wide-angle scattering by (13/79)² ≈ 37×, confirming dσ/dΩ ∝ Z².'
  },
  {
    id: 'plum-pudding',
    name: 'Plum Pudding Model',
    short: '4 · Plum Pudding',
    foil: 'Au',
    energyMeV: 5.5,
    detectorDeg: 120,
    model: 'thomson',
    note: 'Pre-1911 diffuse-charge atom: fast 5.5 MeV alphas punch straight through with < 2° deflection and zero backscattering.'
  }
];

/**
 * Head-on distance of closest approach d_0 = Z_alpha * Z_target * (k_e e^2) / E (in fm).
 */
export function closestApproachFm(Z, energyMeV) {
  return (Z_ALPHA * Z * KE_E2_MEV_FM) / Math.max(0.5, energyMeV);
}

/**
 * Exact Rutherford scattering angle theta (radians, in [0, pi]) for impact parameter b (fm).
 */
export function scatteringAngleRad(bFm, Z, energyMeV, model = 'rutherford') {
  if (model === 'thomson') {
    // Diffuse atom: tiny Gaussian-like deflection < 1.5 deg
    const tiny = 0.018 * Math.exp(-Math.abs(bFm) / 60);
    return tiny;
  }
  const d0 = closestApproachFm(Z, energyMeV);
  const absB = Math.abs(bFm);
  if (absB < 1e-9) return Math.PI;
  return 2 * Math.atan(d0 / (2 * absB));
}

/**
 * Inverse: impact parameter b (fm) that produces scattering angle thetaRad.
 */
export function impactParameterFm(thetaRad, Z, energyMeV) {
  const d0 = closestApproachFm(Z, energyMeV);
  const half = Math.max(1e-5, Math.min(Math.PI * 0.5 - 1e-6, thetaRad * 0.5));
  return (d0 * 0.5) / Math.tan(half);
}

/**
 * Exact Rutherford differential cross-section dσ/dΩ (fm^2 / sr).
 */
export function differentialCrossSection(thetaDeg, Z, energyMeV, model = 'rutherford') {
  if (model === 'thomson') {
    // Virtually zero beyond ~5 deg
    return thetaDeg < 8 ? 5000 * Math.exp(-(thetaDeg * thetaDeg) / 2.2) : 0;
  }
  const d0 = closestApproachFm(Z, energyMeV);
  const s = Math.sin((Math.max(2, thetaDeg) * Math.PI) / 360);
  return (d0 * d0) / (16 * Math.pow(s, 4));
}

/**
 * Generate exact analytical hyperbolic trajectory points (in fm, nucleus at (0, 0))
 * for an incoming alpha moving along +x at y = bFm, bounded inside radius rMaxFm.
 */
export function hyperbolicTrajectory({ bFm, Z, energyMeV, model = 'rutherford', rMaxFm = 180, samples = 80 }) {
  const theta = scatteringAngleRad(bFm, Z, energyMeV, model);
  const sign = bFm >= 0 ? 1 : -1;

  if (model === 'thomson') {
    // Nearly straight line with tiny kink at x = 0
    const pts = [];
    const xStart = -Math.sqrt(Math.max(100, rMaxFm * rMaxFm - bFm * bFm));
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = xStart + u * (-2 * xStart);
      const y = x < 0 ? bFm : bFm + x * Math.tan(sign * theta);
      if (Math.hypot(x, y) <= rMaxFm * 1.05) pts.push({ x, y });
    }
    return { points: pts, thetaRad: theta, thetaDeg: theta * 180 / Math.PI, rMinFm: Math.abs(bFm) };
  }

  const d0 = closestApproachFm(Z, energyMeV);
  const absB = Math.abs(bFm);

  // Head-on straight rebound
  if (absB < 0.25) {
    const pts = [];
    const half = Math.floor(samples / 2);
    for (let i = 0; i <= half; i++) {
      const x = -rMaxFm + (i / half) * (rMaxFm - d0);
      pts.push({ x, y: 0 });
    }
    for (let i = 1; i <= half; i++) {
      const x = -d0 - (i / half) * (rMaxFm - d0);
      pts.push({ x, y: 0 });
    }
    return { points: pts, thetaRad: Math.PI, thetaDeg: 180, rMinFm: d0 };
  }

  const eps = 1 / Math.sin(theta * 0.5);
  const p = (2 * absB * absB) / d0;
  const rMinFm = (d0 * 0.5) * (1 + eps);
  const phiSym = (Math.PI + theta) * 0.5;

  // Find psi limit where r(psi) = rMaxFm => cos(psi) = (p / rMaxFm + 1) / eps
  const cosLim = Math.min(0.999999, Math.max(-0.999999, (p / rMaxFm + 1) / eps));
  const psiLim = Math.acos(cosLim);

  const pts = [];
  // Incoming is psi = +psiLim (near phi = pi), outgoing is psi = -psiLim (near phi = theta)
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const psi = psiLim - u * (2 * psiLim);
    const denom = eps * Math.cos(psi) - 1;
    if (denom <= 1e-6) continue;
    const r = p / denom;
    const phi = phiSym + psi;
    const x = r * Math.cos(phi);
    const y = sign * r * Math.sin(phi);
    pts.push({ x, y });
  }

  return { points: pts, thetaRad: theta, thetaDeg: theta * 180 / Math.PI, rMinFm };
}
