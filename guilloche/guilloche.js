/**
 * Guilloché — Watchmaker's Rose Engine Lathe & Engine-Turned Dial Engine
 * Pure ES module with zero DOM dependencies.
 */

export const PATTERNS = [
  {
    id: 'barleycorn',
    name: "Grain d'Orge",
    subtitle: 'Barleycorn (Breguet)',
    lobes: 24,
    amplitude: 4.6,
    passes: 44,
    waveform: 'sine',
    phaseMode: 'alternate', // half-lobe shift every pass
    phaseStep: Math.PI,     // in lobe-phase units
    harmonic2: 0.0,
    innerR: 0.14,
    outerR: 0.78,
    subdial: true,
    description: 'Half-lobe phase alternation produces interwoven shimmering barley grains.',
  },
  {
    id: 'flinque',
    name: 'Flinqué Sunburst',
    subtitle: 'Radiating Waves',
    lobes: 18,
    amplitude: 5.8,
    passes: 48,
    waveform: 'sine',
    phaseMode: 'aligned',
    phaseStep: 0,
    harmonic2: 0.18,
    innerR: 0.10,
    outerR: 0.80,
    subdial: false,
    description: 'In-phase radiating ripples designed to gleam beneath translucent Grand Feu enamel.',
  },
  {
    id: 'clous',
    name: 'Clous de Paris',
    subtitle: 'Hobnail Facets',
    lobes: 36,
    amplitude: 3.4,
    passes: 52,
    waveform: 'triangle',
    phaseMode: 'alternate',
    phaseStep: Math.PI,
    harmonic2: 0.0,
    innerR: 0.16,
    outerR: 0.78,
    subdial: true,
    description: 'Crisp triangular-cam alternating cuts forming miniature pyramidal facets.',
  },
  {
    id: 'vague',
    name: 'Vague de Kiri',
    subtitle: 'Drifting Ocean Wave',
    lobes: 16,
    amplitude: 6.2,
    passes: 46,
    waveform: 'sine',
    phaseMode: 'drift',
    phaseStep: 0.24,
    harmonic2: 0.12,
    innerR: 0.12,
    outerR: 0.79,
    subdial: true,
    description: 'Progressive rosette indexing twists the wave crests into gentle oceanic spirals.',
  },
  {
    id: 'basketweave',
    name: 'Paniers',
    subtitle: 'Basketweave',
    lobes: 20,
    amplitude: 4.8,
    passes: 48,
    waveform: 'sine',
    phaseMode: 'block4',
    phaseStep: Math.PI,
    harmonic2: 0.0,
    innerR: 0.14,
    outerR: 0.78,
    subdial: true,
    description: 'Four-pass blocks alternate by half a lobe, creating woven linen-basket relief.',
  },
  {
    id: 'rosace',
    name: 'Rosace Royale',
    subtitle: '12-Lobe Floral Rosette',
    lobes: 12,
    amplitude: 7.4,
    passes: 44,
    waveform: 'scallop',
    phaseMode: 'drift',
    phaseStep: 0.14,
    harmonic2: 0.28,
    innerR: 0.11,
    outerR: 0.80,
    subdial: false,
    description: 'Deep twelve-lobe brass rosette with second-harmonic petals and subtle spiral twist.',
  },
];

export const FINISHES = [
  {
    id: 'silver',
    name: 'Silvered Breguet',
    base: '#dcd9d0',
    baseDark: '#b2afa5',
    grooveDark: '#69665e',
    grooveLight: '#ffffff',
    chapterBg: '#e8e5dc',
    ink: '#1a2230',
    handColor: '#1b4785',
    handHighlight: '#6ba4f0',
    enamelTint: null,
    caseRim: '#d4c8ae',
    caseRimDark: '#8c7d62',
  },
  {
    id: 'sapphire',
    name: 'Grand Feu Sapphire',
    base: '#193b6b',
    baseDark: '#0d2242',
    grooveDark: '#08152b',
    grooveLight: '#7cc2ff',
    chapterBg: '#122c52',
    ink: '#e7dec5',
    handColor: '#e8e4d8',
    handHighlight: '#ffffff',
    enamelTint: 'rgba(22, 68, 134, 0.28)',
    caseRim: '#d8d8dc',
    caseRimDark: '#7a808a',
  },
  {
    id: 'salmon',
    name: 'Salmon Guilloché',
    base: '#dba182',
    baseDark: '#b27557',
    grooveDark: '#6b3f2b',
    grooveLight: '#ffe6d6',
    chapterBg: '#e6b295',
    ink: '#1c2432',
    handColor: '#183f78',
    handHighlight: '#659ee8',
    enamelTint: null,
    caseRim: '#d9c9b4',
    caseRimDark: '#8a7a68',
  },
  {
    id: 'champagne',
    name: 'Champagne Gold',
    base: '#dfc385',
    baseDark: '#b39554',
    grooveDark: '#6b5524',
    grooveLight: '#fff8d9',
    chapterBg: '#ebd29b',
    ink: '#1c1812',
    handColor: '#172948',
    handHighlight: '#5579b8',
    enamelTint: null,
    caseRim: '#e0be70',
    caseRimDark: '#8c6e2e',
  },
  {
    id: 'emerald',
    name: 'Emerald Flinqué',
    base: '#1a4c3e',
    baseDark: '#0d2d24',
    grooveDark: '#061a14',
    grooveLight: '#85e3c2',
    chapterBg: '#133a2f',
    ink: '#e8d7a8',
    handColor: '#e8c87a',
    handHighlight: '#fff4c8',
    enamelTint: 'rgba(18, 86, 66, 0.26)',
    caseRim: '#dfc074',
    caseRimDark: '#866b2d',
  },
];

export const ROMAN_NUMERALS = [
  'XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'
];

/**
 * Evaluate the brass rosette cam waveform at lobe-angle u (radians).
 * Returns value in [-1, 1].
 */
export function evalWaveform(waveform, u, harmonic2 = 0) {
  let v = 0;
  if (waveform === 'triangle') {
    const t = ((u / (2 * Math.PI)) % 1 + 1) % 1;
    v = t < 0.25 ? 4 * t : t < 0.75 ? 2 - 4 * t : 4 * t - 4;
  } else if (waveform === 'scallop') {
    // Rounded petal arch: 2*|sin(u/2)| - 1
    v = 2 * Math.abs(Math.sin(u * 0.5)) - 1;
  } else {
    // Smooth sine
    v = Math.sin(u);
  }
  if (harmonic2 > 0) {
    v = (v + harmonic2 * Math.sin(2 * u)) / (1 + harmonic2);
  }
  return v;
}

/**
 * Compute phase offset (in lobe-angle radians) for pass index k.
 */
export function passPhase(pattern, k) {
  if (pattern.phaseMode === 'alternate') {
    return (k % 2) * pattern.phaseStep;
  }
  if (pattern.phaseMode === 'drift') {
    return k * pattern.phaseStep;
  }
  if (pattern.phaseMode === 'block4') {
    return (Math.floor(k / 4) % 2) * pattern.phaseStep;
  }
  return 0;
}

/**
 * Evaluate polar radius of pass k at dial angle theta (radians).
 * dialRadius is pixel radius of the full dial (e.g. 280).
 */
export function evalPassRadius(params, k, theta, dialRadius) {
  const {
    lobes,
    amplitude,
    passes,
    waveform,
    harmonic2 = 0,
    innerR = 0.14,
    outerR = 0.78,
  } = params;

  const t = passes > 1 ? k / (passes - 1) : 0;
  const baseR = (innerR + t * (outerR - innerR)) * dialRadius;
  // Smooth radial amplitude taper near the center arbor so grooves never self-intersect tightly
  const taper = 0.28 + 0.72 * Math.pow(t, 0.55);
  const ampPx = amplitude * taper * (dialRadius / 280);
  const phi = passPhase(params, k);
  const u = lobes * theta + phi;
  const wave = evalWaveform(waveform, u, harmonic2);
  return baseR + ampPx * wave;
}

/**
 * Generate sampled points + local groove tangent angles for pass k.
 * Returns array of { x, y, r, theta, nx, ny } in dial-centered coordinates.
 */
export function samplePass(params, k, dialRadius, segments = 360) {
  const pts = new Array(segments + 1);
  const dTheta = (Math.PI * 2) / segments;
  for (let i = 0; i <= segments; i++) {
    const theta = i * dTheta;
    const r = evalPassRadius(params, k, theta, dialRadius);
    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta);
    pts[i] = { x, y, r, theta, nx: 0, ny: 0 };
  }
  // Compute outward unit normal of each groove segment for anisotropic specular shading
  for (let i = 0; i < segments; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    // Normal perpendicular to tangent
    p0.nx = dy / len;
    p0.ny = -dx / len;
  }
  pts[segments].nx = pts[0].nx;
  pts[segments].ny = pts[0].ny;
  return pts;
}

/**
 * Anisotropic specular highlight intensity [0, 1] for a V-groove with unit normal (nx, ny)
 * illuminated by a raking lamp from direction (lx, ly) (unit vector).
 */
export function grooveHighlight(nx, ny, lx, ly) {
  const dot = nx * lx + ny * ly;
  // Two-sided V-groove catches light on whichever wall faces the lamp
  const spec = Math.pow(Math.abs(dot), 2.4);
  return Math.max(0, Math.min(1, spec));
}

/**
 * Evaluate the physical brass Rosette Cam outline (for the live cam viewer inset).
 * Returns array of { x, y } points normalized to camRadius.
 */
export function sampleRosetteCam(params, camRadius, camRotation = 0, segments = 240) {
  const pts = [];
  const amp = Math.min(camRadius * 0.16, params.amplitude * 1.45);
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const u = params.lobes * (theta - camRotation);
    const r = camRadius * 0.82 + amp * evalWaveform(params.waveform, u, params.harmonic2 || 0);
    pts.push({
      x: r * Math.cos(theta),
      y: r * Math.sin(theta),
    });
  }
  return pts;
}

/**
 * Compute watch hand angles (in radians, 0 = 12 o'clock, clockwise positive)
 * for either classic watchmaker's 10:10:36 symmetry or live local time.
 */
export function getWatchHandAngles(mode = '1010', date = new Date()) {
  let h, m, s;
  if (mode === 'live') {
    h = date.getHours() % 12;
    m = date.getMinutes();
    s = date.getSeconds() + date.getMilliseconds() / 1000;
  } else {
    h = 10;
    m = 10;
    s = 36;
  }
  return {
    hour: ((h + m / 60) / 12) * Math.PI * 2,
    minute: ((m + s / 60) / 60) * Math.PI * 2,
    second: (s / 60) * Math.PI * 2,
  };
}

/**
 * Compute total engraved groove path length (in mm, assuming a 36mm wristwatch dial)
 * and total facet crossings for the technical bench plaque.
 */
export function computeDialStats(params, dialDiameterMm = 36) {
  const dialR = dialDiameterMm / 2;
  let totalMm = 0;
  const segs = 180;
  for (let k = 0; k < params.passes; k++) {
    const pts = samplePass(params, k, dialR, segs);
    for (let i = 0; i < segs; i++) {
      totalMm += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    }
  }
  return {
    passes: params.passes,
    lobes: params.lobes,
    grooveLengthMm: Math.round(totalMm),
    facets: params.passes * params.lobes,
  };
}
