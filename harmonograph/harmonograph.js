/**
 * Harmonograph — Pure Victorian Blackburn & Tisley Pendulum Physics Engine
 *
 * Models a 3-pendulum (4-oscillator) damped mechanical harmonograph:
 *   x(t) = A1 * exp(-d1*t) * sin(2π * f1 * t + p1) + A2 * exp(-d2*t) * sin(2π * f2 * t + p2)
 *   y(t) = A3 * exp(-d3*t) * sin(2π * f3 * t + p3) + A4 * exp(-d4*t) * sin(2π * f4 * t + p4)
 *
 * Oscillators 1 & 3 are the primary lateral (X) and transverse (Y) pendulums.
 * Oscillators 2 & 4 form the secondary / rotary-table elliptical pendulum (when rotaryAmp > 0).
 *
 * Zero DOM dependencies — runs identically in Node.js verification and browser.
 */

export const TWO_PI = Math.PI * 2;

export const JUST_INTERVALS = [
  { id: '1:1', name: 'Unison',        num: 1, den: 1, ratio: 1.0,     cents: 0 },
  { id: '2:1', name: 'Octave',        num: 2, den: 1, ratio: 2.0,     cents: 1200 },
  { id: '3:2', name: 'Perfect Fifth', num: 3, den: 2, ratio: 1.5,     cents: 701.96 },
  { id: '4:3', name: 'Perfect Fourth',num: 4, den: 3, ratio: 4 / 3,   cents: 498.04 },
  { id: '5:4', name: 'Major Third',   num: 5, den: 4, ratio: 1.25,    cents: 386.31 },
  { id: '6:5', name: 'Minor Third',   num: 6, den: 5, ratio: 1.2,     cents: 315.64 },
  { id: '5:3', name: 'Major Sixth',   num: 5, den: 3, ratio: 5 / 3,   cents: 884.36 },
  { id: '7:5', name: 'Septimal Tritone', num: 7, den: 5, ratio: 1.4,  cents: 582.51 },
  { id: '3:1', name: 'Twelfth',       num: 3, den: 1, ratio: 3.0,     cents: 1901.96 }
];

export const PAPER_FINISHES = {
  cream: {
    id: 'cream',
    name: 'Cream Rag',
    bg: '#f4ecd8',
    bgEdge: '#e6d8ba',
    grid: 'rgba(92, 74, 48, 0.11)',
    border: '#7a5c32',
    text: '#2d2214',
    subtext: '#6d5638',
    defaultInk: 'sepia'
  },
  parchment: {
    id: 'parchment',
    name: 'Warm Parchment',
    bg: '#efe0be',
    bgEdge: '#dbc496',
    grid: 'rgba(98, 68, 36, 0.13)',
    border: '#6e4c23',
    text: '#2a1d0f',
    subtext: '#694a27',
    defaultInk: 'vermilion'
  },
  cyanotype: {
    id: 'cyanotype',
    name: 'Prussian Blueprint',
    bg: '#132a46',
    bgEdge: '#0b1b30',
    grid: 'rgba(182, 218, 250, 0.13)',
    border: '#7fb3de',
    text: '#e8f3ff',
    subtext: '#9ec2e2',
    defaultInk: 'silver'
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Folio',
    bg: '#121318',
    bgEdge: '#090a0d',
    grid: 'rgba(229, 184, 105, 0.10)',
    border: '#c99c4e',
    text: '#f5e7c9',
    subtext: '#b69c6d',
    defaultInk: 'gold'
  }
};

export const INK_PALETTES = {
  sepia: {
    id: 'sepia',
    name: 'Iron-Gall Sepia',
    stops: ['#2a1a0e', '#583318', '#8d5524', '#c18542']
  },
  indigo: {
    id: 'indigo',
    name: 'Prussian Indigo',
    stops: ['#0d2042', '#1d4078', '#3367a8', '#689ad2']
  },
  vermilion: {
    id: 'vermilion',
    name: 'Cinnabar Vermilion',
    stops: ['#5e1410', '#9c251c', '#cc4425', '#e48341']
  },
  verdigris: {
    id: 'verdigris',
    name: 'Copper Verdigris',
    stops: ['#0d3632', '#1a6159', '#319084', '#72c4b4']
  },
  gold: {
    id: 'gold',
    name: 'Burnished Gold-Leaf',
    stops: ['#f7dc92', '#e5b869', '#c48d3a', '#8c5c1d']
  },
  silver: {
    id: 'silver',
    name: 'Chalk & Silverpoint',
    stops: ['#f4f9ff', '#cde3fa', '#92bfe8', '#5b92c7']
  },
  spectrum: {
    id: 'spectrum',
    name: 'Prism Phase-Shift',
    stops: ['#d95f43', '#e5b869', '#4eb09b', '#4d82c4', '#9c6bb8']
  }
};

export const PRESETS = [
  {
    id: 'cape-kiri-fifth',
    name: 'Cape Kiri Fifth (3:2)',
    subtitle: 'Just Perfect Fifth with 0.004 Hz drift · Braided torus',
    f1: 2.0,
    f2: 2.0,
    f3: 3.004,
    f4: 3.0,
    a1: 0.78,
    a2: 0.22,
    a3: 0.78,
    a4: 0.22,
    p1: 0.0,
    p2: Math.PI / 2,
    p3: Math.PI / 2,
    p4: 0.0,
    damping: 0.018,
    rotaryAmp: 0.22,
    rotaryFreq: 2.0,
    ratioLabel: '3 : 2',
    detuneHz: 0.004,
    paper: 'cream',
    ink: 'indigo',
    duration: 72
  },
  {
    id: 'cathedral-octave',
    name: 'Cathedral Octave (2:1)',
    subtitle: 'Rotary double-pendulum · Luminous winged ribbon',
    f1: 1.0,
    f2: 1.003,
    f3: 2.005,
    f4: 1.003,
    a1: 0.68,
    a2: 0.32,
    a3: 0.68,
    a4: 0.32,
    p1: 0.0,
    p2: Math.PI / 2,
    p3: Math.PI / 4,
    p4: 0.0,
    damping: 0.016,
    rotaryAmp: 0.32,
    rotaryFreq: 1.003,
    ratioLabel: '2 : 1',
    detuneHz: 0.005,
    paper: 'obsidian',
    ink: 'gold',
    duration: 78
  },
  {
    id: 'just-major-third',
    name: 'Baroque Major Third (5:4)',
    subtitle: 'Five-fold woven floral knot in vermilion on parchment',
    f1: 4.0,
    f2: 1.0,
    f3: 5.006,
    f4: 1.0,
    a1: 0.86,
    a2: 0.14,
    a3: 0.86,
    a4: 0.14,
    p1: 0.0,
    p2: Math.PI / 2,
    p3: Math.PI / 3,
    p4: 0.0,
    damping: 0.019,
    rotaryAmp: 0.14,
    rotaryFreq: 1.0,
    ratioLabel: '5 : 4',
    detuneHz: 0.006,
    paper: 'parchment',
    ink: 'vermilion',
    duration: 68
  },
  {
    id: 'silver-fourth',
    name: 'Silver Fourth (4:3)',
    subtitle: 'Architectural lattice on Prussian cyanotype blueprint',
    f1: 3.0,
    f2: 1.5,
    f3: 4.005,
    f4: 1.5,
    a1: 0.82,
    a2: 0.18,
    a3: 0.82,
    a4: 0.18,
    p1: 0.0,
    p2: Math.PI / 2,
    p3: Math.PI / 2,
    p4: 0.0,
    damping: 0.017,
    rotaryAmp: 0.18,
    rotaryFreq: 1.5,
    ratioLabel: '4 : 3',
    detuneHz: 0.005,
    paper: 'cyanotype',
    ink: 'silver',
    duration: 74
  },
  {
    id: 'tritone-nautilus',
    name: 'Tritone Nautilus (7:5)',
    subtitle: 'Chambered-shell septimal spiral in copper verdigris',
    f1: 5.0,
    f2: 2.0,
    f3: 7.007,
    f4: 2.0,
    a1: 0.76,
    a2: 0.24,
    a3: 0.76,
    a4: 0.24,
    p1: 0.15,
    p2: Math.PI / 2,
    p3: Math.PI / 2,
    p4: 0.0,
    damping: 0.020,
    rotaryAmp: 0.24,
    rotaryFreq: 2.0,
    ratioLabel: '7 : 5',
    detuneHz: 0.007,
    paper: 'cream',
    ink: 'verdigris',
    duration: 66
  },
  {
    id: 'triple-lotus',
    name: 'Triple-Pendulum Lotus (3:1)',
    subtitle: 'Full rotary-table rosette with prism phase-shift ink',
    f1: 1.0,
    f2: 3.004,
    f3: 3.004,
    f4: 1.0,
    a1: 0.56,
    a2: 0.44,
    a3: 0.56,
    a4: 0.44,
    p1: 0.0,
    p2: Math.PI / 2,
    p3: Math.PI / 2,
    p4: 0.0,
    damping: 0.015,
    rotaryAmp: 0.44,
    rotaryFreq: 3.004,
    ratioLabel: '3 : 1',
    detuneHz: 0.004,
    paper: 'obsidian',
    ink: 'spectrum',
    duration: 82
  }
];

/**
 * Create a clean, normalized parameter object from a preset or custom config.
 */
export function createParams(overrides = {}) {
  const base = PRESETS[0];
  return {
    f1: overrides.f1 ?? base.f1,
    f2: overrides.f2 ?? base.f2,
    f3: overrides.f3 ?? base.f3,
    f4: overrides.f4 ?? base.f4,
    a1: overrides.a1 ?? base.a1,
    a2: overrides.a2 ?? base.a2,
    a3: overrides.a3 ?? base.a3,
    a4: overrides.a4 ?? base.a4,
    p1: overrides.p1 ?? base.p1,
    p2: overrides.p2 ?? base.p2,
    p3: overrides.p3 ?? base.p3,
    p4: overrides.p4 ?? base.p4,
    d1: overrides.d1 ?? overrides.damping ?? base.damping,
    d2: overrides.d2 ?? overrides.damping ?? base.damping,
    d3: overrides.d3 ?? overrides.damping ?? base.damping,
    d4: overrides.d4 ?? overrides.damping ?? base.damping,
    damping: overrides.damping ?? base.damping,
    rotaryAmp: overrides.rotaryAmp ?? base.rotaryAmp,
    rotaryFreq: overrides.rotaryFreq ?? base.rotaryFreq,
    detuneHz: overrides.detuneHz ?? base.detuneHz,
    ratioLabel: overrides.ratioLabel ?? base.ratioLabel,
    paper: overrides.paper ?? base.paper,
    ink: overrides.ink ?? base.ink,
    duration: overrides.duration ?? base.duration
  };
}

/**
 * Evaluate exact harmonograph pen position (x, y) in normalized [-1, 1] space
 * plus individual pendulum states for mechanical arm & gauge visualization.
 *
 * @param {object} params
 * @param {number} t - Elapsed time in seconds (>= 0)
 * @returns {{ x: number, y: number, x1: number, x2: number, y1: number, y2: number, energy: number, envelope: number }}
 */
export function evaluatePoint(params, t) {
  const time = Math.max(0, t);
  const e1 = Math.exp(-params.d1 * time);
  const e2 = Math.exp(-params.d2 * time);
  const e3 = Math.exp(-params.d3 * time);
  const e4 = Math.exp(-params.d4 * time);

  const x1 = params.a1 * e1 * Math.sin(TWO_PI * params.f1 * time + params.p1);
  const x2 = params.a2 * e2 * Math.sin(TWO_PI * params.f2 * time + params.p2);
  const y1 = params.a3 * e3 * Math.sin(TWO_PI * params.f3 * time + params.p3);
  const y2 = params.a4 * e4 * Math.sin(TWO_PI * params.f4 * time + params.p4);

  const maxX = Math.max(1e-6, Math.abs(params.a1) + Math.abs(params.a2));
  const maxY = Math.max(1e-6, Math.abs(params.a3) + Math.abs(params.a4));

  const x = (x1 + x2) / maxX;
  const y = (y1 + y2) / maxY;

  // Normalized remaining mechanical energy E(t)/E(0) = exp(-2*d*t) averaged over active oscillators
  const avgDamp = 0.25 * (params.d1 + params.d2 + params.d3 + params.d4);
  const envelope = Math.exp(-avgDamp * time);
  const energy = envelope * envelope;

  return { x, y, x1: x1 / maxX, x2: x2 / maxX, y1: y1 / maxY, y2: y2 / maxY, energy, envelope };
}

/**
 * Evaluate exact analytic velocity (vx, vy) in normalized units/sec.
 * Useful for verifying smooth arc-length sampling and subtle nib ink-flow modulation.
 */
export function evaluateVelocity(params, t) {
  const time = Math.max(0, t);
  const dOsc = (a, f, p, d) => {
    const w = TWO_PI * f;
    const th = w * time + p;
    return a * Math.exp(-d * time) * (w * Math.cos(th) - d * Math.sin(th));
  };
  const maxX = Math.max(1e-6, Math.abs(params.a1) + Math.abs(params.a2));
  const maxY = Math.max(1e-6, Math.abs(params.a3) + Math.abs(params.a4));

  const vx = (dOsc(params.a1, params.f1, params.p1, params.d1) +
              dOsc(params.a2, params.f2, params.p2, params.d2)) / maxX;
  const vy = (dOsc(params.a3, params.f3, params.p3, params.d3) +
              dOsc(params.a4, params.f4, params.p4, params.d4)) / maxY;
  return { vx, vy, speed: Math.hypot(vx, vy) };
}

/**
 * Sample a full trajectory from t0 to t1 at fixed step dt.
 * Guarantees crisp polygonal fidelity even at high harmonic ratios (up to 7:5).
 */
export function sampleTrajectory(params, t0, t1, dt = 0.004) {
  const pts = [];
  const step = Math.max(0.0005, dt);
  const count = Math.max(1, Math.ceil((t1 - t0) / step));
  for (let i = 0; i <= count; i++) {
    const t = Math.min(t1, t0 + i * step);
    const p = evaluatePoint(params, t);
    pts.push({ t, x: p.x, y: p.y, envelope: p.envelope });
  }
  return pts;
}

/**
 * Compute exact total mechanical arc length over [0, duration] via Simpson/trapezoid sum.
 */
export function computeArcLength(params, duration = 60, dt = 0.005) {
  const pts = sampleTrajectory(params, 0, duration, dt);
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

/**
 * Compute half-life of amplitude (seconds until envelope reaches 0.5)
 * and energy half-life (seconds until E(t)/E(0) reaches 0.5).
 */
export function computeDecayStats(params) {
  const d = Math.max(1e-6, 0.25 * (params.d1 + params.d2 + params.d3 + params.d4));
  return {
    amplitudeHalfLifeSec: Math.LN2 / d,
    energyHalfLifeSec: Math.LN2 / (2 * d),
    timeToTenPercentSec: Math.log(10) / d
  };
}

/**
 * Convert a musical frequency ratio (fY / fX) into exact acoustic cents
 * and identify the closest Just Intonation interval.
 */
export function describeInterval(fX, fY) {
  const rawRatio = fY / Math.max(1e-6, fX);
  const normRatio = rawRatio >= 1 ? rawRatio : 1 / rawRatio;
  const cents = 1200 * Math.log2(normRatio);

  let best = JUST_INTERVALS[0];
  let bestDiff = Infinity;
  for (const iv of JUST_INTERVALS) {
    const diff = Math.abs(cents - iv.cents);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = iv;
    }
  }
  const detuneCents = cents - best.cents;
  return {
    rawRatio,
    normRatio,
    cents,
    nearestInterval: best,
    detuneCents
  };
}

/**
 * Compute planar 2-bar brass linkage kinematics for the drawing arm.
 * Two brass rods connect the X-pendulum gimbal (top) and Y-pendulum gimbal (left)
 * to the glass dip-pen nib at (penX, penY) on the paper.
 *
 * @param {number} penX - Pen X in canvas coordinates
 * @param {number} penY - Pen Y in canvas coordinates
 * @param {number} pivotTopX - Top gimbal anchor X
 * @param {number} pivotTopY - Top gimbal anchor Y
 * @param {number} pivotLeftX - Left gimbal anchor X
 * @param {number} pivotLeftY - Left gimbal anchor Y
 */
export function computeLinkageGeometry(penX, penY, pivotTopX, pivotTopY, pivotLeftX, pivotLeftY) {
  const dxTop = penX - pivotTopX;
  const dyTop = penY - pivotTopY;
  const angleTop = Math.atan2(dyTop, dxTop);
  const lenTop = Math.hypot(dxTop, dyTop);

  const dxLeft = penX - pivotLeftX;
  const dyLeft = penY - pivotLeftY;
  const angleLeft = Math.atan2(dyLeft, dxLeft);
  const lenLeft = Math.hypot(dxLeft, dyLeft);

  // Counterweight extension behind each gimbal
  const cwTopX = pivotTopX - Math.cos(angleTop) * 44;
  const cwTopY = pivotTopY - Math.sin(angleTop) * 44;
  const cwLeftX = pivotLeftX - Math.cos(angleLeft) * 44;
  const cwLeftY = pivotLeftY - Math.sin(angleLeft) * 44;

  return {
    penX, penY,
    pivotTopX, pivotTopY, angleTop, lenTop, cwTopX, cwTopY,
    pivotLeftX, pivotLeftY, angleLeft, lenLeft, cwLeftX, cwLeftY
  };
}

/**
 * Interpolate a hex color along an ink palette's multi-stop gradient at u in [0, 1].
 */
export function sampleInkColor(inkId, u) {
  const pal = INK_PALETTES[inkId] || INK_PALETTES.sepia;
  const stops = pal.stops;
  const clamped = Math.max(0, Math.min(1, u));
  const scaled = clamped * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;

  const parseHex = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
  const c0 = parseHex(stops[idx]);
  const c1 = parseHex(stops[idx + 1]);
  const r = Math.round(c0[0] + (c1[0] - c0[0]) * frac);
  const g = Math.round(c0[1] + (c1[1] - c0[1]) * frac);
  const b = Math.round(c0[2] + (c1[2] - c0[2]) * frac);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Apply an interval ratio (num:den) + detune + phase + rotary amplitude + damping
 * onto a clean parameter set.
 */
export function buildParamsFromControls({
  num = 3,
  den = 2,
  detuneHz = 0.004,
  phaseRad = Math.PI / 2,
  damping = 0.018,
  rotaryAmp = 0.22,
  paper = 'cream',
  ink = 'indigo',
  duration = 72
} = {}) {
  const rAmp = Math.max(0, Math.min(0.55, rotaryAmp));
  const mainAmp = 1 - rAmp;
  const f1 = den;
  const f3 = num + detuneHz;
  const rotFreq = Math.max(1, den);
  return createParams({
    f1,
    f2: rotFreq,
    f3,
    f4: rotFreq,
    a1: mainAmp,
    a2: rAmp,
    a3: mainAmp,
    a4: rAmp,
    p1: 0,
    p2: Math.PI / 2,
    p3: phaseRad,
    p4: 0,
    damping,
    d1: damping,
    d2: damping,
    d3: damping,
    d4: damping,
    rotaryAmp: rAmp,
    rotaryFreq: rotFreq,
    detuneHz,
    ratioLabel: `${num} : ${den}`,
    paper,
    ink,
    duration
  });
}
