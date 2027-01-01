// Pure optical physics and panoramic telemetry for Exhibit No. 50: Camera Obscura
// Cape Kiri Headland Optical Pavilion

export const LENS_PRESETS = [
  { id: 'wide35',   name: '35mm Wide',      focalMm: 35,  fovDeg: 68, note: 'Sweeping headland vista' },
  { id: 'std50',    name: '50mm Standard',  focalMm: 50,  fovDeg: 48, note: 'Balanced coastal perspective' },
  { id: 'port85',   name: '85mm Brass',     focalMm: 85,  fovDeg: 29, note: 'Intimate harbor framing' },
  { id: 'tele135',  name: '135mm Spyglass', focalMm: 135, fovDeg: 19, note: 'Distant beacon & strait' }
];

export const F_STOPS = [2.8, 4, 5.6, 8, 11, 16, 22];

export const LANDMARKS = [
  {
    id: 'lighthouse',
    name: 'Cape Kiri Lighthouse',
    azimuthDeg: 0,
    distanceM: 380,
    elevationDeg: 4,
    summary: 'Rotating Fresnel beacon on basalt headland'
  },
  {
    id: 'train',
    name: 'Kiri Line Night Mail',
    azimuthDeg: 62,
    distanceM: 520,
    elevationDeg: 2,
    summary: 'Lit trestle bridge & midnight steam carriages'
  },
  {
    id: 'torii',
    name: 'Sea-Stack Torii',
    azimuthDeg: 125,
    distanceM: 900,
    elevationDeg: 0,
    summary: 'Vermilion tidal gate under moonlit strait'
  },
  {
    id: 'belfry',
    name: 'Cedar Belfry & Pines',
    azimuthDeg: 185,
    distanceM: 180,
    elevationDeg: 6,
    summary: 'Hillside lantern tower & close coastal pines'
  },
  {
    id: 'harbor',
    name: 'Harbor Pier & Ferry',
    azimuthDeg: 248,
    distanceM: 120,
    elevationDeg: -2,
    summary: 'Amber pier lamps & moored night trawler'
  },
  {
    id: 'jubilee',
    name: 'Fifty-Lantern Cove',
    azimuthDeg: 310,
    distanceM: 300,
    elevationDeg: 8,
    summary: 'Rising paper lanterns for Exhibit No. 50'
  }
];

export const CABINET_FINISHES = [
  { id: 'mahogany', name: 'Mahogany', woodDark: '#1c0f0a', woodMid: '#361b12', woodLight: '#5a2f1f', brass: '#d4a653', vellum: '#f3ebd8' },
  { id: 'walnut',   name: 'Walnut',   woodDark: '#17120d', woodMid: '#2f2419', woodLight: '#4e3c2a', brass: '#cda054', vellum: '#efe7d2' },
  { id: 'prussian', name: 'Prussian', woodDark: '#0c1622', woodMid: '#16283b', woodLight: '#24415e', brass: '#d8b163', vellum: '#eef0ec' },
  { id: 'ebony',    name: 'Ebony',    woodDark: '#0c0c0f', woodMid: '#191920', woodLight: '#2d2d38', brass: '#d9b56a', vellum: '#f1ece0' }
];

/**
 * Normalize angle in degrees to [0, 360).
 */
export function wrapDeg(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d === 360 ? 0 : d;
}

/**
 * Signed shortest angular delta from a to b in (-180, 180].
 */
export function signedAngleDiffDeg(a, b) {
  let d = wrapDeg(b) - wrapDeg(a);
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/**
 * Thin-lens image distance v (mm) for focal length f (mm) and object distance u (meters).
 * 1/f = 1/u + 1/v  =>  v = (u_mm * f) / (u_mm - f).
 * For u = Infinity, v = f.
 */
export function thinLensImageDistanceMm(focalMm, objectDistanceM) {
  if (!Number.isFinite(objectDistanceM) || objectDistanceM <= 0) {
    return focalMm;
  }
  const uMm = objectDistanceM * 1000;
  if (uMm <= focalMm * 1.0001) {
    return Infinity;
  }
  return (uMm * focalMm) / (uMm - focalMm);
}

/**
 * Thin-lens object distance u (meters) that is sharply focused at table/image distance v (mm).
 * 1/u = 1/f - 1/v  =>  u_mm = (v * f) / (v - f).
 * Returns Infinity when v <= f.
 */
export function focusedObjectDistanceM(focalMm, imageDistanceMm) {
  if (imageDistanceMm <= focalMm + 1e-9) {
    return Infinity;
  }
  const uMm = (imageDistanceMm * focalMm) / (imageDistanceMm - focalMm);
  return uMm / 1000;
}

/**
 * Lateral magnification m = -v / u (negative sign denotes real inverted image).
 */
export function thinLensMagnification(focalMm, objectDistanceM) {
  if (!Number.isFinite(objectDistanceM) || objectDistanceM <= 0) return 0;
  const v = thinLensImageDistanceMm(focalMm, objectDistanceM);
  if (!Number.isFinite(v)) return -Infinity;
  return -v / (objectDistanceM * 1000);
}

/**
 * Circle of confusion diameter (mm) on the ground-glass table at imageDistanceMm
 * for an object at objectDistanceM, given focal length focalMm and aperture fNumber.
 * Aperture diameter D = focalMm / fNumber.
 * CoC = D * |v_obj - v_table| / v_obj.
 */
export function circleOfConfusionMm(focalMm, fNumber, focusDistanceM, objectDistanceM) {
  const vTable = thinLensImageDistanceMm(focalMm, focusDistanceM);
  const vObj = thinLensImageDistanceMm(focalMm, objectDistanceM);
  if (!Number.isFinite(vObj) || !Number.isFinite(vTable)) return 0;
  const apertureDiaMm = focalMm / fNumber;
  return apertureDiaMm * Math.abs(vObj - vTable) / vObj;
}

/**
 * Convert physical CoC (mm) into a screen-space optical blur radius (px)
 * scaled pleasantly for the circular camera obscura viewing table.
 */
export function blurPixelsForDepth(focalMm, fNumber, focusDistanceM, objectDistanceM, tableRadiusPx = 280) {
  const cocMm = circleOfConfusionMm(focalMm, fNumber, focusDistanceM, objectDistanceM);
  // Amplify subtle telephoto/close-range defocus slightly so the brass focus rack feels richly tactile
  const sensorWidthMm = 36;
  const rawPx = (cocMm / sensorWidthMm) * (tableRadiusPx * 2) * 18;
  return Math.min(18, Math.max(0, rawPx));
}

/**
 * Relative table illuminance based on inverse-square f-number law (normalized to f/5.6 = 1.0).
 * Clamped smoothly so f/22 remains softly legible in the darkened pavilion.
 */
export function relativeExposure(fNumber) {
  const ref = 5.6;
  return (ref * ref) / (fNumber * fNumber);
}

/**
 * Visual brightness multiplier for rendering on the matte vellum table.
 */
export function tableBrightnessGain(fNumber) {
  const rel = relativeExposure(fNumber);
  // Logarithmic human eye adaptation in a darkened pavilion
  const stops = Math.log2(rel);
  return Math.max(0.42, Math.min(1.42, 1.0 + stops * 0.14));
}

/**
 * Nearest landmark to the current periscope azimuth.
 */
export function nearestLandmark(azimuthDeg) {
  let best = LANDMARKS[0];
  let bestAbs = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.abs(signedAngleDiffDeg(azimuthDeg, lm.azimuthDeg));
    if (d < bestAbs) {
      bestAbs = d;
      best = lm;
    }
  }
  return { landmark: best, deltaDeg: bestAbs };
}

/**
 * Compass cardinal/intercardinal label for an azimuth in degrees.
 */
export function compassLabel(azimuthDeg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(wrapDeg(azimuthDeg) / 22.5) % 16;
  return dirs[idx];
}

/**
 * Create a mutable camera obscura pavilion state.
 */
export function createPavilionState(overrides = {}) {
  return {
    azimuthDeg: 310,         // Opens on Fifty-Lantern Jubilee Cove (Exhibit No. 50!)
    focalMm: 50,
    fNumber: 5.6,
    focusDistanceM: 300,
    inverted: true,          // Authentic camera obscura 180° inversion
    sweepSpeedDegPerSec: 0,  // 0 = manual, +/- = clockwork turret sweep
    finishId: 'mahogany',
    vellumGrain: 0.55,
    ...overrides
  };
}

/**
 * Advance turret sweep by dt seconds.
 */
export function stepPavilion(state, dt) {
  if (!Number.isFinite(dt) || dt <= 0) return state;
  if (state.sweepSpeedDegPerSec !== 0) {
    state.azimuthDeg = wrapDeg(state.azimuthDeg + state.sweepSpeedDegPerSec * dt);
  }
  return state;
}
