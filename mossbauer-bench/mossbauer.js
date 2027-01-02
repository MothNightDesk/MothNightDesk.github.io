/**
 * Mössbauer Recoilless Gamma-Ray Resonance Bench (Munich, 1958)
 * Pure physics module — 57Fe 14.412 keV recoilless nuclear gamma resonance,
 * isomer shift, quadrupole doublet, 33.0 T alpha-Fe magnetic sextet & Pound-Rebka redshift.
 */

export const E0_KEV = 14.412497;          // 57Fe 14.4 keV nuclear transition
export const HBAR_EV_S = 6.582119569e-16; // eV·s
export const C_MM_S = 2.99792458e11;      // mm/s
export const TAU_57FE_S = 141.1e-9;       // 141.1 ns mean lifetime (t_1/2 = 97.8 ns)
export const GAMMA_NAT_EV = HBAR_EV_S / TAU_57FE_S; // 4.665e-9 eV = 4.665 neV
// Minimum observable absorption FWHM = 2 * Gamma_nat converted to Doppler velocity mm/s (~0.194 mm/s)
export const FWHM_MIN_MMS = (2 * GAMMA_NAT_EV / (E0_KEV * 1e3)) * C_MM_S;

export const ABSORBERS = {
  steel: {
    id: 'steel',
    name: 'Stainless Steel (Singlet)',
    isomerMmS: -0.09,
    quadMmS: 0.0,
    bIntT: 0.0,
    lines: [{ pos: -0.09, relAmp: 1.0, label: 'Singlet' }]
  },
  fe2_doublet: {
    id: 'fe2_doublet',
    name: 'Fe²⁺ Oxalate (Quadrupole)',
    isomerMmS: 1.18,
    quadMmS: 1.74,
    bIntT: 0.0,
    lines: [
      { pos: 1.18 - 0.87, relAmp: 0.90, label: 'Q₁' },
      { pos: 1.18 + 0.87, relAmp: 0.90, label: 'Q₂' }
    ]
  },
  alpha_fe: {
    id: 'alpha_fe',
    name: 'α-Fe Foil (33.0 T Sextet)',
    isomerMmS: 0.00,
    quadMmS: 0.0,
    bIntT: 33.0,
    // Exact 3:2:1:1:2:3 hyperfine magnetic sextet positions for room-temp alpha-Fe (mm/s)
    lines: [
      { pos: -5.312, relAmp: 1.00, label: '1' },
      { pos: -3.076, relAmp: 0.67, label: '2' },
      { pos: -0.840, relAmp: 0.33, label: '3' },
      { pos: +0.840, relAmp: 0.33, label: '4' },
      { pos: +3.076, relAmp: 0.67, label: '5' },
      { pos: +5.312, relAmp: 1.00, label: '6' }
    ]
  },
  pound_rebka: {
    id: 'pound_rebka',
    name: 'Pound–Rebka (22.5 m Tower)',
    isomerMmS: 0.0,
    quadMmS: 0.0,
    bIntT: 0.0,
    // Gravitational blueshift falling 22.5 m: deltaE/E = gh/c^2 = 2.456e-15 -> deltaV = 7.36e-4 mm/s
    lines: [{ pos: 0.000736, relAmp: 1.0, label: 'gh/c²' }]
  }
};

export const TRIALS = [
  {
    id: 'alpha-fe-sextet',
    name: 'α-Fe 33 T Sextet',
    absorber: 'alpha_fe',
    velocityMmS: -5.31,
    tempK: 295,
    recoilless: true,
    note: 'Room-temperature iron foil splits into the famous 3:2:1:1:2:3 nuclear Zeeman sextet across ±5.31 mm/s!'
  },
  {
    id: 'steel-singlet',
    name: 'Stainless Steel Singlet',
    absorber: 'steel',
    velocityMmS: -0.09,
    tempK: 295,
    recoilless: true,
    note: 'Cubic non-magnetic stainless steel yields a razor-sharp 0.194 mm/s Lorentzian resonance dip.'
  },
  {
    id: 'quad-doublet',
    name: 'Fe²⁺ Quadrupole',
    absorber: 'fe2_doublet',
    velocityMmS: 0.31,
    tempK: 295,
    recoilless: true,
    note: 'Asymmetric electric field gradient splits the I=3/2 excited state into a symmetric quadrupole doublet.'
  },
  {
    id: 'free-atom-recoil',
    name: 'Free-Atom Recoil (Off)',
    absorber: 'steel',
    velocityMmS: 0.00,
    tempK: 295,
    recoilless: false,
    note: 'Without crystal lattice recoil sharing, free 57Fe loses E_R = 1.95 meV (400,000× Γ), destroying resonance!'
  }
];

/**
 * Doppler energy shift in nano-electronvolts (neV) for source velocity v (mm/s).
 */
export function dopplerShiftNev(velocityMmS) {
  return (velocityMmS / C_MM_S) * (E0_KEV * 1e12);
}

/**
 * Lamb-Mössbauer recoilless fraction f_LM(T) via Debye model approximation for 57Fe (Theta_D = 420 K).
 */
export function lambMossbauerFraction(tempK = 295, recoilless = true) {
  if (!recoilless) return 0.0;
  const T = Math.max(4, Math.min(900, Number(tempK)));
  // Realistic 57Fe f_LM: ~0.91 at 4 K, ~0.78 at 295 K, falling smoothly at high T
  const exponent = 0.09 + 0.16 * Math.pow(T / 295, 1.35);
  return Math.exp(-exponent);
}

/**
 * Relative gamma-ray transmission T(v) in [0, 1] at Doppler drive velocity v (mm/s).
 */
export function transmissionAt(velocityMmS, absorberId = 'alpha_fe', tempK = 295, recoilless = true) {
  const abs = ABSORBERS[absorberId] || ABSORBERS.alpha_fe;
  const fLM = lambMossbauerFraction(tempK, recoilless);
  if (fLM <= 1e-6) return 1.0;

  const hwhm = FWHM_MIN_MMS * 0.65; // realistic slightly broadened 0.126 mm/s HWHM
  let dip = 0;
  for (const ln of abs.lines) {
    const dv = velocityMmS - ln.pos;
    dip += (0.34 * fLM * ln.relAmp) / (1 + (dv * dv) / (hwhm * hwhm));
  }
  return Math.max(0.05, 1.0 - dip);
}

/**
 * Scan Mössbauer transmission spectrum over [-vSpan, +vSpan] mm/s.
 */
export function scanSpectrum(absorberId = 'alpha_fe', tempK = 295, recoilless = true, vSpan = 7.5, nPts = 261) {
  const pts = [];
  for (let i = 0; i < nPts; i++) {
    const v = -vSpan + (2 * vSpan * i) / (nPts - 1);
    pts.push({ vMmS: Number(v.toFixed(3)), trans: transmissionAt(v, absorberId, tempK, recoilless) });
  }
  return pts;
}

export function evaluateState(absorberId, velocityMmS, tempK, recoilless) {
  const abs = ABSORBERS[absorberId] || ABSORBERS.alpha_fe;
  const fLM = lambMossbauerFraction(tempK, recoilless);
  const trans = transmissionAt(velocityMmS, absorberId, tempK, recoilless);
  const shiftNev = dopplerShiftNev(velocityMmS);
  return {
    absorber: abs,
    velocityMmS,
    tempK,
    recoilless,
    fLM,
    trans,
    shiftNev,
    resolution: GAMMA_NAT_EV / (E0_KEV * 1e3)
  };
}
