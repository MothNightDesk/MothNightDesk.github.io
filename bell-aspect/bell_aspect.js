/**
 * Bell–Aspect Quantum Entanglement Polarizer Bench (Orsay, 1982)
 * Pure physics module — entangled photon correlation E(a,b) = cos(2(a-b)),
 * CHSH Bell parameter S, Tsirelson bound 2*sqrt(2), and LHV triangle comparison.
 */

export const TSIRELSON_BOUND = 2 * Math.SQRT2; // 2.8284271247

export const TRIALS = [
  {
    id: 'aspect-optimal',
    name: 'Aspect 1982 (Max S)',
    aDeg: 0,
    aPrimeDeg: 45,
    bDeg: 22.5,
    bPrimeDeg: 67.5,
    visibility: 1.0,
    note: 'Orsay 1982 optimal angles (0°, 45°; 22.5°, 67.5°): quantum mechanics reaches S = 2√2 = 2.828 > 2!'
  },
  {
    id: 'aligned-0',
    name: 'Aligned (a = b = 0°)',
    aDeg: 0,
    aPrimeDeg: 0,
    bDeg: 0,
    bPrimeDeg: 0,
    visibility: 1.0,
    note: 'When Alice & Bob align polarizers identically, entangled pairs match 100% of the time (E = +1.00).'
  },
  {
    id: 'werner-threshold',
    name: 'Werner Threshold (V=0.71)',
    aDeg: 0,
    aPrimeDeg: 45,
    bDeg: 22.5,
    bPrimeDeg: 67.5,
    visibility: 0.7071,
    note: 'Below visibility V = 1/√2 ≈ 0.707, decoherence drops S ≤ 2.00 — indistinguishable from local realism.'
  },
  {
    id: 'classical-lhv',
    name: 'Classical Limit (V=0.50)',
    aDeg: 0,
    aPrimeDeg: 45,
    bDeg: 22.5,
    bPrimeDeg: 67.5,
    visibility: 0.50,
    note: 'Separable / classical-noise state (V = 0.50) yields S = 1.414, safely obeying Bell’s |S| ≤ 2 bound.'
  }
];

/**
 * Quantum correlation E_QM(a, b) = V * cos(2 * (a - b)) for |Phi+> polarization state.
 */
export function quantumCorrelation(aDeg, bDeg, visibility = 1.0) {
  const diffRad = ((aDeg - bDeg) * Math.PI) / 180;
  return visibility * Math.cos(2 * diffRad);
}

/**
 * Piece-wise linear Local Hidden Variable (LHV) benchmark correlation saturating Bell's bound S = 2:
 *   E_LHV(theta) = 1 - 4 * |theta_mod| / pi  on [-pi/2, pi/2].
 */
export function lhvCorrelation(aDeg, bDeg) {
  let d = Math.abs(aDeg - bDeg) % 180;
  if (d > 90) d = 180 - d;
  return 1 - (2 * d) / 90;
}

/**
 * Exact CHSH Bell parameter S = |E(a,b) - E(a,b') + E(a',b) + E(a',b')|.
 */
export function computeCHSH(aDeg, aPrimeDeg, bDeg, bPrimeDeg, visibility = 1.0) {
  const e_ab   = quantumCorrelation(aDeg, bDeg, visibility);
  const e_abp  = quantumCorrelation(aDeg, bPrimeDeg, visibility);
  const e_apb  = quantumCorrelation(aPrimeDeg, bDeg, visibility);
  const e_apbp = quantumCorrelation(aPrimeDeg, bPrimeDeg, visibility);
  const sQM = Math.abs(e_ab - e_abp + e_apb + e_apbp);

  const l_ab   = lhvCorrelation(aDeg, bDeg);
  const l_abp  = lhvCorrelation(aDeg, bPrimeDeg);
  const l_apb  = lhvCorrelation(aPrimeDeg, bDeg);
  const l_apbp = lhvCorrelation(aPrimeDeg, bPrimeDeg);
  const sLHV = Math.abs(l_ab - l_abp + l_apb + l_apbp);

  return {
    e_ab, e_abp, e_apb, e_apbp,
    sQM,
    sLHV,
    violatesBell: sQM > 2.0001
  };
}

/**
 * Sample coincidence outcome (+1 same, -1 opposite) for an entangled pair at (aDeg, bDeg).
 */
export function samplePairOutcome(aDeg, bDeg, visibility = 1.0, rng = Math.random) {
  const E = quantumCorrelation(aDeg, bDeg, visibility);
  const pSame = 0.5 * (1 + E);
  return rng() < pSame ? +1 : -1;
}
