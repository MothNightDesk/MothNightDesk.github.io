// Exhibit No. 75 Milestone — Michelson Interferometer (Cleveland, 1887)
// Exact two-beam optical path difference, Haidinger circular fringes,
// white-light ZPD spectral superposition, refractive gas cell, and 1887 Aether Null test.

export const LIGHT_SOURCES = [
  {
    id: 'sodium',
    name: 'Sodium 589 nm',
    subtitle: 'Classic 1887 Yellow-Amber Standard',
    lambdaNm: 589.3,
    rgb: [255, 198, 62],
    white: false,
    desc: 'Monochromatic Sodium D-line (589.3 nm): each λ/2 = 0.2947 µm mirror shift advances exactly 1 circular fringe.'
  },
  {
    id: 'mercury',
    name: 'Mercury 546 nm',
    subtitle: 'Emerald-Green Metrology Line',
    lambdaNm: 546.1,
    rgb: [84, 245, 146],
    white: false,
    desc: 'Mercury-arc 546.1 nm green line: shorter wavelength packs fringes ~8% tighter per micrometer.'
  },
  {
    id: 'hene',
    name: 'Ruby / HeNe 633 nm',
    subtitle: 'Deep Crimson Coherent Beam',
    lambdaNm: 632.8,
    rgb: [255, 86, 86],
    white: false,
    desc: '632.8 nm red reference beam with crisp high-contrast bullseye Haidinger rings.'
  },
  {
    id: 'white',
    name: 'White Light (ZPD)',
    subtitle: '15-Band Spectral Superposition',
    lambdaNm: 550.0,
    rgb: [255, 248, 232],
    white: true,
    desc: 'Broadband white light only shows colored rainbow fringes within ~1.5 µm of exact Zero Path Difference (d = 0)!'
  }
];

// 15 visible spectral bands for white-light ZPD fringe synthesis (410..690 nm)
export const WHITE_BANDS = [
  { nm: 420, r: 0.35, g: 0.08, b: 0.95 },
  { nm: 445, r: 0.15, g: 0.25, b: 1.00 },
  { nm: 470, r: 0.05, g: 0.55, b: 1.00 },
  { nm: 495, r: 0.05, g: 0.85, b: 0.85 },
  { nm: 515, r: 0.15, g: 0.98, b: 0.45 },
  { nm: 535, r: 0.42, g: 1.00, b: 0.15 },
  { nm: 555, r: 0.72, g: 0.98, b: 0.06 },
  { nm: 575, r: 0.95, g: 0.88, b: 0.04 },
  { nm: 595, r: 1.00, g: 0.68, b: 0.04 },
  { nm: 615, r: 1.00, g: 0.45, b: 0.04 },
  { nm: 635, r: 1.00, g: 0.24, b: 0.04 },
  { nm: 660, r: 0.90, g: 0.10, b: 0.05 },
  { nm: 685, r: 0.68, g: 0.04, b: 0.05 }
];

export const GAS_CELL_LENGTH_MM = 20.0; // 20 mm glass vacuum/air cell in Arm 2
export const AIR_N_MINUS_1 = 0.000293;  // (n - 1) for 1 atm air at STP

/**
 * Compute exact total optical path difference (OPD in micrometers) at off-axis
 * angle thetaRad, including micrometer displacement dUm, gas cell index,
 * and optional 1887 hypothetical classical aether drift (0.40 fringe amplitude).
 */
export function computeOPD({
  dUm,
  thetaRad = 0,
  gasAtm = 0,
  tableAngleDeg = 0,
  aetherHypothesis = false,
  lambdaNm = 589.3
}) {
  // Base path difference in micrometers: 2 * d * cos(theta)
  // Plus geometric Haidinger curvature term even when d is small so circular rings stay clear
  const effD = dUm;
  const geomOpdUm = 2 * effD * Math.cos(thetaRad);

  // Gas cell in Arm 2 adds 2 * (n - 1) * L_cell to Arm 2 (in micrometers)
  const nGas = 1 + gasAtm * AIR_N_MINUS_1;
  const gasOpdUm = -2 * (nGas - 1) * (GAS_CELL_LENGTH_MM * 1000); // mm -> um

  // 1887 Classical Aether prediction: ΔN = 0.40 * cos(2 * phi) fringes => ΔOPD = ΔN * lambda
  const aetherFringes = aetherHypothesis
    ? 0.40 * Math.cos((2 * tableAngleDeg * Math.PI) / 180)
    : 0.0;
  const aetherOpdUm = aetherFringes * (lambdaNm / 1000);

  const totalOpdUm = geomOpdUm + gasOpdUm + aetherOpdUm;
  const fringeOrder = totalOpdUm / (lambdaNm / 1000);

  return {
    nGas,
    gasOpdUm,
    aetherFringes,
    totalOpdUm,
    fringeOrder
  };
}

/**
 * Compute normalized interference intensity [0..1] for monochromatic light
 * at optical path difference opdUm and wavelength lambdaNm.
 */
export function monoIntensity(opdUm, lambdaNm) {
  const phase = (Math.PI * opdUm) / (lambdaNm / 1000);
  const c = Math.cos(phase);
  return c * c;
}

/**
 * Compute RGB [0..255] intensity for a given source & off-axis normalized radius rho (0..1)
 * in the circular Haidinger eyepiece.
 */
export function sampleEyepieceRGB(source, state, rho) {
  // Off-axis Haidinger ring phase: effective optical cavity depth ~ 1200 um creates crisp concentric rings,
  // while micrometer dUm & gas cell shift the phase smoothly through the center!
  const thetaMax = 0.065; // rad eyepiece half-angle
  const theta = rho * thetaMax;
  const ringShiftUm = -1400 * (1 - Math.cos(theta)); // ~ -2.95 um at rim (~5 rings)

  const opd = computeOPD({
    dUm: state.dUm,
    thetaRad: 0,
    gasAtm: state.gasAtm,
    tableAngleDeg: state.tableAngleDeg,
    aetherHypothesis: state.aetherHypothesis,
    lambdaNm: source.lambdaNm
  });

  const localOpdUm = opd.totalOpdUm + ringShiftUm * (source.white ? 0.35 : 1.0);

  if (!source.white) {
    const I = monoIntensity(localOpdUm, source.lambdaNm);
    // Subtle dark-floor contrast for rich optical eyepiece look
    const v = 0.04 + 0.96 * I;
    return [
      Math.round(source.rgb[0] * v),
      Math.round(source.rgb[1] * v),
      Math.round(source.rgb[2] * v)
    ];
  } else {
    // Broadband white-light spectral superposition
    let sr = 0, sg = 0, sb = 0, wr = 0, wg = 0, wb = 0;
    for (const band of WHITE_BANDS) {
      const I = monoIntensity(localOpdUm, band.nm);
      sr += band.r * I; sg += band.g * I; sb += band.b * I;
      wr += band.r; wg += band.g; wb += band.b;
    }
    return [
      Math.round(Math.min(255, (sr / wr) * 255)),
      Math.round(Math.min(255, (sg / wg) * 255)),
      Math.round(Math.min(255, (sb / wb) * 255))
    ];
  }
}

/**
 * Create live state for the Michelson Interferometer.
 */
export function createInterferometerState(sourceId = 'sodium') {
  return {
    sourceId,
    dUm: 0.0,               // micrometer mirror displacement (-3.0..+3.0 um)
    gasAtm: 0.0,            // gas cell pressure (0..1.0 atm)
    tableAngleDeg: 0.0,     // sandstone table rotation (0..360 deg)
    aetherHypothesis: false,// false = real 1887 Null Result; true = classical aether drift
    autoRotate: false,
    phaseAnim: 0.0
  };
}
