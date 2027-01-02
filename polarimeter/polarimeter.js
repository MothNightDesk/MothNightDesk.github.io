/**
 * polarimeter.js — Exhibit No. 63: Polarimeter & Iceland Spar Optical Bench (1808)
 * Pure ES-module wave-optics & polarization physics engine:
 *  - Exact Malus's Law (I = cos^2(theta_A - theta_P))
 *  - Exact general Jones-matrix spectral transmission through a birefringent retarder:
 *      T(lambda) = cos^2(theta_A - theta_P) - sin(2*(alpha - theta_P))*sin(2*(alpha - theta_A))*sin^2(pi*Gamma/lambda)
 *  - Spectral integration into authentic Michel-Levy interference RGB colors (0..1800 nm)
 *  - Iceland Spar (calcite) double-refraction o-ray / e-ray splitting & Malus cross-fade
 *  - Biot optical activity for chiral sucrose solutions (specific rotation [alpha]_D = +66.5 deg/(dm*g/mL))
 */

export const SPECIMENS = {
  quartz: {
    id: 'quartz',
    name: 'Quartz Mosaic',
    subtitle: 'Thin-section · Δn = 0.009',
    kind: 'quartz',
    defaultGammaNm: 680,
    birefringence: 0.009,
    description: 'Interlocking hexagonal quartz grains with distinct crystal axes glowing in 1st & 2nd-order Michel-Lévy interference hues.',
  },
  calcite: {
    id: 'calcite',
    name: 'Iceland Spar',
    subtitle: 'Calcite · double refraction',
    kind: 'calcite',
    defaultGammaNm: 920,
    birefringence: 0.172,
    description: 'Cleaved calcite rhomb splitting light into orthogonally polarized Ordinary (o) and Extraordinary (e) images.',
  },
  mica: {
    id: 'mica',
    name: 'Mica Wedge',
    subtitle: 'Michel-Lévy · 0–1650 nm',
    kind: 'mica',
    defaultGammaNm: 1100,
    birefringence: 0.038,
    description: 'Cleaved muscovite quartz wedge sweeping smoothly across Orders I, II, and III of the Michel-Lévy color chart.',
  },
  photoelastic: {
    id: 'photoelastic',
    name: 'Strained Glass',
    subtitle: 'Brewster 1816 · stress bands',
    kind: 'photoelastic',
    defaultGammaNm: 840,
    birefringence: 0.014,
    description: 'Annealed crown-glass arch compressed by a brass screw, revealing rainbow photoelastic stress isochromatics.',
  },
  gypsum: {
    id: 'gypsum',
    name: 'Selenite 530 nm',
    subtitle: 'First-order sensitive tint',
    kind: 'gypsum',
    defaultGammaNm: 530,
    birefringence: 0.009,
    description: 'Classic 530 nm full-wave selenite plate producing vivid First-Order Magenta under crossed Nicols and Cyan when parallel.',
  },
  sucrose: {
    id: 'sucrose',
    name: 'Sucrose Tube',
    subtitle: 'Biot optical rotation',
    kind: 'sucrose',
    defaultGammaNm: 0,
    birefringence: 0,
    description: 'Chiral cane-sugar solution rotating the plane of polarization proportionally to concentration × tube length (+66.5°).',
  },
};

export function degToRad(d) {
  return (d * Math.PI) / 180;
}

/**
 * Exact Malus's Law transmission for two ideal polarizers (no retarder).
 */
export function malusTransmission(polDeg, anaDeg) {
  const c = Math.cos(degToRad(anaDeg - polDeg));
  return c * c;
}

/**
 * Exact monochromatic Jones-calculus intensity transmission for a linear retarder
 * of retardation gammaNm (nm) oriented at stageDeg between polarizer (polDeg) and analyzer (anaDeg).
 */
export function retarderTransmission(lambdaNm, gammaNm, polDeg, anaDeg, stageDeg) {
  const dPA = degToRad(anaDeg - polDeg);
  const aP = degToRad(stageDeg - polDeg);
  const aA = degToRad(stageDeg - anaDeg);
  const c = Math.cos(dPA);
  const sPhase = Math.sin((Math.PI * gammaNm) / lambdaNm);
  const val = c * c - Math.sin(2 * aP) * Math.sin(2 * aA) * sPhase * sPhase;
  return Math.max(0, Math.min(1, val));
}

/**
 * Biot optical rotation angle in degrees for aqueous sucrose:
 *   theta = [alpha]_D(lambda) * concentration(g/mL) * length(dm)
 * With Drude-like rotatory dispersion (~(589/lambda)^2).
 */
export function sucroseRotationDeg(lambdaNm, concGml = 0.35, lengthDm = 2.0) {
  const alphaD = 66.5; // deg / (dm * g/mL) at 589 nm
  const disp = Math.pow(589.3 / lambdaNm, 1.95);
  return alphaD * concGml * lengthDm * disp;
}

// 15-band visible spectrum (400..680 nm) with D65-balanced RGB tristimulus weights
const SPECTRAL_BANDS = [
  { nm: 410, r: 0.14, g: 0.01, b: 0.58 },
  { nm: 430, r: 0.18, g: 0.04, b: 0.92 },
  { nm: 450, r: 0.08, g: 0.14, b: 1.00 },
  { nm: 470, r: 0.01, g: 0.36, b: 0.90 },
  { nm: 490, r: 0.00, g: 0.68, b: 0.54 },
  { nm: 510, r: 0.02, g: 0.92, b: 0.22 },
  { nm: 530, r: 0.16, g: 1.00, b: 0.06 },
  { nm: 550, r: 0.44, g: 0.96, b: 0.01 },
  { nm: 570, r: 0.78, g: 0.84, b: 0.00 },
  { nm: 590, r: 1.00, g: 0.60, b: 0.00 },
  { nm: 610, r: 1.00, g: 0.34, b: 0.00 },
  { nm: 630, r: 0.88, g: 0.14, b: 0.00 },
  { nm: 650, r: 0.64, g: 0.04, b: 0.00 },
  { nm: 670, r: 0.36, g: 0.01, b: 0.00 },
];

const NORM_R = SPECTRAL_BANDS.reduce((s, b) => s + b.r, 0);
const NORM_G = SPECTRAL_BANDS.reduce((s, b) => s + b.g, 0);
const NORM_B = SPECTRAL_BANDS.reduce((s, b) => s + b.b, 0);

/**
 * Integrate spectral transmission into sRGB [0..255] Michel-Levy interference color.
 */
export function interferenceRGB(gammaNm, polDeg, anaDeg, stageDeg) {
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < SPECTRAL_BANDS.length; i++) {
    const band = SPECTRAL_BANDS[i];
    const t = retarderTransmission(band.nm, gammaNm, polDeg, anaDeg, stageDeg);
    r += t * band.r;
    g += t * band.g;
    b += t * band.b;
  }
  const exposure = 1.88;
  r = Math.pow(Math.max(0, Math.min(1, (r / NORM_R) * exposure)), 0.72);
  g = Math.pow(Math.max(0, Math.min(1, (g / NORM_G) * exposure)), 0.72);
  b = Math.pow(Math.max(0, Math.min(1, (b / NORM_B) * exposure)), 0.72);
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

/**
 * Integrate spectral transmission through chiral sucrose tube into sRGB [0..255].
 */
export function sucroseRGB(concGml, polDeg, anaDeg, lengthDm = 2.0) {
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < SPECTRAL_BANDS.length; i++) {
    const band = SPECTRAL_BANDS[i];
    const rot = sucroseRotationDeg(band.nm, concGml, lengthDm);
    const t = malusTransmission(polDeg + rot, anaDeg);
    r += t * band.r;
    g += t * band.g;
    b += t * band.b;
  }
  const exposure = 1.55;
  r = Math.pow(Math.max(0, Math.min(1, (r / NORM_R) * exposure)), 0.72);
  g = Math.pow(Math.max(0, Math.min(1, (g / NORM_G) * exposure)), 0.72);
  b = Math.pow(Math.max(0, Math.min(1, (b / NORM_B) * exposure)), 0.72);
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

/**
 * Compute Iceland Spar o-ray and e-ray relative intensities for analyzer angle anaDeg
 * relative to crystal optic-axis projection stageDeg.
 */
export function calciteRayIntensities(anaDeg, stageDeg) {
  const rel = degToRad(anaDeg - stageDeg);
  const io = Math.cos(rel) * Math.cos(rel);
  const ie = Math.sin(rel) * Math.sin(rel);
  return { io, ie };
}

export class PolarimeterBench {
  constructor(opts = {}) {
    this.polDeg = opts.polDeg ?? 0;
    this.anaDeg = opts.anaDeg ?? 90; // crossed Nicols by default
    this.stageDeg = opts.stageDeg ?? 45; // 45° gives maximum birefringence brilliance
    this.specimenId = opts.specimenId ?? 'quartz';
    this.retardationNm = opts.retardationNm ?? SPECIMENS.quartz.defaultGammaNm;
    this.sucroseConc = opts.sucroseConc ?? 0.35; // g/mL
    this.autoRotateStage = false;
  }

  selectSpecimen(id) {
    if (!SPECIMENS[id]) return;
    this.specimenId = id;
    if (SPECIMENS[id].defaultGammaNm > 0) {
      this.retardationNm = SPECIMENS[id].defaultGammaNm;
    }
  }

  setCrossedNicols() {
    this.anaDeg = (this.polDeg + 90) % 360;
  }

  setParallelNicols() {
    this.anaDeg = this.polDeg % 360;
  }

  get malusIntensity() {
    return malusTransmission(this.polDeg, this.anaDeg);
  }

  get interferenceOrder() {
    return this.retardationNm / 550.0;
  }

  get sampleColor() {
    if (this.specimenId === 'sucrose') {
      return sucroseRGB(this.sucroseConc, this.polDeg, this.anaDeg);
    }
    return interferenceRGB(this.retardationNm, this.polDeg, this.anaDeg, this.stageDeg);
  }

  step(dt) {
    if (this.autoRotateStage) {
      this.stageDeg = (this.stageDeg + 22 * dt) % 360;
    }
  }
}
