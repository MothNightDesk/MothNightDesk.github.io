// Antikythera Mechanism (c. 100 BCE) — Pure Astronomical & Gear-Train Engine
// Models the real epicyclic gear ratios reconstructed by Freeth et al. (2006–2021):
//   - Tropical Year: 365.2422 days
//   - Metonic Cycle: 19 years = 235 synodic months = 254 sidereal months (6939.602 days)
//   - Saros Eclipse Cycle: 223 synodic months = 6585.321 days (4-turn spiral)
//   - Exeligmos Cycle: 3 Saros cycles = 669 synodic months (~54.09 years, +0h / +8h / +16h)
//   - Olympiad Cycle: 4 years (Olympia, Nemea, Isthmia, Pythia)
//   - Hipparchus Pin-and-Slot Lunar Anomaly: anomalistic month 27.55455 days (e ≈ 0.0549)

export const TROPICAL_YEAR = 365.24219;
export const SYNODIC_MONTH = (19 * TROPICAL_YEAR) / 235; // 29.53022 d (mechanism exact ratio)
export const SIDEREAL_MONTH = (19 * TROPICAL_YEAR) / 254; // 27.32127 d (mechanism exact ratio)
export const ANOMALISTIC_MONTH = 27.55455;
export const DRACONIC_MONTH = 27.21222;
export const METONIC_DAYS = 19 * TROPICAL_YEAR; // 6939.6016 d
export const SAROS_MONTHS = 223;
export const SAROS_DAYS = SAROS_MONTHS * SYNODIC_MONTH; // 6585.239 d
export const LUNAR_ECCENTRICITY = 0.0549;

export const ZODIAC_SIGNS = [
  { name: 'Aries', greek: 'ΚΡΙΟΣ', symbol: '♈\uFE0E', deg: 0 },
  { name: 'Taurus', greek: 'ΤΑΥΡΟΣ', symbol: '♉\uFE0E', deg: 30 },
  { name: 'Gemini', greek: 'ΔΙΔΥΜΟΙ', symbol: '♊\uFE0E', deg: 60 },
  { name: 'Cancer', greek: 'ΚΑΡΚΙΝΟΣ', symbol: '♋\uFE0E', deg: 90 },
  { name: 'Leo', greek: 'ΛΕΩΝ', symbol: '♌\uFE0E', deg: 120 },
  { name: 'Virgo', greek: 'ΠΑΡΘΕΝΟΣ', symbol: '♍\uFE0E', deg: 150 },
  { name: 'Libra', greek: 'ΖΥΓΟΣ', symbol: '♎\uFE0E', deg: 180 },
  { name: 'Scorpius', greek: 'ΣΚΟΡΠΙΟΣ', symbol: '♏\uFE0E', deg: 210 },
  { name: 'Sagittarius', greek: 'ΤΟΞΟΤΗΣ', symbol: '♐\uFE0E', deg: 240 },
  { name: 'Capricornus', greek: 'ΑΙΓΟΚΕΡΩΣ', symbol: '♑\uFE0E', deg: 270 },
  { name: 'Aquarius', greek: 'ΥΔΡΟΧΟΟΣ', symbol: '♒\uFE0E', deg: 300 },
  { name: 'Pisces', greek: 'ΙΧΘΥΕΣ', symbol: '♓\uFE0E', deg: 330 },
];

export const EGYPTIAN_MONTHS = [
  'THOTH', 'PHAOPHI', 'ATHYR', 'CHOIAK',
  'TYBI', 'MECHIR', 'PHAMENOTH', 'PHARMOUTHI',
  'PACHON', 'PAYNI', 'EPIPHE', 'MESORE',
];

export const OLYMPIAD_GAMES = [
  { name: 'OLYMPIA', greek: 'ΟΛΥΜΠΙΑ', yearIndex: 0 },
  { name: 'NEMEA', greek: 'ΝΕΜΕΑ', yearIndex: 1 },
  { name: 'ISTHMIA', greek: 'ΙΣΘΜΙΑ', yearIndex: 2 },
  { name: 'PYTHIA', greek: 'ΠΥΘΙΑ', yearIndex: 3 },
];

// Authentic-style Saros eclipse glyph positions across the 223-month spiral
// (clustered in eclipse seasons separated by ~5–6 synodic months, matching Fragment A/E/F)
export const SAROS_ECLIPSE_GLYPHS = [
  { month: 1, type: 'L', glyph: 'Η', hour: 4, label: 'Lunar Eclipse (Dawn)' },
  { month: 7, type: 'S', glyph: 'Σ', hour: 11, label: 'Solar Eclipse (Forenoon)' },
  { month: 13, type: 'L', glyph: 'Η', hour: 22, label: 'Lunar Eclipse (Night)' },
  { month: 19, type: 'S', glyph: 'Σ', hour: 15, label: 'Solar Eclipse (Afternoon)' },
  { month: 25, type: 'B', glyph: 'Σ·Η', hour: 8, label: 'Dual Eclipse Season' },
  { month: 31, type: 'L', glyph: 'Η', hour: 1, label: 'Lunar Eclipse (Midnight)' },
  { month: 37, type: 'S', glyph: 'Σ', hour: 13, label: 'Solar Eclipse (Noon)' },
  { month: 43, type: 'L', glyph: 'Η', hour: 19, label: 'Lunar Eclipse (Dusk)' },
  { month: 48, type: 'S', glyph: 'Σ', hour: 9, label: 'Solar Eclipse (Morning)' },
  { month: 54, type: 'L', glyph: 'Η', hour: 23, label: 'Lunar Eclipse (Late)' },
  { month: 60, type: 'S', glyph: 'Σ', hour: 16, label: 'Solar Eclipse (West)' },
  { month: 66, type: 'B', glyph: 'Σ·Η', hour: 6, label: 'Dual Eclipse Season' },
  { month: 72, type: 'L', glyph: 'Η', hour: 21, label: 'Lunar Eclipse (Evening)' },
  { month: 78, type: 'S', glyph: 'Σ', hour: 12, label: 'Solar Eclipse (Zenith)' },
  { month: 84, type: 'L', glyph: 'Η', hour: 3, label: 'Lunar Eclipse (Watch)' },
  { month: 90, type: 'S', glyph: 'Σ', hour: 14, label: 'Solar Eclipse (Midday)' },
  { month: 95, type: 'L', glyph: 'Η', hour: 20, label: 'Lunar Eclipse (Nightfall)' },
  { month: 101, type: 'S', glyph: 'Σ', hour: 10, label: 'Solar Eclipse (East)' },
  { month: 107, type: 'B', glyph: 'Σ·Η', hour: 17, label: 'Dual Eclipse Season' },
  { month: 113, type: 'L', glyph: 'Η', hour: 2, label: 'Lunar Eclipse (Deep)' },
  { month: 119, type: 'S', glyph: 'Σ', hour: 7, label: 'Solar Eclipse (Sunrise)' },
  { month: 125, type: 'L', glyph: 'Η', hour: 23, label: 'Lunar Eclipse (Midnight)' },
  { month: 131, type: 'S', glyph: 'Σ', hour: 13, label: 'Solar Eclipse (High)' },
  { month: 137, type: 'L', glyph: 'Η', hour: 18, label: 'Lunar Eclipse (Dusk)' },
  { month: 142, type: 'S', glyph: 'Σ', hour: 11, label: 'Solar Eclipse (Forenoon)' },
  { month: 148, type: 'B', glyph: 'Σ·Η', hour: 5, label: 'Dual Eclipse Season' },
  { month: 154, type: 'L', glyph: 'Η', hour: 22, label: 'Lunar Eclipse (Night)' },
  { month: 160, type: 'S', glyph: 'Σ', hour: 15, label: 'Solar Eclipse (Afternoon)' },
  { month: 166, type: 'L', glyph: 'Η', hour: 4, label: 'Lunar Eclipse (Pre-Dawn)' },
  { month: 172, type: 'S', glyph: 'Σ', hour: 9, label: 'Solar Eclipse (Morning)' },
  { month: 178, type: 'L', glyph: 'Η', hour: 21, label: 'Lunar Eclipse (Evening)' },
  { month: 184, type: 'S', glyph: 'Σ', hour: 14, label: 'Solar Eclipse (Midday)' },
  { month: 189, type: 'B', glyph: 'Σ·Η', hour: 12, label: 'Dual Eclipse Season' },
  { month: 195, type: 'L', glyph: 'Η', hour: 1, label: 'Lunar Eclipse (Midnight)' },
  { month: 201, type: 'S', glyph: 'Σ', hour: 8, label: 'Solar Eclipse (Morning)' },
  { month: 207, type: 'L', glyph: 'Η', hour: 20, label: 'Lunar Eclipse (Evening)' },
  { month: 213, type: 'S', glyph: 'Σ', hour: 16, label: 'Solar Eclipse (Late)' },
  { month: 219, type: 'L', glyph: 'Η', hour: 3, label: 'Lunar Eclipse (Dawn)' },
];

// Named historical & astronomical presets (days since epoch 0 = Vernal Equinox, Year 0, New Moon)
export const PRESETS = [
  {
    id: 'cape_kiri',
    title: 'Cape Kiri Night',
    sub: '2027-01-01 · Cap 10°',
    days: 285.4,
    desc: 'Winter Capricorn sun over Cape Kiri cliff observatory; waxing gibbous silver orb and Metonic year 1.',
  },
  {
    id: 'wreck_65bce',
    title: 'Aegean Wreck',
    sub: 'c. 65 BCE · Cargo',
    days: 1422.7,
    desc: 'Bronze fragments bound from Rhodes to Rome — 3.9 years into the Metonic spiral, entering Pythian games.',
  },
  {
    id: 'saros_solar',
    title: 'Saros Solar (Σ)',
    sub: 'Month 78 · Zenith',
    days: 78 * SYNODIC_MONTH, // exact New Moon at Saros glyph 78 (Solar)
    desc: 'Saros spiral needle aligned on Glyph Σ (Month 78): Sun and Moon in conjunction at the lunar node.',
  },
  {
    id: 'saros_lunar',
    title: 'Saros Lunar (Η)',
    sub: 'Month 125 · Blood Moon',
    days: (125 + 0.5) * SYNODIC_MONTH, // Full Moon at Saros glyph 125 (Lunar)
    desc: 'Saros spiral needle aligned on Glyph Η (Month 125): Full Moon opposite the Sun at midnight eclipse.',
  },
  {
    id: 'olympia',
    title: 'Olympia Games',
    sub: 'Solstice · ΟΛΥΜΠΙΑ',
    days: 4 * TROPICAL_YEAR + 91.3, // Summer solstice of Year 4 (Olympia)
    desc: 'Olympiad four-year dial locked to ΟΛΥΜΠΙΑ at the first full-moon summer solstice of Cancer.',
  },
  {
    id: 'perigee',
    title: 'Lunar Perigee',
    sub: 'Pin-and-Slot Peak',
    days: 10 * ANOMALISTIC_MONTH + 0.25 * ANOMALISTIC_MONTH, // peak positive anomaly speed
    desc: 'Hipparchus pin-and-slot epicyclic gear (k1/k2) sweeping through maximum angular velocity near perigee.',
  },
];

export function normDeg(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function normRad(rad) {
  const twoPi = Math.PI * 2;
  let r = rad % twoPi;
  if (r < 0) r += twoPi;
  return r;
}

/**
 * Hipparchus pin-and-slot epicyclic lunar anomaly.
 * Given mean anomaly M (radians), returns the angular correction delta (radians)
 * produced by an eccentric pin-and-slot coupling of offset ratio e.
 */
export function hipparchusAnomalyRad(meanAnomalyRad, eccentricity = LUNAR_ECCENTRICITY) {
  // First-order + second-order equation of center matching pin-and-slot kinematics:
  // pin at radius R on offset axis (offset = 2*e*R) driving slotted gear k2.
  const e2 = 2 * eccentricity;
  const sinM = Math.sin(meanAnomalyRad);
  const cosM = Math.cos(meanAnomalyRad);
  return Math.atan2(e2 * sinM, 1 + e2 * cosM);
}

/**
 * Compute complete mechanical and astronomical state of the Antikythera Mechanism
 * for a given elapsed time `days` from epoch (Vernal Equinox, New Moon, Saros 0).
 */
export function computeMechanismState(days) {
  const years = days / TROPICAL_YEAR;

  // 1. Sun mean longitude (0° = Vernal Equinox / Aries 0°)
  const sunDeg = normDeg(years * 360);

  // 2. Moon mean sidereal longitude (exact 254/19 gear train)
  const moonMeanSiderealDeg = normDeg(years * (254 / 19) * 360);

  // 3. Hipparchus pin-and-slot lunar anomaly (anomalistic month)
  const meanAnomalyRad = normRad((days / ANOMALISTIC_MONTH) * Math.PI * 2);
  const anomalyRad = hipparchusAnomalyRad(meanAnomalyRad, LUNAR_ECCENTRICITY);
  const anomalyDeg = (anomalyRad * 180) / Math.PI;

  // True lunar ecliptic longitude
  const moonTrueDeg = normDeg(moonMeanSiderealDeg + anomalyDeg);

  // 4. Synodic elongation & lunar phase (0 = New Moon, 0.5 = Full Moon)
  const elongationDeg = normDeg(moonTrueDeg - sunDeg);
  const moonPhase = elongationDeg / 360; // [0, 1)
  const moonIllumination = 0.5 * (1 - Math.cos((elongationDeg * Math.PI) / 180));

  // 5. Zodiac sign for Sun & Moon
  const sunSignIndex = Math.floor(sunDeg / 30) % 12;
  const sunSignDeg = sunDeg % 30;
  const moonSignIndex = Math.floor(moonTrueDeg / 30) % 12;

  // 6. Egyptian 365-day wandering calendar (shifts 1 day every 4 years against zodiac)
  let egyptDay = Math.floor(((days % 365) + 365) % 365);
  const isEpagomenal = egyptDay >= 360;
  const egyptMonthName = isEpagomenal
    ? 'EPAGOMENAL'
    : EGYPTIAN_MONTHS[Math.floor(egyptDay / 30)];
  const egyptDayOfMonth = isEpagomenal ? (egyptDay - 359) : ((egyptDay % 30) + 1);

  // 7. Metonic 19-year spiral (5 turns, 235 synodic months)
  const synodicMonthsTotal = days / SYNODIC_MONTH;
  let metonicMonth = ((synodicMonthsTotal % 235) + 235) % 235; // [0, 235)
  const metonicTurn = (metonicMonth / 235) * 5; // [0, 5)
  const metonicAngleDeg = normDeg((metonicTurn % 1) * 360);
  const metonicYear = Math.floor((((years % 19) + 19) % 19)) + 1; // 1..19

  // 8. Olympiad 4-year subsidiary dial
  const olympiadPhase = (((years % 4) + 4) % 4); // [0, 4)
  const olympiadIndex = Math.floor(olympiadPhase) % 4;
  const olympiadGame = OLYMPIAD_GAMES[olympiadIndex];

  // 9. Saros 223-month eclipse spiral (4 turns)
  let sarosMonth = ((synodicMonthsTotal % SAROS_MONTHS) + SAROS_MONTHS) % SAROS_MONTHS; // [0, 223)
  const sarosTurn = (sarosMonth / SAROS_MONTHS) * 4; // [0, 4)
  const sarosAngleDeg = normDeg((sarosTurn % 1) * 360);

  // 10. Exeligmos 3-Saros subsidiary dial (+0h, +8h, +16h)
  const exeligmosCycle = (((synodicMonthsTotal / SAROS_MONTHS) % 3) + 3) % 3;
  const exeligmosSector = Math.floor(exeligmosCycle) % 3; // 0, 1, 2
  const exeligmosHoursOffset = exeligmosSector * 8;

  // 11. Nearest Saros eclipse glyph detection (within ±0.65 synodic month)
  let activeEclipse = null;
  let minDist = Infinity;
  for (const g of SAROS_ECLIPSE_GLYPHS) {
    let d = Math.abs(sarosMonth - g.month);
    if (d > SAROS_MONTHS / 2) d = SAROS_MONTHS - d;
    if (d < minDist) {
      minDist = d;
      if (d <= 0.65) {
        activeEclipse = {
          ...g,
          distanceMonths: d,
          adjustedHour: (g.hour + exeligmosHoursOffset) % 24,
        };
      }
    }
  }

  // 12. Key internal gear angles (radians) for cutaway visualization
  // Main drive wheel b1 (224 teeth) rotates 1 rev / solar year
  const b1Rad = normRad(years * Math.PI * 2);
  // Crown input gear a1 (48 teeth) rotates faster by 224/48
  const a1Rad = normRad(-years * (224 / 48) * Math.PI * 2);
  // Lunar sidereal pinion b2 (64 teeth -> c1 38 -> c2 48 -> d1 24 -> d2 127 -> e2 32 -> k1/k2 50)
  const c1Rad = normRad(-b1Rad * (64 / 38));
  const d1Rad = normRad(c1Rad * (48 / 24));
  const moonGearRad = normRad((moonTrueDeg * Math.PI) / 180);
  const sarosGearRad = normRad((sarosAngleDeg * Math.PI) / 180);
  const metonicGearRad = normRad((metonicAngleDeg * Math.PI) / 180);

  return {
    days,
    years,
    sunDeg,
    sunSign: ZODIAC_SIGNS[sunSignIndex],
    sunSignDeg,
    moonMeanSiderealDeg,
    anomalyDeg,
    moonTrueDeg,
    moonSign: ZODIAC_SIGNS[moonSignIndex],
    elongationDeg,
    moonPhase,
    moonIllumination,
    egyptMonthName,
    egyptDayOfMonth,
    metonicMonth,
    metonicTurn,
    metonicAngleDeg,
    metonicYear,
    olympiadPhase,
    olympiadGame,
    sarosMonth,
    sarosTurn,
    sarosAngleDeg,
    exeligmosSector,
    exeligmosHoursOffset,
    activeEclipse,
    gears: {
      b1Rad,
      a1Rad,
      c1Rad,
      d1Rad,
      moonGearRad,
      meanAnomalyRad,
      sarosGearRad,
      metonicGearRad,
    },
  };
}

/**
 * Helper to compute Archimedes spiral point (x, y) for a turn fraction t in [0, totalTurns].
 */
export function spiralPoint(cx, cy, rInner, rOuter, turnFraction, totalTurns, startAngleRad = -Math.PI / 2) {
  const u = Math.max(0, Math.min(1, turnFraction / totalTurns));
  const r = rInner + u * (rOuter - rInner);
  const theta = startAngleRad + turnFraction * Math.PI * 2;
  return {
    x: cx + Math.cos(theta) * r,
    y: cy + Math.sin(theta) * r,
    r,
    theta,
  };
}
