/**
 * Stern–Gerlach Silver-Beam Spin Magnet (Frankfurt, 1922)
 * Pure physics module — spatial quantization of spin-1/2 magnetic moments.
 */

export const MU_BOHR = 9.2740100783e-24;  // J/T
export const K_BOLTZMANN = 1.380649e-23;  // J/K
export const M_SILVER = 107.8682 * 1.6605390666e-27; // kg (~1.791e-25 kg)
export const MAGNET_LEN_M = 0.055;        // 5.5 cm inhomogeneous pole length
export const DRIFT_LEN_M = 0.065;         // 6.5 cm drift to glass collector plate

export const TRIALS = [
  {
    id: 'frankfurt-1922',
    name: 'Frankfurt 1922 (½)',
    mode: 'spin_half',
    ovenTempK: 1273,
    gradTm: 220,
    analyzerDeg: 0,
    note: 'Feb 1922: 1000 °C silver beam splits cleanly into two quantized lips (±½ħ) — zero center hits!'
  },
  {
    id: 'classical-smear',
    name: 'Classical Prediction',
    mode: 'classical',
    ovenTempK: 1273,
    gradTm: 220,
    analyzerDeg: 0,
    note: 'Classical isotropic dipoles predict one continuous vertical smear from −z_max to +z_max.'
  },
  {
    id: 'spin-one',
    name: 'Spin-1 Triplet',
    mode: 'spin_one',
    ovenTempK: 1273,
    gradTm: 220,
    analyzerDeg: 0,
    note: 'A spin-1 particle (m_s = −1, 0, +1) splits into three discrete spots including the undeflected center.'
  },
  {
    id: 'high-grad',
    name: 'High Gradient (340 T/m)',
    mode: 'spin_half',
    ovenTempK: 1050,
    gradTm: 340,
    analyzerDeg: 60,
    note: 'Cooler, slower silver atoms + stronger pole gradient widen the split; analyzer at 60° transmits 75%.'
  }
];

/**
 * RMS thermal speed of silver atoms effusing from oven at temperature T (K).
 */
export function silverRmsSpeedMs(ovenTempK = 1273) {
  const T = Math.max(400, Number(ovenTempK) || 1273);
  return Math.sqrt((3 * K_BOLTZMANN * T) / M_SILVER);
}

/**
 * Vertical deflection z (in mm) at the glass collector plate for a particle with
 * magnetic moment projection m_z (in units of Bohr magnetons, e.g. +1 or -1 for Ag 5s^1).
 */
export function deflectionMm(mzBohr, gradTm = 220, ovenTempK = 1273) {
  const v = silverRmsSpeedMs(ovenTempK);
  const fz = mzBohr * MU_BOHR * gradTm;
  const az = fz / M_SILVER;
  const t1 = MAGNET_LEN_M / v;
  const t2 = DRIFT_LEN_M / v;
  const z1 = 0.5 * az * t1 * t1;
  const vz1 = az * t1;
  const zTotalM = z1 + vz1 * t2;
  return zTotalM * 1000.0;
}

/**
 * Quantum spin-1/2 transmission probability through a second Stern-Gerlach analyzer
 * rotated by angleDeg relative to the +z prepared beam: P(+|theta) = cos^2(theta / 2).
 */
export function spinTransmissionProb(analyzerDeg = 0) {
  const rad = (analyzerDeg * Math.PI) / 180;
  const c = Math.cos(rad / 2);
  return c * c;
}

/**
 * Predicted normalized screen density profile P(z) over [-zLim, +zLim] mm.
 * Returns array of { zMm, density }.
 */
export function screenProfile(mode = 'spin_half', gradTm = 220, ovenTempK = 1273, nPts = 121, zLimMm = 1.6) {
  const zPeak = Math.abs(deflectionMm(1.0, gradTm, ovenTempK));
  const sigma = 0.048; // collimation slit broadening in mm
  const pts = [];
  let maxD = 1e-9;

  for (let i = 0; i < nPts; i++) {
    const z = -zLimMm + (2 * zLimMm * i) / (nPts - 1);
    let d = 0;
    if (mode === 'spin_half') {
      d =
        Math.exp(-Math.pow((z - zPeak) / sigma, 2) * 0.5) +
        Math.exp(-Math.pow((z + zPeak) / sigma, 2) * 0.5);
    } else if (mode === 'spin_one') {
      d =
        Math.exp(-Math.pow((z - zPeak) / sigma, 2) * 0.5) +
        Math.exp(-Math.pow(z / sigma, 2) * 0.5) +
        Math.exp(-Math.pow((z + zPeak) / sigma, 2) * 0.5);
    } else {
      // Classical uniform cos(theta) in [-1, 1] convolved with slit width
      const steps = 25;
      for (let k = 0; k < steps; k++) {
        const u = -1 + (2 * k) / (steps - 1);
        const zc = u * zPeak;
        d += Math.exp(-Math.pow((z - zc) / sigma, 2) * 0.5) / steps;
      }
    }
    if (d > maxD) maxD = d;
    pts.push({ zMm: Number(z.toFixed(4)), density: d });
  }
  for (const p of pts) p.density /= maxD;
  return { pts, zPeakMm: zPeak };
}

/**
 * Sample a single silver atom landing position (zMm, branchLabel) for Monte Carlo accumulation.
 */
export function sampleAtomHit(mode = 'spin_half', gradTm = 220, ovenTempK = 1273, rng = Math.random) {
  const zPeak = Math.abs(deflectionMm(1.0, gradTm, ovenTempK));
  // Box-Muller slit jitter
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  const gauss = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const jitter = gauss * 0.048;
  // Horizontal spread across the classic "lips" slit geometry
  const xNorm = (rng() - 0.5) * 2.0; // -1..1
  // Edge of slit experiences slightly lower dB/dz, forming the iconic lip pinch!
  const lipFactor = 1.0 - 0.32 * xNorm * xNorm;

  if (mode === 'spin_half') {
    const sgn = rng() < 0.5 ? 1 : -1;
    return { xNorm, zMm: sgn * zPeak * lipFactor + jitter, spin: sgn > 0 ? '+½' : '−½' };
  }
  if (mode === 'spin_one') {
    const r = rng();
    const m = r < 1 / 3 ? -1 : r < 2 / 3 ? 0 : 1;
    return { xNorm, zMm: m * zPeak * lipFactor + jitter, spin: m > 0 ? '+1' : m < 0 ? '−1' : '0' };
  }
  const cosTheta = rng() * 2 - 1;
  return { xNorm, zMm: cosTheta * zPeak * lipFactor + jitter, spin: 'classical' };
}

export function evaluateState(mode, gradTm, ovenTempK, analyzerDeg) {
  const vRms = silverRmsSpeedMs(ovenTempK);
  const zUp = deflectionMm(1.0, gradTm, ovenTempK);
  const forceN = MU_BOHR * gradTm;
  const probUp = spinTransmissionProb(analyzerDeg);
  return {
    mode,
    gradTm,
    ovenTempK,
    analyzerDeg,
    vRmsMs: vRms,
    splitHalfMm: zUp,
    splitFullMm: 2 * zUp,
    forceN,
    probUp
  };
}
