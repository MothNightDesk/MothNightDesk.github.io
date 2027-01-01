/**
 * Sextant — Pure Marine Micrometer Sextant Optics & Celestial Sight-Reduction Engine
 *
 * Models:
 *   1. Double-reflection law: index arm mechanical swing alpha = Hs / 2.
 *   2. Sight reduction: Hs -> + Index Correction (IC) -> + Dip (-1.76' * sqrt(eyeMeters))
 *      -> Ha (Apparent Altitude) -> - Bennett Atmospheric Refraction -> + Semi-Diameter (SD)
 *      -> Ho (True Observed Altitude).
 *   3. Meridian / Polaris latitude reduction:
 *      - Meridian south transit: lat = (90 - Ho) + declination (when body bears South)
 *      - Polaris sight: lat = Ho - polarisOffset
 *   4. Split-field telescope horizon geometry & sextant rocking arc (cos(roll) foreshortening).
 *
 * Zero DOM dependencies — runs identically in Node.js verification and browser.
 */

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export const SIGHT_PRESETS = [
  {
    id: 'cape-kiri-noon',
    name: 'Cape Kiri Winter Noon',
    body: 'Sun (Lower Limb)',
    bodyType: 'sun',
    trueLatDeg: 35.20,
    declinationDeg: -23.02, // Jan 1 winter solstice declination
    bearing: 'S',
    semiDiamArcmin: 16.3,
    eyeHeightM: 8.0,
    indexErrorArcmin: -1.5,
    skyTop: '#16355c',
    skyHorizon: '#e8b77b',
    seaTop: '#1c3b57',
    seaBottom: '#0c1c2e',
    sunColor: '#fff2c2',
    shadeRecommended: 'solar',
    notes: 'New Year’s Day meridian passage off Cape Kiri Headland'
  },
  {
    id: 'polaris-watch',
    name: 'Polaris 03:00 Watch',
    body: 'Polaris (α UMi)',
    bodyType: 'star',
    trueLatDeg: 35.20,
    declinationDeg: 89.36,
    bearing: 'N',
    polarisCorrArcmin: -22.0,
    semiDiamArcmin: 0.0,
    eyeHeightM: 12.0,
    indexErrorArcmin: +0.8,
    skyTop: '#070d1c',
    skyHorizon: '#1c2d4a',
    seaTop: '#0d1a2e',
    seaBottom: '#050a14',
    sunColor: '#dceeff',
    shadeRecommended: 'none',
    notes: 'North Star night sight above Cape Kiri Strait'
  },
  {
    id: 'sirius-meridian',
    name: 'Sirius Meridian Sight',
    body: 'Sirius (α CMa)',
    bodyType: 'star',
    trueLatDeg: 35.20,
    declinationDeg: -16.72,
    bearing: 'S',
    semiDiamArcmin: 0.0,
    eyeHeightM: 6.0,
    indexErrorArcmin: -0.6,
    skyTop: '#091226',
    skyHorizon: '#2a3c5e',
    seaTop: '#12223a',
    seaBottom: '#060c18',
    sunColor: '#cce8ff',
    shadeRecommended: 'none',
    notes: 'Winter midnight culmination of the brightest star'
  },
  {
    id: 'vega-twilight',
    name: 'Vega Civil Twilight',
    body: 'Vega (α Lyr)',
    bodyType: 'star',
    trueLatDeg: 48.85,
    declinationDeg: 38.78,
    bearing: 'S',
    semiDiamArcmin: 0.0,
    eyeHeightM: 10.0,
    indexErrorArcmin: +1.2,
    skyTop: '#171f42',
    skyHorizon: '#c97c63',
    seaTop: '#1b2742',
    seaBottom: '#0b1122',
    sunColor: '#e4f0ff',
    shadeRecommended: 'emerald',
    notes: 'Crisp English Channel nautical twilight horizon'
  },
  {
    id: 'crescent-moon',
    name: 'Winter Crescent Moon',
    body: 'Moon (Lower Limb)',
    bodyType: 'moon',
    trueLatDeg: 35.20,
    declinationDeg: -14.20,
    bearing: 'S',
    semiDiamArcmin: 15.1,
    eyeHeightM: 9.0,
    indexErrorArcmin: -1.0,
    skyTop: '#0b1528',
    skyHorizon: '#405373',
    seaTop: '#15273e',
    seaBottom: '#08111f',
    sunColor: '#f7efd6',
    shadeRecommended: 'emerald',
    notes: 'First-quarter lunar lower-limb sight over calm swell'
  },
  {
    id: 'arctic-sun',
    name: 'Reykjavik Midsummer',
    body: 'Sun (Lower Limb)',
    bodyType: 'sun',
    trueLatDeg: 64.15,
    declinationDeg: +23.44,
    bearing: 'S',
    semiDiamArcmin: 15.8,
    eyeHeightM: 14.0,
    indexErrorArcmin: +0.5,
    skyTop: '#1a3b64',
    skyHorizon: '#f0c488',
    seaTop: '#1d405c',
    seaBottom: '#0d1e2e',
    sunColor: '#fff5d1',
    shadeRecommended: 'solar',
    notes: 'High-latitude June solstice noon sight'
  }
];

export const FINISHES = {
  admiralty: {
    id: 'admiralty',
    name: 'Admiralty Brass',
    bg: '#11161e',
    bgEdge: '#080b10',
    brassLight: '#f8dc98',
    brassMid: '#cfa04c',
    brassDark: '#6b4b19',
    limbBg: '#ebe4d2',
    limbText: '#231b10',
    accent: '#e5b869'
  },
  nightwatch: {
    id: 'nightwatch',
    name: 'Blued Night-Watch',
    bg: '#0c1018',
    bgEdge: '#06080d',
    brassLight: '#9bc2e6',
    brassMid: '#4f7aa3',
    brassDark: '#1e354d',
    limbBg: '#1c2a3a',
    limbText: '#dceeff',
    accent: '#7dd2ce'
  },
  ivory: {
    id: 'ivory',
    name: 'Antique Ivory',
    bg: '#181410',
    bgEdge: '#0d0a08',
    brassLight: '#f5dfb2',
    brassMid: '#b88a44',
    brassDark: '#593e18',
    limbBg: '#f6eedc',
    limbText: '#2d2112',
    accent: '#e5b869'
  },
  hydrograph: {
    id: 'hydrograph',
    name: 'Prussian Chart',
    bg: '#0f233b',
    bgEdge: '#071324',
    brassLight: '#f3d896',
    brassMid: '#c49648',
    brassDark: '#5e4216',
    limbBg: '#dce8f5',
    limbText: '#0f2238',
    accent: '#9ac6f0'
  }
};

export const SHADE_FILTERS = {
  none:    { id: 'none',    name: 'Clear Glass',  tint: 'rgba(0,0,0,0)',        dim: 1.0 },
  emerald: { id: 'emerald', name: 'Emerald Haze', tint: 'rgba(20,95,70,0.28)',  dim: 0.72 },
  solar:   { id: 'solar',   name: 'Smoked Solar', tint: 'rgba(38,24,10,0.52)',  dim: 0.42 },
  ruby:    { id: 'ruby',    name: 'Ruby Night',   tint: 'rgba(110,18,22,0.34)', dim: 0.62 }
};

/**
 * Compute Dip of the sea horizon in arcminutes (always negative).
 * Standard marine navigation formula: Dip = -1.76' * sqrt(height_in_meters).
 */
export function computeDipArcmin(eyeHeightM) {
  const h = Math.max(0, eyeHeightM);
  return h === 0 ? 0 : -1.76 * Math.sqrt(h);
}

/**
 * Bennett's empirical atmospheric refraction formula in arcminutes (always positive, subtracted from Ha).
 * Accurate to within 0.07' for altitudes 0°–90°.
 */
export function computeRefractionArcmin(apparentAltDeg) {
  const ha = Math.max(0.1, Math.min(90, apparentAltDeg));
  const arg = (ha + 7.31 / (ha + 4.4)) * DEG2RAD;
  const r = 1.0 / Math.tan(arg);
  return Math.max(0, r);
}

/**
 * Compute the exact true observed altitude Ho (in degrees) of a preset's celestial body
 * at the preset's true latitude and declination.
 */
export function computeTrueHoDeg(preset) {
  if (preset.bodyType === 'star' && preset.bearing === 'N' && preset.polarisCorrArcmin !== undefined) {
    // Ho + polarisCorr = trueLat => Ho = trueLat - polarisCorr
    return preset.trueLatDeg - preset.polarisCorrArcmin / 60;
  }
  // Meridian passage bearing South: Ho = 90 - (lat - dec)
  const zenithDist = Math.abs(preset.trueLatDeg - preset.declinationDeg);
  return Math.max(1, Math.min(89.5, 90 - zenithDist));
}

/**
 * Invert sight reduction to find the exact target sextant reading Hs (in degrees)
 * where the body's lower limb (or star center) kisses the sea horizon.
 */
export function computeTargetHsDeg(preset, eyeHeightM = preset.eyeHeightM, indexErrorArcmin = preset.indexErrorArcmin) {
  const targetHo = computeTrueHoDeg(preset);
  const dip = computeDipArcmin(eyeHeightM);
  const sd = preset.semiDiamArcmin || 0;
  // Iterative inversion (3 iterations converges to < 1e-9 deg)
  let ha = targetHo - sd / 60;
  for (let i = 0; i < 4; i++) {
    const refr = computeRefractionArcmin(ha);
    ha = targetHo - sd / 60 + refr / 60;
  }
  // Ha = Hs + (IC + Dip)/60  =>  Hs = Ha - (IC + Dip)/60
  return ha - (indexErrorArcmin + dip) / 60;
}

/**
 * Full marine sight reduction: Hs -> Ha -> Ho -> Computed Latitude.
 */
export function reduceSight(hsDeg, preset, eyeHeightM = preset.eyeHeightM, indexErrorArcmin = preset.indexErrorArcmin) {
  const icArcmin = indexErrorArcmin;
  const dipArcmin = computeDipArcmin(eyeHeightM);
  const haDeg = hsDeg + (icArcmin + dipArcmin) / 60;
  const refrArcmin = computeRefractionArcmin(haDeg);
  const sdArcmin = preset.semiDiamArcmin || 0;
  const hoDeg = haDeg - refrArcmin / 60 + sdArcmin / 60;

  let computedLatDeg;
  if (preset.bodyType === 'star' && preset.bearing === 'N' && preset.polarisCorrArcmin !== undefined) {
    computedLatDeg = hoDeg + preset.polarisCorrArcmin / 60;
  } else {
    // Bearing South: lat = (90 - Ho) + dec
    computedLatDeg = (90 - hoDeg) + preset.declinationDeg;
  }

  const targetHsDeg = computeTargetHsDeg(preset, eyeHeightM, indexErrorArcmin);
  const altErrorDeg = hsDeg - targetHsDeg;
  const latErrorNm = (computedLatDeg - preset.trueLatDeg) * 60; // 1 arcminute = 1 nautical mile

  return {
    hsDeg,
    icArcmin,
    dipArcmin,
    haDeg,
    refrArcmin,
    sdArcmin,
    hoDeg,
    computedLatDeg,
    targetHsDeg,
    altErrorDeg,
    latErrorNm,
    isLocked: Math.abs(altErrorDeg) <= 0.18
  };
}

/**
 * Law of double reflection: physical swing angle of the brass index arm is half of Hs.
 */
export function indexArmMechanicalDeg(hsDeg) {
  return hsDeg * 0.5;
}

/**
 * Format degrees into traditional nautical Degrees & Arcminutes (e.g. 35° 12.0' N).
 */
export function formatDegMin(deg, hemiPos = '', hemiNeg = '') {
  const sign = deg < 0 ? -1 : 1;
  const abs = Math.abs(deg);
  let d = Math.floor(abs);
  let m = (abs - d) * 60;
  if (m >= 59.95) {
    d += 1;
    m = 0;
  }
  const hemi = hemiPos ? (sign >= 0 ? ` ${hemiPos}` : ` ${hemiNeg}`) : (sign < 0 ? '-' : '');
  const prefix = hemiPos ? '' : (sign < 0 ? '-' : '');
  return `${prefix}${d}° ${m.toFixed(1).padStart(4, '0')}'${hemiPos ? hemi : ''}`;
}

/**
 * Compute vertical offset (in degrees) of the reflected celestial body relative to the horizon
 * in the split-field telescope eyepiece, including sextant "rocking" roll angle.
 * When offset == 0 and rollDeg == 0, the body's lower limb kisses the horizon exactly.
 */
export function computeEyepieceBodyOffsetDeg(hsDeg, targetHsDeg, rollDeg = 0) {
  // When Hs < targetHs, the body appears ABOVE the horizon (positive offset).
  // Rocking the sextant by rollDeg causes the body to trace a shallow upward U-arc (sec(roll) effect).
  const rawDiff = targetHsDeg - hsDeg;
  const rollRad = rollDeg * DEG2RAD;
  const rockLift = 1.8 * (1 - Math.cos(rollRad)) * 6.0; // gentle visible U-arc tangency curve
  return rawDiff + rockLift;
}
