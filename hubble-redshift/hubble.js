/**
 * Hubble-Lemaitre Cosmic Redshift & Expanding Universe Spectrometer (Mount Wilson, 1929)
 * Pure astrophysics module — Hubble's Law v = H_0 * d, relativistic Doppler & cosmological
 * redshift z = (lambda_obs - lambda_0) / lambda_0, scale factor a = 1/(1+z),
 * Ca II H&K / H-beta / [O III] / H-alpha spectral lines, and Hubble time t_H = 1/H_0.
 */

export const C_KM_S = 299792.458;             // km/s
export const MPC_KM = 3.08567758e19;          // km per Mpc
export const SEC_PER_GYR = 3.15576e16;        // seconds per Gigayear

export const SPECTRAL_LINES = [
  { id: 'CaK', name: 'Ca II K', lambda0: 393.4, color: '#8f7cff' },
  { id: 'CaH', name: 'Ca II H', lambda0: 396.8, color: '#9c8aff' },
  { id: 'Hb',  name: 'Hβ',      lambda0: 486.1, color: '#45d9ff' },
  { id: 'O3',  name: '[O III]', lambda0: 500.7, color: '#4ef2a8' },
  { id: 'Ha',  name: 'Hα',      lambda0: 656.3, color: '#ff5c77' }
];

export const GALAXIES = [
  { id: 'virgo',   name: 'Virgo (M87)',     distMpc: 16.5,  note: 'Nearest rich galaxy cluster (16.5 Mpc): modest +1155 km/s recession shifts Hα from 656.3 nm to 658.8 nm.' },
  { id: 'coma',    name: 'Coma Cluster',    distMpc: 99.0,  note: 'Dense cluster at 99 Mpc receding at ~6,930 km/s (z = 0.023) — classic anchor of the Hubble diagram!' },
  { id: 'hydra',   name: 'Hydra Cluster',   distMpc: 245.0, note: 'At 245 Mpc, cosmic expansion stretches Ca II H&K and Hα visibly redward (z ≈ 0.059).' },
  { id: 'distant', name: 'Distant Elliptical', distMpc: 620.0, note: 'At 620 Mpc (z ≈ 0.155), light emitted ~2 Gyr ago arrives stretched by 15.5% in wavelength!' }
];

/**
 * Hubble time t_H = 1 / H_0 in Gigayears (Gyr).
 * For H_0 = 70 km/s/Mpc, t_H = 13.968 Gyr.
 */
export function hubbleTimeGyr(H0 = 70.0) {
  const h = Math.max(20.0, Number(H0));
  return (MPC_KM / h) / SEC_PER_GYR;
}

/**
 * Recession velocity v = H_0 * d (km/s) and cosmological redshift z.
 * Uses exact special-relativistic relation for low-to-moderate z:
 *   1 + z = sqrt((1 + beta) / (1 - beta)) with beta = min(0.95, v/c),
 *   matching z ~ v/c at small distances while staying physically bounded < c.
 */
export function galaxyRedshift(distMpc, H0 = 70.0) {
  const d = Math.max(0.1, Number(distMpc));
  const h = Math.max(20.0, Number(H0));
  const vHubble = h * d;
  const beta = Math.min(0.92, vHubble / C_KM_S);
  const onePlusZ = Math.sqrt((1.0 + beta) / (1.0 - beta));
  const z = onePlusZ - 1.0;
  const scaleFactor = 1.0 / onePlusZ;
  const lookbackGyr = (d * 3.26156) / 1000.0; // Mpc -> Gly approximate light-travel time

  const shiftedLines = SPECTRAL_LINES.map((line) => ({
    ...line,
    lambdaObs: line.lambda0 * onePlusZ,
    deltaLambda: line.lambda0 * z
  }));

  return {
    distMpc: d,
    H0: h,
    vKmS: vHubble,
    z,
    scaleFactor,
    lookbackGyr,
    shiftedLines
  };
}

/**
 * Fit Hubble constant H_0 via zero-intercept least squares over an array of { distMpc, vKmS }.
 */
export function fitHubbleConstant(samples) {
  let num = 0;
  let den = 0;
  for (const s of samples) {
    num += s.distMpc * s.vKmS;
    den += s.distMpc * s.distMpc;
  }
  return den > 0 ? num / den : 70.0;
}
