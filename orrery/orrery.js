// Exhibit No. 52 — Orrery (Victorian Grand Brass Planetary Clockwork)
// Pure Keplerian orbital mechanics, vis-viva velocity & geocentric epicycle engine

export const TWO_PI = Math.PI * 2;
export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

// Solar gravitational parameter in AU^3 / day^2 (Gaussian k^2)
export const GM_AU_DAY = 0.0002959122082855911;
// Conversion from AU/day to km/s
export const AU_DAY_TO_KM_S = 149597870.7 / 86400;

export const ORRERY_PALETTES = {
  mahogany: {
    id: 'mahogany',
    name: 'Gilt Brass & Mahogany',
    bgTop: '#16110e',
    bgBot: '#090706',
    bezelOuter: '#3c2114',
    bezelInner: '#1b110c',
    brass: '#d9ae5e',
    brassBright: '#f7dca0',
    brassDark: '#72511f',
    gearFill: '#8c6628',
    gearStroke: '#e2bd72',
    orbitLine: 'rgba(226, 189, 114, 0.22)',
    epicycle: 'rgba(245, 200, 110, 0.72)',
    text: '#f2e6cf',
    accent: '#f2be6b',
  },
  enamel: {
    id: 'enamel',
    name: 'Midnight Enamel & Silver',
    bgTop: '#0d1424',
    bgBot: '#060912',
    bezelOuter: '#142544',
    bezelInner: '#0a1222',
    brass: '#b8cbe0',
    brassBright: '#e8f3ff',
    brassDark: '#4d6580',
    gearFill: '#546b87',
    gearStroke: '#cfe2f5',
    orbitLine: 'rgba(170, 205, 240, 0.24)',
    epicycle: 'rgba(130, 212, 255, 0.76)',
    text: '#e8f0fa',
    accent: '#8cd3ff',
  },
  ivory: {
    id: 'ivory',
    name: 'Antique Ivory & Copper',
    bgTop: '#211915',
    bgBot: '#100c0a',
    bezelOuter: '#3e291e',
    bezelInner: '#211610',
    brass: '#d48d63',
    brassBright: '#f5c5a3',
    brassDark: '#6e3d24',
    gearFill: '#7c482c',
    gearStroke: '#e4a47d',
    orbitLine: 'rgba(232, 178, 140, 0.24)',
    epicycle: 'rgba(248, 186, 132, 0.75)',
    text: '#f5e8dc',
    accent: '#f0aa7c',
  },
};

export const ZODIAC = [
  { sym: 'ARI ·', name: 'Aries', month: 'MAR' },
  { sym: 'TAU ·', name: 'Taurus', month: 'APR' },
  { sym: 'GEM ·', name: 'Gemini', month: 'MAY' },
  { sym: 'CAN ·', name: 'Cancer', month: 'JUN' },
  { sym: 'LEO ·', name: 'Leo', month: 'JUL' },
  { sym: 'VIR ·', name: 'Virgo', month: 'AUG' },
  { sym: 'LIB ·', name: 'Libra', month: 'SEP' },
  { sym: 'SCO ·', name: 'Scorpio', month: 'OCT' },
  { sym: 'SAG ·', name: 'Sagittarius', month: 'NOV' },
  { sym: 'CAP ·', name: 'Capricorn', month: 'DEC' },
  { sym: 'AQU ·', name: 'Aquarius', month: 'JAN' },
  { sym: 'PIS ·', name: 'Pisces', month: 'FEB' },
];

// Classical J2000-anchored orbital elements for the Grand Brass Orrery
// rVisual maps heliocentric distance cleanly onto the tabletop radius (0..1)
export const PLANETS = [
  {
    id: 'mercury',
    name: 'Mercury',
    a: 0.387098,
    e: 0.20563,
    periodDays: 87.969,
    M0Deg: 174.796,
    omegaDeg: 77.456,
    visualA: 0.22,
    radiusPx: 5.5,
    color: '#c7b8a3',
    shade: '#5c5245',
    gearTeeth: 12,
    chimeHz: 659.25, // E5
  },
  {
    id: 'venus',
    name: 'Venus',
    a: 0.723332,
    e: 0.00677,
    periodDays: 224.701,
    M0Deg: 50.115,
    omegaDeg: 131.533,
    visualA: 0.33,
    radiusPx: 8.0,
    color: '#f2d399',
    shade: '#8c6932',
    gearTeeth: 16,
    chimeHz: 587.33, // D5
  },
  {
    id: 'earth',
    name: 'Earth',
    a: 1.0,
    e: 0.01671,
    periodDays: 365.256,
    M0Deg: 357.517,
    omegaDeg: 102.947,
    visualA: 0.45,
    radiusPx: 8.5,
    color: '#6bb0dc',
    shade: '#1e4263',
    gearTeeth: 20,
    hasMoon: true,
    chimeHz: 523.25, // C5
  },
  {
    id: 'mars',
    name: 'Mars',
    a: 1.523679,
    e: 0.0934,
    periodDays: 686.98,
    M0Deg: 19.373,
    omegaDeg: 336.041,
    visualA: 0.58,
    radiusPx: 6.8,
    color: '#d97652',
    shade: '#6e2d1a',
    gearTeeth: 24,
    chimeHz: 440.0, // A4
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    a: 5.203363,
    e: 0.04839,
    periodDays: 4332.589,
    M0Deg: 20.02,
    omegaDeg: 14.754,
    visualA: 0.74,
    radiusPx: 13.5,
    color: '#e0b685',
    shade: '#7a5230',
    gearTeeth: 30,
    hasGalilean: true,
    chimeHz: 329.63, // E4
  },
  {
    id: 'saturn',
    name: 'Saturn',
    a: 9.53707,
    e: 0.05415,
    periodDays: 10759.22,
    M0Deg: 317.02,
    omegaDeg: 92.432,
    visualA: 0.90,
    radiusPx: 11.2,
    color: '#e8d09b',
    shade: '#7d683b',
    gearTeeth: 36,
    hasRings: true,
    chimeHz: 261.63, // C4
  },
];

// Days since J2000.0 (2000-01-01 12:00 UTC)
export const ORRERY_EPOCHS = {
  newyear2027: {
    id: 'newyear2027',
    name: '2027 New Year',
    subtitle: '2027-01-01 · Cape Kiri Observatory',
    j2000Days: 9862.0,
  },
  galileo1610: {
    id: 'galileo1610',
    name: '1610 Galileo',
    subtitle: '1610-01-07 · Jovian Moons Discovered',
    j2000Days: -142437.0,
  },
  neptune1846: {
    id: 'neptune1846',
    name: '1846 Berlin',
    subtitle: '1846-09-23 · Leverrier & Galle',
    j2000Days: -55981.0,
  },
  halley1986: {
    id: 'halley1986',
    name: '1986 Perihelion',
    subtitle: '1986-02-09 · Halley Closest Approach',
    j2000Days: -5074.0,
  },
};

/**
 * Solve Kepler's Equation M = E - e*sin(E) for eccentric anomaly E (radians)
 * using Newton-Raphson iteration to < 1e-11 precision.
 */
export function solveKepler(M, e) {
  // Normalize M to [-PI, PI]
  let Mn = ((M + Math.PI) % TWO_PI + TWO_PI) % TWO_PI - Math.PI;
  let E = e < 0.8 ? Mn + e * Math.sin(Mn) : Math.PI * Math.sign(Mn || 1);
  for (let i = 0; i < 12; i++) {
    const f = E - e * Math.sin(E) - Mn;
    const fp = 1 - e * Math.cos(E);
    const dE = f / fp;
    E -= dE;
    if (Math.abs(dE) < 1e-11) break;
  }
  return E;
}

/**
 * Compute heliocentric orbital state for a planet at J2000 day offset `jDays`.
 */
export function computePlanetState(planet, jDays) {
  const n = TWO_PI / planet.periodDays; // mean motion (rad/day)
  const M = planet.M0Deg * DEG2RAD + n * jDays;
  const E = solveKepler(M, planet.e);

  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const sqrtOneMinusE2 = Math.sqrt(1 - planet.e * planet.e);

  // True anomaly nu
  const nu = Math.atan2(sqrtOneMinusE2 * sinE, cosE - planet.e);
  // True heliocentric radius in AU
  const rAU = planet.a * (1 - planet.e * cosE);
  // Ecliptic longitude (radians)
  const lon = ((nu + planet.omegaDeg * DEG2RAD) % TWO_PI + TWO_PI) % TWO_PI;

  // Vis-viva orbital speed: v = sqrt(GM * (2/r - 1/a))
  const vAUDay = Math.sqrt(GM_AU_DAY * (2 / rAU - 1 / planet.a));
  const vKmS = vAUDay * AU_DAY_TO_KM_S;

  // Scaled tabletop visual radius preserving eccentricity shape
  const rVis = planet.visualA * (1 - planet.e * cosE);
  const x = rVis * Math.cos(lon);
  const y = rVis * Math.sin(lon);

  return {
    id: planet.id,
    name: planet.name,
    rAU,
    vKmS,
    nuDeg: (((nu * RAD2DEG) % 360) + 360) % 360,
    lonRad: lon,
    lonDeg: lon * RAD2DEG,
    x,
    y,
    rVis,
  };
}

/**
 * Compute Kepler's Third Law ratio T_years^2 / a_AU^3 (should equal ~1.000).
 */
export function keplerThirdLawRatio(planet) {
  const tYears = planet.periodDays / 365.25636;
  return (tYears * tYears) / (planet.a * planet.a * planet.a);
}

/**
 * Format a J2000 day offset as a calendar date string (YYYY-MM-DD).
 */
export function formatJ2000Date(jDays) {
  const ms = Date.UTC(2000, 0, 1, 12, 0, 0) + jDays * 86400000;
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Generate a geocentric epicycle curve for `planetId` relative to Earth
 * over `spanDays` days centered/ending at `jDays`.
 */
export function computeGeocentricTrail(planetId, jDays, spanDays = 760, samples = 220) {
  const target = PLANETS.find((p) => p.id === planetId) || PLANETS[3];
  const earth = PLANETS[2];
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const t = jDays - spanDays + (spanDays * i) / samples;
    const pSt = computePlanetState(target, t);
    const eSt = computePlanetState(earth, t);
    // Relative vector scaled cleanly inside the tabletop
    const dx = (pSt.x - eSt.x) * 0.72;
    const dy = (pSt.y - eSt.y) * 0.72;
    pts.push({ x: dx, y: dy });
  }
  return pts;
}

/**
 * Detect close heliocentric conjunctions (within 3.5 degrees) between any pair of planets.
 */
export function detectConjunctions(planetStates, thresholdDeg = 3.5) {
  const hits = [];
  for (let i = 0; i < planetStates.length; i++) {
    for (let j = i + 1; j < planetStates.length; j++) {
      let diff = Math.abs(planetStates[i].lonDeg - planetStates[j].lonDeg);
      if (diff > 180) diff = 360 - diff;
      if (diff <= thresholdDeg) {
        hits.push({
          a: planetStates[i].name,
          b: planetStates[j].name,
          sepDeg: diff,
          key: `${planetStates[i].id}-${planetStates[j].id}`,
        });
      }
    }
  }
  return hits;
}

/**
 * Create initial Orrery simulation state.
 */
export function createOrreryState(epochId = 'newyear2027') {
  const ep = ORRERY_EPOCHS[epochId] || ORRERY_EPOCHS.newyear2027;
  return {
    jDays: ep.j2000Days,
    speedDaysPerSec: 28,
    paused: false,
    tiltDeg: 52, // 90 = flat top-down astrolabe, 30 = low museum brass tabletop view
    palette: 'mahogany',
    selectedId: 'mars',
    showGears: true,
    showEpicycle: true,
    showLabels: true,
    trails: Object.fromEntries(PLANETS.map((p) => [p.id, []])),
    lastConjunctionKeys: new Set(),
  };
}
