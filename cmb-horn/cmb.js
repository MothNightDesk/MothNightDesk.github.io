/**
 * Penzias-Wilson Holmdel Horn & 2.725 K Cosmic Microwave Background (Holmdel, 1964)
 * Pure cosmology module — exact Planck spectral radiance B_nu(nu, T) in MJy/sr,
 * Wien frequency peak (160.23 GHz at 2.7255 K), kinematic dipole (+/- 3.362 mK),
 * CMB photon number density (~411 cm^-3), and redshift temperature T(z) = T_0 (1 + z).
 */

export const H_SI = 6.62607015e-34;       // J s
export const K_B_SI = 1.380649e-23;       // J / K
export const C_SI = 2.99792458e8;         // m / s
export const T_CMB_0 = 2.7255;            // K (COBE/FIRAS)
export const V_SUN_KM_S = 369.82;         // km/s Solar System peculiar velocity
export const ZETA_3 = 1.202056903159594;

export const TRIALS = [
  {
    id: 'holmdel-1964',
    name: 'Holmdel 1964 (4.08 GHz)',
    freqGHz: 4.08,
    tempK: 2.7255,
    skyAngleDeg: 90,
    note: 'May 1964: Penzias & Wilson tune the 20-ft Crawford Hill horn to 4.08 GHz (7.35 cm) and find an isotropic 3.5 ± 1 K cosmic hiss!'
  },
  {
    id: 'cobe-peak',
    name: 'COBE/FIRAS Peak (160 GHz)',
    freqGHz: 160.23,
    tempK: 2.7255,
    skyAngleDeg: 90,
    note: '1990 COBE/FIRAS: peaks at 160.23 GHz (1.87 mm, 385.4 MJy/sr) — the most perfect blackbody curve ever measured in nature.'
  },
  {
    id: 'cmb-dipole',
    name: 'Dipole Apex (+3.36 mK)',
    freqGHz: 160.23,
    tempK: 2.7255,
    skyAngleDeg: 0,
    note: 'Pointing toward Leo (θ = 0°), Earth’s 370 km/s motion blueshifts the CMB by +3.362 mK; opposite (180°) drops −3.362 mK.'
  },
  {
    id: 'recombination',
    name: 'High-T Early Sky (5.45 K)',
    freqGHz: 320.46,
    tempK: 5.451,
    skyAngleDeg: 90,
    note: 'At redshift z = 1 (half today’s cosmic scale), the CMB was twice as hot (5.45 K), peaking at 320.5 GHz and 8× brighter!'
  }
];

/**
 * Exact Planck spectral radiance B_nu(nu, T) in MJy/sr (1 MJy/sr = 1e-20 W m^-2 Hz^-1 sr^-1).
 */
export function planckBrightnessMJySr(freqGHz, tempK = T_CMB_0) {
  const nu = Math.max(0.05, Number(freqGHz)) * 1e9;
  const T = Math.max(0.1, Number(tempK));
  const x = (H_SI * nu) / (K_B_SI * T);
  if (x > 500) return 0;
  const bSI = (2.0 * H_SI * nu * nu * nu) / (C_SI * C_SI * Math.expm1(x));
  return bSI / 1e-20;
}

/**
 * Exact Wien frequency peak in GHz: nu_peak = 2.821439372 * k_B * T / h.
 */
export function peakFrequencyGHz(tempK = T_CMB_0) {
  const T = Math.max(0.1, Number(tempK));
  return (2.821439372 * K_B_SI * T / H_SI) / 1e9;
}

/**
 * Kinematic CMB dipole shift Delta_T in milliKelvin (mK) at angle thetaDeg from Leo apex.
 */
export function dipoleDeltaTMk(skyAngleDeg = 0, tempK = T_CMB_0) {
  const beta = (V_SUN_KM_S * 1000.0) / C_SI;
  const rad = (Number(skyAngleDeg) * Math.PI) / 180.0;
  return tempK * beta * Math.cos(rad) * 1000.0;
}

/**
 * CMB blackbody photon number density in photons per cubic centimeter (cm^-3).
 */
export function photonDensityCm3(tempK = T_CMB_0) {
  const T = Math.max(0.1, Number(tempK));
  const nM3 = (16.0 * Math.PI * ZETA_3 * Math.pow(K_B_SI * T, 3)) / Math.pow(H_SI * C_SI, 3);
  return nM3 / 1e6;
}

/**
 * Cosmological CMB temperature at redshift z: T(z) = T_0 * (1 + z).
 */
export function cmbTempAtRedshift(z = 0) {
  return T_CMB_0 * (1.0 + Math.max(0, Number(z)));
}
