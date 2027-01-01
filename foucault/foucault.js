// Foucault Pendulum (Paris Panthéon, 1851) — Pure Coriolis & Precession Physics Engine
// Models exact Earth sidereal rotation precession:
//   Omega_p(lat) = Omega_earth * sin(lat)   (clockwise from above in Northern Hemisphere)
//   Period_Foucault = 23.9344696 h / |sin(lat)|
//   Pendulum Period T = 2 * pi * sqrt(L / g)

export const SIDEREAL_DAY_HOURS = 23.9344696;
export const OMEGA_EARTH_DEG_PER_HR = 360 / SIDEREAL_DAY_HOURS; // 15.0410686 deg/hr
export const GRAVITY = 9.80665; // m/s^2
export const PEG_COUNT = 24;    // 15° spacing around compass rose

export const PRESETS = [
  {
    id: 'paris',
    title: 'Paris Panthéon',
    sub: '48.85°N · 67 m wire',
    lat: 48.8462,
    lengthM: 67,
    timeScale: 900,
    desc: 'Léon Foucault’s 1851 demonstration: a 28 kg brass bob on a 67 m wire precessing clockwise at 11.33°/hr (31.8 h full turn).',
  },
  {
    id: 'cape_kiri',
    title: 'Cape Kiri Dome',
    sub: '35.50°N · 42 m wire',
    lat: 35.5,
    lengthM: 42,
    timeScale: 1200,
    desc: 'Midnight stone rotunda beneath Cape Kiri’s cliffside lighthouse: clockwise Coriolis precession at 8.73°/hr (41.2 h turn).',
  },
  {
    id: 'north_pole',
    title: 'North Pole',
    sub: '90.00°N · 23.93 h',
    lat: 90.0,
    lengthM: 50,
    timeScale: 600,
    desc: 'Directly on Earth’s spin axis: maximum clockwise precession of 15.04°/hr, completing one full revolution every sidereal day.',
  },
  {
    id: 'equator',
    title: 'Quito Equator',
    sub: '0.00° · Zero Drift',
    lat: 0.0,
    lengthM: 67,
    timeScale: 1200,
    desc: 'At latitude 0°, sin(φ) = 0: the local vertical never twists relative to the stars, so the swing plane remains fixed forever.',
  },
  {
    id: 'sydney',
    title: 'Sydney Rotunda',
    sub: '33.86°S · Counter-CW',
    lat: -33.86,
    lengthM: 48,
    timeScale: 1200,
    desc: 'Southern Hemisphere observatory: Earth rotates clockwise beneath the dome, so the pendulum precesses counter-clockwise at −8.38°/hr.',
  },
  {
    id: 'south_pole',
    title: 'South Pole',
    sub: '90.00°S · −15.04°/hr',
    lat: -90.0,
    lengthM: 50,
    timeScale: 600,
    desc: 'Antarctic polar station: maximum counter-clockwise precession of −15.04°/hr, sweeping all 24 ivory pegs in 23.93 hours.',
  },
];

export function normDeg(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

/**
 * Signed precession rate in degrees per hour.
 * Positive = clockwise viewed from above (Northern Hemisphere).
 * Negative = counter-clockwise viewed from above (Southern Hemisphere).
 */
export function precessionRateDegPerHr(latDeg) {
  const rad = (latDeg * Math.PI) / 180;
  return OMEGA_EARTH_DEG_PER_HR * Math.sin(rad);
}

/**
 * Full 360° Foucault precession period in hours (Infinity at equator).
 */
export function foucaultPeriodHours(latDeg) {
  const rate = Math.abs(precessionRateDegPerHr(latDeg));
  if (rate < 1e-6) return Infinity;
  return 360 / rate;
}

/**
 * Small-angle pendulum oscillation period in seconds: T = 2π sqrt(L / g).
 */
export function swingPeriodSeconds(lengthM) {
  return 2 * Math.PI * Math.sqrt(Math.max(1, lengthM) / GRAVITY);
}

/**
 * Compute normalized bob position (x, y) in unit circle [-1, 1] at elapsed simulation seconds `simSeconds`.
 * Uses exact rotating-plane harmonic solution with optional subtle elliptical transverse width `ellipticity`.
 * Canvas coordinates: +x = East (right), +y = South (down), angle 0 = North (up, -y), increasing clockwise!
 */
export function computeBobPosition(simSeconds, latDeg, lengthM, initialAzimuthDeg = 0, ellipticity = 0.03) {
  const T = swingPeriodSeconds(lengthM);
  const omegaOsc = (2 * Math.PI) / T;
  const phase = omegaOsc * simSeconds;

  const rateDegHr = precessionRateDegPerHr(latDeg);
  const azimuthDeg = normDeg(initialAzimuthDeg + (rateDegHr / 3600) * simSeconds);
  const azRad = (azimuthDeg * Math.PI) / 180;

  // Longitudinal swing along azimuth axis & tiny transverse component
  const u = Math.cos(phase);
  const v = ellipticity * Math.sin(phase);

  // Unit vector along compass azimuth (0° = North = (0, -1), 90° = East = (+1, 0))
  const ux = Math.sin(azRad);
  const uy = -Math.cos(azRad);
  // Perpendicular vector (clockwise +90°)
  const vx = Math.cos(azRad);
  const vy = Math.sin(azRad);

  const x = u * ux + v * vx;
  const y = u * uy + v * vy;
  const r = Math.hypot(x, y);

  return {
    x,
    y,
    r,
    azimuthDeg,
    rateDegHr,
    periodSec: T,
    foucaultHours: foucaultPeriodHours(latDeg),
    swingPhase: phase,
  };
}

/**
 * Create initial array of 24 standing ivory pegs around the compass rose (0°, 15°, ..., 345°).
 */
export function createPegs() {
  const pegs = [];
  for (let i = 0; i < PEG_COUNT; i++) {
    pegs.push({
      index: i,
      angleDeg: i * (360 / PEG_COUNT),
      standing: true,
      fallProgress: 0, // 0 = upright, 1 = fallen flat
      knockedAtSec: null,
    });
  }
  return pegs;
}

/**
 * Check if the bob at (x, y) knocks down any standing ivory pegs at ring radius `pegRingR`.
 * Returns array of newly knocked peg indices.
 */
export function checkPegCollisions(pegs, x, y, simSeconds, pegRingR = 0.88, angularTolDeg = 4.2) {
  const r = Math.hypot(x, y);
  if (r < pegRingR) return [];

  // Compass azimuth of bob (0° = North = (0, -1), 90° = East = (+1, 0))
  const bobAz = normDeg((Math.atan2(x, -y) * 180) / Math.PI);
  const knocked = [];

  for (const peg of pegs) {
    if (!peg.standing) continue;
    let diff = Math.abs(bobAz - peg.angleDeg);
    if (diff > 180) diff = 360 - diff;
    if (diff <= angularTolDeg) {
      peg.standing = false;
      peg.knockedAtSec = simSeconds;
      knocked.push(peg.index);
    }
  }
  return knocked;
}
