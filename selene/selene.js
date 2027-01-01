/**
 * Séléné — Lunar Crater Atlas & Terminator Observatory Engine
 * Pure ES module with zero DOM dependencies.
 */

export const DEG = Math.PI / 180;

export const LUNAR_MARIA = [
  { id: 'imbrium', name: 'Mare Imbrium', latin: 'Sea of Showers', lat: 32.8, lon: -15.6, rx: 28, ry: 24, rot: -0.2, shade: 0.72 },
  { id: 'procellarum', name: 'Oceanus Procellarum', latin: 'Ocean of Storms', lat: 18.4, lon: -54.0, rx: 28, ry: 38, rot: 0.18, shade: 0.75 },
  { id: 'serenitatis', name: 'Mare Serenitatis', latin: 'Sea of Serenity', lat: 28.0, lon: 17.5, rx: 16, ry: 15, rot: 0.1, shade: 0.70 },
  { id: 'tranquillitatis', name: 'Mare Tranquillitatis', latin: 'Sea of Tranquility', lat: 8.5, lon: 31.4, rx: 19, ry: 15, rot: -0.25, shade: 0.68 },
  { id: 'fecunditatis', name: 'Mare Fecunditatis', latin: 'Sea of Fertility', lat: -7.8, lon: 51.3, rx: 14, ry: 17, rot: 0.15, shade: 0.74 },
  { id: 'crisium', name: 'Mare Crisium', latin: 'Sea of Crises', lat: 17.0, lon: 59.1, rx: 10, ry: 8.5, rot: 0.05, shade: 0.66 },
  { id: 'nubium', name: 'Mare Nubium', latin: 'Sea of Clouds', lat: -21.3, lon: -16.6, rx: 18, ry: 14, rot: 0.12, shade: 0.76 },
  { id: 'humorum', name: 'Mare Humorum', latin: 'Sea of Moisture', lat: -24.4, lon: -38.6, rx: 10, ry: 9.5, rot: 0, shade: 0.71 },
  { id: 'nectaris', name: 'Mare Nectaris', latin: 'Sea of Nectar', lat: -15.2, lon: 35.5, rx: 9.5, ry: 9.0, rot: 0, shade: 0.73 },
  { id: 'vaporum', name: 'Mare Vaporum', latin: 'Sea of Vapors', lat: 13.3, lon: 3.6, rx: 9, ry: 7, rot: 0.2, shade: 0.76 },
  { id: 'frigoris', name: 'Mare Frigoris', latin: 'Sea of Cold', lat: 56.0, lon: 1.4, rx: 32, ry: 7, rot: 0.05, shade: 0.78 },
];

export const LANDMARKS = [
  {
    id: 'tycho',
    name: 'Tycho',
    type: 'crater',
    lat: -43.3,
    lon: -11.2,
    diamKm: 85,
    radiusDeg: 3.4,
    hasPeak: true,
    rays: 11,
    rayLen: 46,
    albedo: 1.24,
    note: 'Young impact crater (108 Myr) crowned by bright ejecta rays spanning over 1,500 km across the southern highlands.',
  },
  {
    id: 'copernicus',
    name: 'Copernicus',
    type: 'crater',
    lat: 9.6,
    lon: -20.1,
    diamKm: 93,
    radiusDeg: 3.7,
    hasPeak: true,
    rays: 9,
    rayLen: 26,
    albedo: 1.20,
    note: 'The Monarch of the Moon — terraced polygonal walls and a triple central peak rising 1.2 km above its floor.',
  },
  {
    id: 'plato',
    name: 'Plato',
    type: 'crater',
    lat: 51.6,
    lon: -9.3,
    diamKm: 101,
    radiusDeg: 3.9,
    hasPeak: false,
    rays: 0,
    albedo: 0.62,
    note: 'Lava-flooded walled plain on the northern rim of Mare Imbrium, famed for long spire-like rim shadows near first quarter.',
  },
  {
    id: 'clavius',
    name: 'Clavius',
    type: 'crater',
    lat: -58.4,
    lon: -14.4,
    diamKm: 231,
    radiusDeg: 6.2,
    hasPeak: false,
    rays: 0,
    albedo: 1.02,
    note: 'Ancient southern walled basin hosting a graceful curving arc of progressively smaller craterlets across its floor.',
  },
  {
    id: 'aristarchus',
    name: 'Aristarchus',
    type: 'crater',
    lat: 23.7,
    lon: -47.4,
    diamKm: 40,
    radiusDeg: 2.2,
    hasPeak: true,
    rays: 6,
    rayLen: 14,
    albedo: 1.38,
    note: 'Brightest large formation on the lunar near side — often visible even by earthshine during the waxing crescent.',
  },
  {
    id: 'kepler',
    name: 'Kepler',
    type: 'crater',
    lat: 8.1,
    lon: -38.0,
    diamKm: 32,
    radiusDeg: 2.1,
    hasPeak: true,
    rays: 7,
    rayLen: 16,
    albedo: 1.18,
    note: 'Radiant ray crater in Oceanus Procellarum whose pale ejecta blanket overlaps the western rays of Copernicus.',
  },
  {
    id: 'archimedes',
    name: 'Archimedes',
    type: 'crater',
    lat: 29.7,
    lon: -4.0,
    diamKm: 81,
    radiusDeg: 3.2,
    hasPeak: false,
    rays: 0,
    albedo: 0.78,
    note: 'Smooth basalt-flooded crater inside eastern Mare Imbrium, framed by the towering Montes Apenninus to the south.',
  },
  {
    id: 'ptolemaeus',
    name: 'Ptolemaeus',
    type: 'crater',
    lat: -9.2,
    lon: -1.8,
    diamKm: 154,
    radiusDeg: 4.8,
    hasPeak: false,
    rays: 0,
    albedo: 0.90,
    note: 'Great hexagonal central walled plain heading the famous north–south crater chain of Ptolemaeus, Alphonsus, and Arzachel.',
  },
  {
    id: 'grimaldi',
    name: 'Grimaldi',
    type: 'crater',
    lat: -5.2,
    lon: -68.6,
    diamKm: 173,
    radiusDeg: 4.2,
    hasPeak: false,
    rays: 0,
    albedo: 0.56,
    note: 'One of the darkest basalt-filled basins on the western limb, named for the 17th-century Jesuit selenographer.',
  },
  {
    id: 'langrenus',
    name: 'Langrenus',
    type: 'crater',
    lat: -8.9,
    lon: 60.9,
    diamKm: 132,
    radiusDeg: 4.0,
    hasPeak: true,
    rays: 5,
    rayLen: 12,
    albedo: 1.14,
    note: 'Prominent terraced eastern crater on the shore of Mare Fecunditatis, catching the very first rays of lunar sunrise.',
  },
  {
    id: 'theophilus',
    name: 'Theophilus',
    type: 'crater',
    lat: -11.4,
    lon: 26.4,
    diamKm: 100,
    radiusDeg: 3.6,
    hasPeak: true,
    rays: 0,
    albedo: 1.10,
    note: 'Crisp four-peaked impact crater overlapping older Cyrillus on the northwestern rim of Mare Nectaris.',
  },
  {
    id: 'tranquillitatis_base',
    name: 'Statio Tranquillitatis',
    type: 'landing',
    lat: 0.67,
    lon: 23.47,
    diamKm: 0,
    radiusDeg: 1.2,
    hasPeak: false,
    rays: 0,
    albedo: 0.72,
    note: 'Tranquility Base (Apollo 11, July 20, 1969) — the flat basaltic plain in southwestern Mare Tranquillitatis.',
  },
  {
    id: 'crisium_mare',
    name: 'Mare Crisium',
    type: 'mare',
    lat: 17.0,
    lon: 59.1,
    diamKm: 555,
    radiusDeg: 0,
    hasPeak: false,
    rays: 0,
    albedo: 0.66,
    note: 'Isolated oval lava basin near the northeastern limb — a dramatic beacon for crescent-moon observers.',
  },
  {
    id: 'imbrium_mare',
    name: 'Mare Imbrium',
    type: 'mare',
    lat: 32.8,
    lon: -15.6,
    diamKm: 1145,
    radiusDeg: 0,
    hasPeak: false,
    rays: 0,
    albedo: 0.72,
    note: 'Vast 3.9-billion-year-old impact basin ringed by the Apennine, Caucasus, and Alps mountain arcs.',
  },
];

export const VIEWS = [
  {
    id: 'refractor',
    name: 'Brass Refractor',
    sky: '#0b0e15',
    litHigh: [232, 229, 219],
    litLow: [128, 127, 124],
    earthshine: [24, 30, 44],
    labelColor: '#f0d894',
    gridColor: 'rgba(232, 206, 138, 0.22)',
    reticleColor: '#e6c26c',
    borderColor: '#c9a452',
  },
  {
    id: 'hevelius',
    name: 'Hevelius Plate',
    sky: '#e9dec6',
    litHigh: [246, 238, 218],
    litLow: [152, 132, 102],
    earthshine: [74, 58, 42],
    labelColor: '#3a2716',
    gridColor: 'rgba(72, 48, 26, 0.24)',
    reticleColor: '#7a331d',
    borderColor: '#6d5030',
  },
  {
    id: 'cyanotype',
    name: 'Cyanotype Atlas',
    sky: '#0c2340',
    litHigh: [224, 240, 255],
    litLow: [84, 136, 188],
    earthshine: [16, 42, 76],
    labelColor: '#bfe6ff',
    gridColor: 'rgba(180, 226, 255, 0.25)',
    reticleColor: '#8ad8ff',
    borderColor: '#6eb2e0',
  },
];

/**
 * Convert selenographic latitude/longitude (degrees) to orthographic near-side
 * 3D unit-sphere coordinates:
 *   x = east (+ right), y = north (+ up -> canvas -y), z = toward Earth (> 0 visible).
 */
export function selenographicToXYZ(latDeg, lonDeg) {
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG;
  const cosLat = Math.cos(lat);
  return {
    x: cosLat * Math.sin(lon),
    y: Math.sin(lat),
    z: cosLat * Math.cos(lon),
  };
}

/**
 * Project selenographic (lat, lon) onto canvas pixel coordinates (cx, cy, R).
 */
export function projectToDisc(latDeg, lonDeg, cx, cy, R) {
  const p = selenographicToXYZ(latDeg, lonDeg);
  return {
    x: cx + p.x * R,
    y: cy - p.y * R,
    z: p.z,
    visible: p.z > 0.02,
  };
}

/**
 * Compute Sun direction unit vector on the lunar near side for a given phaseAngle (degrees):
 *   0°   = New Moon (Sun behind Moon: z = -1)
 *   90°  = First Quarter (Sun from East/+x: x = +1, z = 0)
 *   180° = Full Moon (Sun from Earth/+z: z = +1)
 *   270° = Last Quarter (Sun from West/-x: x = -1, z = 0)
 */
export function sunVectorForPhase(phaseDeg) {
  const rad = phaseDeg * DEG;
  return {
    x: Math.sin(rad),
    y: 0.045, // slight selenographic solar declination for natural relief
    z: -Math.cos(rad),
  };
}

/**
 * Compute illuminated fraction [0, 1] and human-readable lunar phase name.
 */
export function getPhaseInfo(phaseDeg) {
  const p = ((phaseDeg % 360) + 360) % 360;
  const illumination = (1 - Math.cos(p * DEG)) * 0.5;
  const ageDays = (p / 360) * 29.53059;
  let name = 'Full Moon';
  if (p < 12 || p >= 348) name = 'New Moon';
  else if (p < 78) name = 'Waxing Crescent';
  else if (p < 102) name = 'First Quarter';
  else if (p < 168) name = 'Waxing Gibbous';
  else if (p < 192) name = 'Full Moon';
  else if (p < 258) name = 'Waning Gibbous';
  else if (p < 282) name = 'Last Quarter';
  else name = 'Waning Crescent';

  return {
    phaseDeg: p,
    illumination,
    illuminationPct: Math.round(illumination * 100),
    ageDays: Number(ageDays.toFixed(1)),
    name,
  };
}

/**
 * Compute solar elevation (degrees) and illumination state at a landmark for a given phaseDeg.
 */
export function landmarkLighting(landmark, phaseDeg) {
  const n = selenographicToXYZ(landmark.lat, landmark.lon);
  const s = sunVectorForPhase(phaseDeg);
  const dot = n.x * s.x + n.y * s.y + n.z * s.z;
  const elevDeg = Math.asin(Math.max(-1, Math.min(1, dot))) / DEG;
  let status = 'Sunlit';
  if (elevDeg < -2) status = 'Lunar Night';
  else if (elevDeg <= 16) status = 'Terminator · Peak Relief';
  return {
    elevationDeg: Number(elevDeg.toFixed(1)),
    dot,
    status,
  };
}

/**
 * Deterministic seeded PRNG for procedural background highlands craters & stars.
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a deterministic field of minor highland craters for authentic selenographic texture.
 */
export function generateMinorCraters(count = 165, seed = 1647) {
  const rng = mulberry32(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    // Concentrate slightly more in southern highlands (lat < 0) like the real Moon
    const u = rng() * 2 - 1;
    const lat = Math.asin(Math.max(-0.96, Math.min(0.96, u - 0.14 * rng()))) / DEG;
    const lon = (rng() * 156 - 78);
    const radiusDeg = 0.75 + Math.pow(rng(), 2.6) * 3.1;
    out.push({ lat, lon, radiusDeg });
  }
  return out;
}
