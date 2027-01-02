// Newton's Rings & Thin-Film Interference Physics Engine (Cambridge, 1717)
// Exact spherical sagittal film thickness, Fresnel signed reflection amplitudes,
// liquid immersion index, Young's bright-center inversion, and 15-band white-light spectra.

export const MEDIA = {
  air: { id: 'air', label: 'Air', n: 1.0003 },
  water: { id: 'water', label: 'Distilled Water', n: 1.3330 },
  cedar: { id: 'cedar', label: 'Cedar Oil', n: 1.5150 },
  sassafras: { id: 'sassafras', label: 'Sassafras Oil', n: 1.5500 }
};

export const FLATS = {
  crown: { id: 'crown', label: 'Crown Glass (1.52)', n: 1.5200 },
  flint: { id: 'flint', label: 'Flint Glass (1.65)', n: 1.6500 }
};

export const SOURCES = {
  sodium: { id: 'sodium', label: 'Sodium D (589.3 nm)', lambdaNm: 589.3, rgb: [255, 198, 62], white: false },
  mercury: { id: 'mercury', label: 'Mercury Green (546.1 nm)', lambdaNm: 546.1, rgb: [98, 245, 138], white: false },
  hene: { id: 'hene', label: 'He-Ne Red (632.8 nm)', lambdaNm: 632.8, rgb: [255, 82, 72], white: false },
  white: { id: 'white', label: 'White Daylight (380-720 nm)', lambdaNm: 555.0, rgb: [255, 248, 236], white: true }
};

// 15-band CIE-approximated spectral weights for realistic Newton's color orders
export const WHITE_BANDS = [
  { nm: 410, r: 0.22, g: 0.00, b: 0.65 },
  { nm: 435, r: 0.14, g: 0.04, b: 0.95 },
  { nm: 460, r: 0.00, g: 0.22, b: 1.00 },
  { nm: 485, r: 0.00, g: 0.56, b: 0.86 },
  { nm: 505, r: 0.00, g: 0.85, b: 0.50 },
  { nm: 525, r: 0.12, g: 0.98, b: 0.16 },
  { nm: 545, r: 0.44, g: 1.00, b: 0.00 },
  { nm: 565, r: 0.78, g: 0.94, b: 0.00 },
  { nm: 585, r: 0.98, g: 0.76, b: 0.00 },
  { nm: 605, r: 1.00, g: 0.50, b: 0.00 },
  { nm: 625, r: 0.96, g: 0.24, b: 0.00 },
  { nm: 645, r: 0.86, g: 0.08, b: 0.00 },
  { nm: 665, r: 0.68, g: 0.02, b: 0.00 },
  { nm: 685, r: 0.42, g: 0.00, b: 0.00 },
  { nm: 705, r: 0.20, g: 0.00, b: 0.00 }
];

// Normalization factors so constructive white interference maps cleanly to [255, 248, 236]
export const WHITE_NORM = (() => {
  let sr = 0, sg = 0, sb = 0;
  for (const b of WHITE_BANDS) { sr += b.r; sg += b.g; sb += b.b; }
  return { r: sr, g: sg, b: sb };
})();

export const LENS_N = 1.5200; // Crown glass plano-convex lens

/**
 * Exact sagittal film thickness t(r) in meters.
 * @param {number} rMm - radial distance from contact center in mm
 * @param {number} radiusM - lens radius of curvature R in meters
 * @param {number} liftNm - central air/film spacer lift t0 in nm (default 0)
 */
export function filmThicknessM(rMm, radiusM, liftNm = 0) {
  const r = Math.abs(rMm) * 1e-3;
  const R = Math.max(0.05, radiusM);
  const clampedR = Math.min(r, R * 0.999);
  const sag = R - Math.sqrt(R * R - clampedR * clampedR);
  return Math.max(0, liftNm * 1e-9 + sag);
}

/**
 * Signed normal-incidence Fresnel reflection coefficients at top (lens->film) and bottom (film->flat).
 */
export function fresnelReflections(nFilm, nFlat = 1.5200, nLens = LENS_N) {
  const r1 = (nLens - nFilm) / (nLens + nFilm);
  const r2 = (nFilm - nFlat) / (nFilm + nFlat);
  const denom = Math.abs(r1) + Math.abs(r2);
  const visibility = denom > 1e-9 ? (2 * Math.abs(r1 * r2)) / (r1 * r1 + r2 * r2) : 0;
  const centerBright = (r1 * r2) > 0;
  const phaseShiftRad = centerBright ? 0 : Math.PI;
  return { r1, r2, visibility, centerBright, phaseShiftRad };
}

/**
 * Normalized reflected interference intensity I in [0, 1] at radius rMm for monochromatic wavelength lambdaNm.
 * Uses signed Fresnel amplitudes so phase shifts and visibility are exact.
 */
export function fringeIntensity(rMm, params) {
  const {
    radiusM = 1.20,
    nFilm = 1.0003,
    nFlat = 1.5200,
    nLens = LENS_N,
    lambdaNm = 589.3,
    liftNm = 0
  } = params;
  const t = filmThicknessM(rMm, radiusM, liftNm);
  const { r1, r2 } = fresnelReflections(nFilm, nFlat, nLens);
  const maxAmpSq = (Math.abs(r1) + Math.abs(r2)) ** 2;
  if (maxAmpSq < 1e-12) return 0;
  const phase = (4 * Math.PI * nFilm * t) / (lambdaNm * 1e-9);
  const I = (r1 * r1 + r2 * r2 + 2 * r1 * r2 * Math.cos(phase)) / maxAmpSq;
  return Math.max(0, Math.min(1, I));
}

/**
 * Compute RGB [0..255] color at radial position rMm for either monochromatic or white-light source.
 */
export function fringeColorRGB(rMm, params) {
  const source = SOURCES[params.sourceId] || SOURCES.sodium;
  if (!source.white) {
    const I = fringeIntensity(rMm, { ...params, lambdaNm: source.lambdaNm });
    // Slight gamma lift for comfortable microscope eyepiece contrast
    const g = Math.pow(I, 0.85);
    return [
      Math.round(source.rgb[0] * g),
      Math.round(source.rgb[1] * g),
      Math.round(source.rgb[2] * g)
    ];
  }
  const { radiusM = 1.20, nFilm = 1.0003, nFlat = 1.5200, nLens = LENS_N, liftNm = 0 } = params;
  const t = filmThicknessM(rMm, radiusM, liftNm);
  const { r1, r2 } = fresnelReflections(nFilm, nFlat, nLens);
  const maxAmpSq = (Math.abs(r1) + Math.abs(r2)) ** 2;
  if (maxAmpSq < 1e-12) return [0, 0, 0];

  let rr = 0, gg = 0, bb = 0;
  const twoN = 4 * Math.PI * nFilm * t;
  for (let i = 0; i < WHITE_BANDS.length; i++) {
    const b = WHITE_BANDS[i];
    const phase = twoN / (b.nm * 1e-9);
    const I = (r1 * r1 + r2 * r2 + 2 * r1 * r2 * Math.cos(phase)) / maxAmpSq;
    rr += b.r * I;
    gg += b.g * I;
    bb += b.b * I;
  }
  return [
    Math.min(255, Math.round(255 * Math.pow(Math.max(0, rr / WHITE_NORM.r), 0.88))),
    Math.min(255, Math.round(250 * Math.pow(Math.max(0, gg / WHITE_NORM.g), 0.88))),
    Math.min(255, Math.round(240 * Math.pow(Math.max(0, bb / WHITE_NORM.b), 0.88)))
  ];
}

/**
 * Exact radius (in mm) of the m-th dark or bright ring (m = 1, 2, 3, ...).
 * Accounts for phase reversal (centerBright) and central spacer liftNm.
 */
export function ringRadiusMm(orderM, kind, params) {
  const {
    radiusM = 1.20,
    nFilm = 1.0003,
    nFlat = 1.5200,
    nLens = LENS_N,
    lambdaNm = 589.3,
    liftNm = 0
  } = params;
  const { centerBright } = fresnelReflections(nFilm, nFlat, nLens);
  const lam = lambdaNm * 1e-9;
  // Condition for dark ring:
  // If centerBright is false (normal): 2 n t = m * lambda  (m = 0, 1, 2...)
  // If centerBright is true (Young):   2 n t = (m - 0.5) * lambda (m = 1, 2...)
  let targetOrder;
  if (kind === 'dark') {
    targetOrder = centerBright ? (orderM - 0.5) : orderM;
  } else {
    targetOrder = centerBright ? orderM : (orderM - 0.5);
  }
  const tTarget = (targetOrder * lam) / (2 * nFilm) - liftNm * 1e-9;
  if (tTarget <= 0) return 0;
  if (tTarget >= radiusM) return radiusM * 1e3;
  // Exact inversion of sag = R - sqrt(R^2 - r^2) => r = sqrt(2 R t - t^2)
  const rM = Math.sqrt(Math.max(0, 2 * radiusM * tTarget - tTarget * tTarget));
  return rM * 1e3;
}

/**
 * Solve wavelength (in nm) from two measured ring diameters D_m and D_k (in mm) using Newton's relation:
 * lambda = n_f * (D_m^2 - D_k^2) / (4 * (m - k) * R)
 */
export function solveWavelengthNm(dMmM, dMmK, m, k, radiusM, nFilm) {
  const dm = m - k;
  if (Math.abs(dm) < 1e-9 || radiusM <= 0) return 0;
  const dM = dMmM * 1e-3;
  const dK = dMmK * 1e-3;
  const lamM = (nFilm * (dM * dM - dK * dK)) / (4 * dm * radiusM);
  return lamM * 1e9;
}

/**
 * Optical path difference (in nm) and interference order at radius rMm.
 */
export function probeAtRadius(rMm, params) {
  const { radiusM = 1.20, nFilm = 1.0003, nFlat = 1.5200, nLens = LENS_N, lambdaNm = 589.3, liftNm = 0 } = params;
  const tM = filmThicknessM(rMm, radiusM, liftNm);
  const tNm = tM * 1e9;
  const opdNm = 2 * nFilm * tNm;
  const order = opdNm / lambdaNm;
  const I = fringeIntensity(rMm, params);
  const { visibility, centerBright } = fresnelReflections(nFilm, nFlat, nLens);
  return { rMm, tNm, opdNm, order, intensity: I, visibility, centerBright };
}
