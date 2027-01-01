// Cadran — Astronomical Horizontal Sundial & Analemma Engine
// Pure ES module (no DOM dependencies) for deterministic solar geometry,
// hour-line trigonometry, solstice hyperbolas, and equation of time.

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

export const LOCATIONS = [
  { id: 'capekiri', name: 'Cape Kiri', lat: 38.4, region: '38.4° N · Northern Coast' },
  { id: 'kyoto',    name: 'Kyoto',     lat: 35.0, region: '35.0° N · Kansai' },
  { id: 'paris',    name: 'Paris',     lat: 48.9, region: '48.9° N · Île-de-France' },
  { id: 'greenwich',name: 'Greenwich', lat: 51.5, region: '51.5° N · Prime Meridian' },
  { id: 'reykjavik',name: 'Reykjavik', lat: 64.1, region: '64.1° N · North Atlantic' },
];

export const MOTTOS = [
  'HORAS NON NUMERO NISI SERENAS',
  'TEMPUS FUGIT · UMBRA MANET',
  'SOL OMNIBUS LUCET',
  'LUX PRIMA SUPER CAPUT KIRI',
];

export const MATERIALS = [
  { id: 'brass',     name: 'Engraved Brass' },
  { id: 'verdigris', name: 'Verdigris Bronze' },
  { id: 'marble',    name: 'Carrara Marble' },
];

export const ROMAN_HOURS = {
  5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII', 9: 'IX', 10: 'X', 11: 'XI',
  12: 'XII', 13: 'I', 14: 'II', 15: 'III', 16: 'IV', 17: 'V', 18: 'VI', 19: 'VII',
};

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dayOfYearToDateString(doy) {
  let d = Math.max(1, Math.min(365, Math.round(doy)));
  for (let m = 0; m < 12; m++) {
    if (d <= MONTH_DAYS[m]) {
      return `${MONTH_NAMES[m]} ${d}`;
    }
    d -= MONTH_DAYS[m];
  }
  return 'Dec 31';
}

// Solar declination in radians for day of year (1..365)
export function solarDeclination(doy) {
  // Spencer / Cooper approximation: max +23.44° around June 21 (doy 172), min -23.44° around Dec 21 (doy 355)
  const gamma = (2 * Math.PI / 365) * (doy - 81);
  return 23.44 * DEG * Math.sin(gamma);
}

// Equation of Time in minutes (Apparent Solar Time - Mean Solar Time)
export function equationOfTime(doy) {
  const B = (2 * Math.PI / 365) * (doy - 81);
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}

// Horizontal sundial hour-line angle from North (in radians, negative = West/morning, positive = East/afternoon)
// h is solar hour offset from solar noon (-6 = 6 AM, 0 = noon, +6 = 6 PM)
export function dialHourLineAngle(latDeg, hourOffsetFromNoon) {
  const phi = Math.max(10, Math.min(80, latDeg)) * DEG;
  const H = hourOffsetFromNoon * 15 * DEG;
  // Use atan2 so angles stay smooth past ±6h (before 6 AM / after 6 PM in summer)
  return Math.atan2(Math.sin(phi) * Math.sin(H), Math.cos(H));
}

// Compute solar altitude and azimuth (radians)
// Azimuth convention: 0 = North, +PI/2 = East, PI = South, -PI/2 = West
export function solarPosition(latDeg, doy, meanHourLocal) {
  const phi = latDeg * DEG;
  const delta = solarDeclination(doy);
  const eotMin = equationOfTime(doy);
  const solarHour = meanHourLocal + eotMin / 60;
  const H = (solarHour - 12) * 15 * DEG; // Hour angle: negative morning, positive afternoon

  const sinAlt = Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  // Azimuth from North, clockwise (East = +PI/2, South = PI, West = -PI/2 or 3PI/2)
  const cosAlt = Math.max(1e-6, Math.cos(alt));
  const sinAz = -Math.cos(delta) * Math.sin(H) / cosAlt;
  const cosAz = (Math.sin(delta) - Math.sin(phi) * sinAlt) / (Math.cos(phi) * cosAlt);
  const az = Math.atan2(sinAz, cosAz);

  // Daylight hours
  const cosH0 = -Math.tan(phi) * Math.tan(delta);
  let daylightHours;
  if (cosH0 <= -1) daylightHours = 24;
  else if (cosH0 >= 1) daylightHours = 0;
  else daylightHours = (2 * Math.acos(cosH0) * RAD) / 15;

  return {
    alt,
    altDeg: alt * RAD,
    az,
    azDeg: ((az * RAD) + 360) % 360,
    declination: delta,
    declinationDeg: delta * RAD,
    eotMin,
    solarHour,
    hourAngle: H,
    daylightHours,
    isDaylight: alt > 0.005,
  };
}

// Project the shadow of a nodus (point on the gnomon at height hNodus above base [0, yNodus])
// Dial coordinate system: +X = East, -Y = North (up on screen), +Y = South (down on screen)
// Gnomon foot sits at (0, footY), rises toward North (-Y) at pitch angle = latitude.
// Nodus sits at distance L along the gnomon from foot:
//   nodusX = 0
//   nodusY = footY - L * cos(phi)
//   nodusZ = L * sin(phi)
export function projectNodusShadow(latDeg, alt, az, footY = 0.28, gnomonLen = 0.42) {
  if (alt <= 0.025) return null;
  const phi = latDeg * DEG;
  const nodusX = 0;
  const nodusY = footY - gnomonLen * Math.cos(phi);
  const nodusZ = gnomonLen * Math.sin(phi);

  // Sun direction vector in dial coords (+X East, -Y North, +Z Up):
  // az=0 (North) -> (0, -1), az=PI/2 (East) -> (+1, 0), az=PI (South) -> (0, +1)
  const sunX = Math.cos(alt) * Math.sin(az);
  const sunY = -Math.cos(alt) * Math.cos(az);
  const sunZ = Math.sin(alt);

  // Shadow ray goes opposite to sun direction from (nodusX, nodusY, nodusZ) until z = 0:
  const t = nodusZ / sunZ;
  const sx = nodusX - sunX * t;
  const sy = nodusY - sunY * t;

  return {
    sx,
    sy,
    nodusX,
    nodusY,
    nodusZ,
    shadowLen: Math.hypot(sx - nodusX, sy - nodusY),
  };
}

// Compute a full declination curve (e.g. Winter Solstice, Equinox, Summer Solstice)
// projected by the nodus onto the dial face, clipped to maxRadius.
export function computeDeclinationCurve(latDeg, doy, footY = 0.28, gnomonLen = 0.42, maxRadius = 0.92) {
  const pts = [];
  for (let h = 4.0; h <= 20.0; h += 0.15) {
    const pos = solarPosition(latDeg, doy, h);
    if (pos.altDeg < 3.5) continue;
    const sh = projectNodusShadow(latDeg, pos.alt, pos.az, footY, gnomonLen);
    if (!sh) continue;
    if (Math.hypot(sh.sx, sh.sy) <= maxRadius) {
      pts.push([sh.sx, sh.sy]);
    }
  }
  return pts;
}

// Compute the Noon Analemma (figure-8) traced by the nodus at 12:00 Local Mean Time across the year
export function computeNoonAnalemma(latDeg, footY = 0.28, gnomonLen = 0.42, maxRadius = 0.92) {
  const pts = [];
  for (let doy = 1; doy <= 365; doy += 4) {
    const pos = solarPosition(latDeg, doy, 12.0);
    if (pos.altDeg < 3.0) continue;
    const sh = projectNodusShadow(latDeg, pos.alt, pos.az, footY, gnomonLen);
    if (!sh) continue;
    if (Math.hypot(sh.sx, sh.sy) <= maxRadius) {
      pts.push({ x: sh.sx, y: sh.sy, doy });
    }
  }
  return pts;
}

export function formatClockTime(hoursFloat) {
  let totalMin = Math.round(((hoursFloat % 24) + 24) % 24 * 60);
  const hh = Math.floor(totalMin / 60) % 24;
  const mm = totalMin % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
