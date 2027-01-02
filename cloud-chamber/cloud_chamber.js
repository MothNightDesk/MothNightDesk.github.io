/**
 * Wilson Cloud Chamber & Magnetic Track Analyzer (Cambridge, 1911 / Caltech, 1932)
 * Pure physics module — relativistic magnetic rigidity r = p / (|q| B) and vapor track integration.
 */

export const C_LIGHT = 2.99792458e8;      // m/s
export const E_CHARGE = 1.602176634e-19;  // C
export const M_E_MEV = 0.51099895;        // MeV/c^2
export const M_MU_MEV = 105.658375;       // MeV/c^2
export const M_ALPHA_MEV = 3727.3794;     // MeV/c^2

export const PARTICLES = {
  positron: { id: 'positron', name: 'Positron (e⁺)',   qZ: +1, massMev: M_E_MEV,     color: '#ff9a62', width: 2.2 },
  electron: { id: 'electron', name: 'Electron (e⁻)',   qZ: -1, massMev: M_E_MEV,     color: '#7cf0ff', width: 2.2 },
  alpha:    { id: 'alpha',    name: 'Alpha (⁴He²⁺)',   qZ: +2, massMev: M_ALPHA_MEV, color: '#fff4d4', width: 5.0 },
  muon:     { id: 'muon',     name: 'Muon (μ⁻)',       qZ: -1, massMev: M_MU_MEV,    color: '#a896ff', width: 2.6 }
};

export const TRIALS = [
  {
    id: 'anderson-1932',
    name: 'Anderson Positron (1932)',
    eventType: 'anderson_positron',
    fieldT: 1.50,
    energyMev: 63.0,
    leadPlate: true,
    note: 'Caltech 1932: 63 MeV positron crosses the 6 mm lead plate, drops to 23 MeV, and curves tighter above — proving +e!'
  },
  {
    id: 'pair-production',
    name: 'γ → e⁻ + e⁺ Pair',
    eventType: 'pair_production',
    fieldT: 0.45,
    energyMev: 14.0,
    leadPlate: false,
    note: 'An invisible high-energy gamma photon converts into an electron and positron spiraling in opposite directions.'
  },
  {
    id: 'alpha-burst',
    name: 'Alpha Burst (5.5 MeV)',
    eventType: 'alpha_burst',
    fieldT: 1.50,
    energyMev: 5.5,
    leadPlate: false,
    note: 'Heavily ionizing ⁴He²⁺ nuclei leave thick, short, nearly straight vapor ribbons stopping in ~4 cm of air.'
  },
  {
    id: 'cosmic-muon',
    name: 'Cosmic Muon (150 MeV)',
    eventType: 'cosmic_muon',
    fieldT: 1.50,
    energyMev: 150.0,
    leadPlate: true,
    note: 'Heavy cosmic-ray muons (207 m_e) slice cleanly through the lead plate with huge magnetic rigidity.'
  }
];

/**
 * Relativistic momentum in MeV/c: p = sqrt(K (K + 2 m c^2)).
 */
export function momentumMevC(kineticMev, massMev) {
  const K = Math.max(1e-4, Number(kineticMev));
  return Math.sqrt(K * (K + 2 * massMev));
}

/**
 * Signed radius of curvature in centimeters (cm):
 *   r_m = p_MeVc / (0.299792458 * |qZ| * B_T * 1000) ... wait:
 *   p (GeV/c) = 0.299792458 * |qZ| * B(T) * r(m)  =>  r(cm) = (p_MeVc / (2.99792458 * |qZ| * B_T))
 */
export function signedRadiusCm(kineticMev, particleId, fieldT) {
  const part = PARTICLES[particleId] || PARTICLES.positron;
  if (Math.abs(fieldT) < 1e-4) return Infinity;
  const p = momentumMevC(kineticMev, part.massMev);
  const rCm = p / (2.99792458 * Math.abs(part.qZ) * Math.abs(fieldT));
  const sgn = Math.sign(part.qZ * fieldT);
  return sgn * rCm;
}

/**
 * Integrate a 2D vapor track in chamber coordinates (cm, chamber radius = 10 cm)
 * with continuous ionization energy loss and optional 6 mm lead plate at y = 0.
 */
export function traceTrack({
  particleId = 'positron',
  x0 = 0,
  y0 = -9.2,
  angleRad = Math.PI / 2,
  energyMev = 63.0,
  fieldT = 1.5,
  leadPlate = true,
  lossRateMevPerCm = 0.25,
  maxLenCm = 24.0
}) {
  const part = PARTICLES[particleId] || PARTICLES.positron;
  const ds = 0.12; // cm step
  let x = x0, y = y0, ang = angleRad, K = energyMev;
  let crossedLead = false;
  let rBeforeCm = Math.abs(signedRadiusCm(K, particleId, fieldT));
  let rAfterCm = rBeforeCm;
  const pts = [{ x, y, K }];

  const steps = Math.floor(maxLenCm / ds);
  for (let i = 0; i < steps; i++) {
    const rSigned = signedRadiusCm(K, particleId, fieldT);
    const kappa = Number.isFinite(rSigned) ? 1 / rSigned : 0;
    ang += kappa * ds;
    const nx = x + Math.cos(ang) * ds;
    const ny = y + Math.sin(ang) * ds;

    // Lead plate at y = 0 (thickness ~0.6 cm)
    if (leadPlate && !crossedLead && ((y < 0 && ny >= 0) || (y > 0 && ny <= 0))) {
      crossedLead = true;
      // Electrons/positrons lose ~63% energy in 6 mm Pb via bremsstrahlung; muons lose ~12 MeV; alphas stop!
      if (particleId === 'alpha') {
        K = 0;
      } else if (particleId === 'muon') {
        K = Math.max(5.0, K - 12.0);
      } else {
        K = Math.max(1.5, K * 0.365);
      }
      rAfterCm = Math.abs(signedRadiusCm(K, particleId, fieldT));
    }

    x = nx; y = ny;
    K -= lossRateMevPerCm * ds;
    pts.push({ x, y, K: Math.max(0, K) });
    if (K <= 0.05 || Math.hypot(x, y) > 10.2) break;
  }

  return {
    particle: part,
    pts,
    rBeforeCm,
    rAfterCm,
    crossedLead,
    pInitialMevC: momentumMevC(energyMev, part.massMev)
  };
}

/**
 * Generate full event track set for a given trial configuration.
 */
export function generateEvent(eventType, fieldT, energyMev, leadPlate) {
  if (eventType === 'anderson_positron') {
    const tr = traceTrack({
      particleId: 'positron', x0: -0.8, y0: -9.0, angleRad: Math.PI * 0.46,
      energyMev, fieldT, leadPlate, lossRateMevPerCm: 0.12, maxLenCm: 24
    });
    return { tracks: [tr], primary: tr };
  }
  if (eventType === 'pair_production') {
    const kHalf = Math.max(1.0, (energyMev - 2 * M_E_MEV) * 0.5);
    const tPos = traceTrack({
      particleId: 'positron', x0: -4.5, y0: 0, angleRad: 0.18,
      energyMev: kHalf, fieldT, leadPlate: false, lossRateMevPerCm: 0.35, maxLenCm: 28
    });
    const tEle = traceTrack({
      particleId: 'electron', x0: -4.5, y0: 0, angleRad: -0.18,
      energyMev: kHalf, fieldT, leadPlate: false, lossRateMevPerCm: 0.35, maxLenCm: 28
    });
    return { tracks: [tPos, tEle], primary: tPos, gammaOrigin: { x: -9.6, y: 0, vx: -4.5, vy: 0 } };
  }
  if (eventType === 'alpha_burst') {
    const tracks = [];
    const angles = [-0.45, -0.22, 0.0, 0.20, 0.42];
    for (const a of angles) {
      tracks.push(traceTrack({
        particleId: 'alpha', x0: -8.2, y0: 0, angleRad: a,
        energyMev, fieldT, leadPlate: false, lossRateMevPerCm: 1.25, maxLenCm: 5.5
      }));
    }
    return { tracks, primary: tracks[2] };
  }
  // cosmic_muon
  const tr = traceTrack({
    particleId: 'muon', x0: -1.2, y0: 9.2, angleRad: -Math.PI * 0.48,
    energyMev, fieldT, leadPlate, lossRateMevPerCm: 0.05, maxLenCm: 24
  });
  return { tracks: [tr], primary: tr };
}
