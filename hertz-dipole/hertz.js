// Hertz Spark-Gap Dipole & Electromagnetic Wave Bench Physics Engine (Karlsruhe, 1887)
// Exact 1D/2D dipole radiation + conducting zinc-mirror standing-wave superposition,
// transverse Malus polarization (cos theta), micrometer spark-gap breakdown,
// and Hertz's c = f * (2 * delta_x) speed-of-light verification.

export const C_LIGHT = 299792458; // m/s

export const DEFAULTS = {
  lambdaM: 1.20,      // Wavelength in meters (f = 249.8 MHz)
  xWallM: 3.00,       // Distance from dipole transmitter to zinc reflector wall (m)
  mirrorOn: true,     // Zinc reflecting sheet enabled
  mirrorRefl: 0.96,   // Effective mirror reflection coefficient
  rxPosM: 2.10,       // Ring-resonator receiver x position (m) — antinode at 3.0 - 0.75*1.2 = 2.10
  polDeg: 0,          // Receiver polarization angle relative to dipole axis (0..90 deg)
  gapMm: 0.25,        // Receiver micrometer spark gap (mm)
  txPower: 1.0        // Transmitter Ruhmkorff coil drive [0.2..1.5]
};

/**
 * Frequency in MHz for wavelength lambdaM (m).
 */
export function frequencyMHz(lambdaM) {
  return (C_LIGHT / Math.max(0.1, lambdaM)) / 1e6;
}

/**
 * Instantaneous electric field E(x, phaseRad) along the bench axis x in (0, xWallM].
 * phaseRad = omega * t.
 */
export function electricFieldAt(xM, phaseRad, params) {
  const lam = Math.max(0.2, params.lambdaM ?? DEFAULTS.lambdaM);
  const k = (2 * Math.PI) / lam;
  const xWall = params.xWallM ?? DEFAULTS.xWallM;
  const E0 = params.txPower ?? DEFAULTS.txPower;
  const refl = (params.mirrorOn ?? true) ? (params.mirrorRefl ?? DEFAULTS.mirrorRefl) : 0;

  const A1 = E0 / Math.sqrt(Math.max(0.05, xM) + 0.35);
  const eFwd = A1 * Math.cos(k * xM - phaseRad);

  if (refl <= 0) return eFwd;
  const pathRef = 2 * xWall - xM;
  const A2 = (refl * E0) / Math.sqrt(Math.max(0.05, pathRef) + 0.35);
  // Conducting zinc sheet enforces E_tan(xWall) = 0 => pi phase reversal (-cos)
  const eRef = -A2 * Math.cos(k * pathRef - phaseRad);
  return eFwd + eRef;
}

/**
 * Analytical standing-wave electric-field envelope amplitude E_env(x).
 */
export function fieldEnvelopeAt(xM, params) {
  const lam = Math.max(0.2, params.lambdaM ?? DEFAULTS.lambdaM);
  const k = (2 * Math.PI) / lam;
  const xWall = params.xWallM ?? DEFAULTS.xWallM;
  const E0 = params.txPower ?? DEFAULTS.txPower;
  const refl = (params.mirrorOn ?? true) ? (params.mirrorRefl ?? DEFAULTS.mirrorRefl) : 0;

  const A1 = E0 / Math.sqrt(Math.max(0.05, xM) + 0.35);
  if (refl <= 0) return A1;
  const pathRef = 2 * xWall - xM;
  const A2 = (refl * E0) / Math.sqrt(Math.max(0.05, pathRef) + 0.35);
  const dPsi = 2 * k * (xWall - xM);
  const sq = Math.max(0, A1 * A1 + A2 * A2 - 2 * A1 * A2 * Math.cos(dPsi));
  return Math.sqrt(sq);
}

/**
 * Exact node positions x_n = xWall - n * (lambda / 2) inside (0.15, xWall].
 */
export function nodePositions(params) {
  const lam = Math.max(0.2, params.lambdaM ?? DEFAULTS.lambdaM);
  const xWall = params.xWallM ?? DEFAULTS.xWallM;
  const nodes = [];
  for (let n = 0; ; n++) {
    const x = xWall - n * (lam * 0.5);
    if (x < 0.15) break;
    nodes.push({ n, x });
  }
  return nodes;
}

/**
 * Exact antinode positions x_a = xWall - (n + 0.5) * (lambda / 2) inside (0.15, xWall).
 */
export function antinodePositions(params) {
  const lam = Math.max(0.2, params.lambdaM ?? DEFAULTS.lambdaM);
  const xWall = params.xWallM ?? DEFAULTS.xWallM;
  const antis = [];
  for (let n = 0; ; n++) {
    const x = xWall - (n + 0.5) * (lam * 0.5);
    if (x < 0.15) break;
    antis.push({ n, x });
  }
  return antis;
}

/**
 * Compute induced voltage (kV), spark breakdown status, and spark intensity [0..1]
 * at the movable brass ring-resonator receiver.
 */
export function receiverState(params) {
  const x = params.rxPosM ?? DEFAULTS.rxPosM;
  const polRad = ((params.polDeg ?? DEFAULTS.polDeg) * Math.PI) / 180;
  const gapMm = Math.max(0.05, params.gapMm ?? DEFAULTS.gapMm);

  const env = fieldEnvelopeAt(x, params);
  const polFactor = Math.abs(Math.cos(polRad));
  // Calibrated resonant loop voltage in kV (air breakdown ~ 3.0 kV/mm)
  const inducedKv = env * polFactor * 1.85;
  const breakdownKv = gapMm * 3.0;
  const margin = inducedKv - breakdownKv;
  const sparking = margin > 0;
  const sparkIntensity = sparking ? Math.min(1, margin / 1.15) : 0;

  return {
    xM: x,
    env,
    polFactor,
    inducedKv,
    breakdownKv,
    sparking,
    sparkIntensity
  };
}

/**
 * Solve wavelength and EM wave speed from two measured adjacent node (or antinode) positions.
 */
export function solveWaveSpeed(xA, xB, lambdaM) {
  const halfLam = Math.abs(xB - xA);
  const measLam = 2 * halfLam;
  const fHz = C_LIGHT / Math.max(0.1, lambdaM);
  const measC = fHz * measLam;
  return { halfLam, measLam, fMHz: fHz / 1e6, measC };
}
