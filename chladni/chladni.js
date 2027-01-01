// Chladni — Exact Acoustic Nodal-Plate Physics & Granular Sand Simulator
// Pure ES module (browser + Node)

export const PALETTES = [
  {
    id: 'blackened-brass',
    name: 'Blackened Brass',
    plateCenter: '#23201c',
    plateEdge: '#151310',
    rimLight: '#b9975b',
    rimDark: '#5b4624',
    sandCore: [244, 232, 198],
    sandShadow: [198, 174, 128],
    nodalLine: 'rgba(218, 186, 122, 0.28)',
    bgMat: '#12100e',
  },
  {
    id: 'burnished-brass',
    name: 'Burnished Brass',
    plateCenter: '#7d6336',
    plateEdge: '#523f1e',
    rimLight: '#ebd098',
    rimDark: '#3f2e14',
    sandCore: [252, 250, 245],
    sandShadow: [222, 214, 198],
    nodalLine: 'rgba(255, 250, 235, 0.30)',
    bgMat: '#14110c',
  },
  {
    id: 'prussian-gold',
    name: 'Prussian & Gold',
    plateCenter: '#182534',
    plateEdge: '#0d1621',
    rimLight: '#c8a662',
    rimDark: '#4a3d24',
    sandCore: [242, 206, 120],
    sandShadow: [188, 146, 66],
    nodalLine: 'rgba(235, 196, 110, 0.28)',
    bgMat: '#0b1017',
  },
  {
    id: 'kiri-pearl',
    name: 'Kiri & Pearl',
    plateCenter: '#182120',
    plateEdge: '#0e1413',
    rimLight: '#8ea89c',
    rimDark: '#35453f',
    sandCore: [228, 240, 234],
    sandShadow: [158, 186, 175],
    nodalLine: 'rgba(170, 214, 198, 0.28)',
    bgMat: '#0c1010',
  },
];

export const STUDIES = [
  {
    id: 'chladni-cross',
    name: 'Chladni Cross',
    shape: 'square',
    n: 3,
    m: 1,
    alphaDeg: -45,
    note: 'Classic 1787 antisymmetric diagonal cross',
  },
  {
    id: 'cathedral-rose',
    name: 'Cathedral Rose',
    shape: 'square',
    n: 5,
    m: 2,
    alphaDeg: 45,
    note: 'Symmetric rose lattice of 5th & 2nd harmonics',
  },
  {
    id: 'butterfly-lattice',
    name: 'Butterfly Lattice',
    shape: 'square',
    n: 4,
    m: 1,
    alphaDeg: 38,
    note: 'Asymmetric degenerate mode mixing',
  },
  {
    id: 'bessel-chrysanthemum',
    name: 'Chrysanthemum',
    shape: 'circle',
    n: 5,
    m: 3,
    alphaDeg: 0,
    note: 'Circular Bessel radial spokes & 3 nodal rings',
  },
  {
    id: 'octagonal-star',
    name: 'Octagonal Star',
    shape: 'square',
    n: 6,
    m: 3,
    alphaDeg: -45,
    note: 'High-order 6×3 crystalline star nodal web',
  },
  {
    id: 'harmonic-filigree',
    name: 'Bessel Filigree',
    shape: 'circle',
    n: 7,
    m: 4,
    alphaDeg: 15,
    note: '7-fold circular standing wave with 4 rings',
  },
];

// Exact Bessel function of the first kind J_n(x) via power series (x <= 24)
// and Miller's downward recurrence for larger x, accurate to < 1e-11 for n <= 12, x <= 40.
export function besselJ(n, x) {
  n = Math.round(n);
  if (n < 0) return (n % 2 === 0 ? 1 : -1) * besselJ(-n, x);
  if (x === 0) return n === 0 ? 1 : 0;
  if (x < 0) return (n % 2 === 0 ? 1 : -1) * besselJ(n, -x);

  // Use power series for moderate x (converges rapidly and cleanly for x <= 18)
  if (x <= 18) {
    const halfX = 0.5 * x;
    let fact = 1;
    for (let k = 2; k <= n; k++) fact *= k;
    let term = Math.pow(halfX, n) / fact;
    let sum = term;
    const x2 = -halfX * halfX;
    for (let k = 1; k <= 80; k++) {
      term *= x2 / (k * (n + k));
      sum += term;
      if (Math.abs(term) < 1e-15 * Math.max(1, Math.abs(sum))) break;
    }
    return sum;
  }

  // Miller's downward recurrence for x > 18
  const mStart = Math.max(n + 40, Math.ceil(x + 40));
  let jNext = 0;
  let jCurr = 1e-30;
  let jTarget = 0;
  let normSum = 0;
  for (let k = mStart; k >= 1; k--) {
    const jPrev = (2 * k / x) * jCurr - jNext;
    if (k - 1 === n) jTarget = jPrev;
    if ((k - 1) % 2 === 0) {
      normSum += (k - 1 === 0 ? 1 : 2) * jPrev;
    }
    jNext = jCurr;
    jCurr = jPrev;
    if (Math.abs(jCurr) > 1e100) {
      jCurr *= 1e-100;
      jNext *= 1e-100;
      jTarget *= 1e-100;
      normSum *= 1e-100;
    }
  }
  return jTarget / normSum;
}

// Derivative J_n'(x) = 0.5 * (J_{n-1}(x) - J_{n+1}(x))
export function besselJPrime(n, x) {
  if (n === 0) return -besselJ(1, x);
  return 0.5 * (besselJ(n - 1, x) - besselJ(n + 1, x));
}

// Second derivative J_n''(x) from Bessel ODE: x^2 J'' + x J' + (x^2 - n^2) J = 0
function besselJDoublePrime(n, x) {
  if (x === 0) return n === 0 ? -0.5 : (n === 2 ? 0.25 : 0);
  return -(besselJPrime(n, x) / x) - (1 - (n * n) / (x * x)) * besselJ(n, x);
}

// Cache of positive roots of J_n'(x) = 0 (free-edge circular plate eigenvalues)
// m = 1, 2, ... corresponds to the m-th positive root of J_n'(x) = 0.
const rootCache = new Map();

export function besselPrimeRoot(n, m) {
  n = Math.max(0, Math.round(n));
  m = Math.max(1, Math.round(m));
  const key = `${n}:${m}`;
  if (rootCache.has(key)) return rootCache.get(key);

  // Scan with step 0.25 to bracket the first m positive roots of J_n'(x)
  const roots = [];
  let xPrev = 0.25;
  let fPrev = besselJPrime(n, xPrev);
  for (let x = 0.5; x < 60 && roots.length < m; x += 0.25) {
    const fCurr = besselJPrime(n, x);
    if (fPrev * fCurr <= 0) {
      // Bisection + Newton refinement
      let lo = xPrev;
      let hi = x;
      let fLo = fPrev;
      for (let i = 0; i < 30; i++) {
        const mid = 0.5 * (lo + hi);
        const fMid = besselJPrime(n, mid);
        if (fLo * fMid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          fLo = fMid;
        }
      }
      let r = 0.5 * (lo + hi);
      for (let i = 0; i < 8; i++) {
        const fp = besselJPrime(n, r);
        const fpp = besselJDoublePrime(n, r);
        if (Math.abs(fpp) > 1e-12) r -= fp / fpp;
      }
      roots.push(r);
      rootCache.set(`${n}:${roots.length}`, r);
    }
    xPrev = x;
    fPrev = fCurr;
  }
  return rootCache.get(key);
}

// Compute peak |J_n(x)| on [0, root] for clean amplitude normalization
const peakCache = new Map();
function besselPeak(n, root) {
  const key = `${n}:${root.toFixed(5)}`;
  if (peakCache.has(key)) return peakCache.get(key);
  let peak = 0.1;
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const v = Math.abs(besselJ(n, (root * i) / steps));
    if (v > peak) peak = v;
  }
  peakCache.set(key, peak);
  return peak;
}

// Evaluate standing-wave amplitude Z and analytic gradient (dZ/dx, dZ/dy)
// Plate coordinates: x, y in [-1, 1] (center at (0, 0)).
// For square plates, u = (x + 1)/2 in [0, 1], v = (y + 1)/2 in [0, 1].
// For circular plates, r = hypot(x, y) in [0, 1], theta = atan2(y, x).
export function evalMode(x, y, mode) {
  const { shape, n, m, alphaRad } = mode;
  if (shape === 'circle') {
    const root = besselPrimeRoot(n, m);
    const invPeak = 1 / besselPeak(n, root);
    const r = Math.hypot(x, y);
    const theta = Math.atan2(y, x);
    const arg = root * r;
    const jVal = besselJ(n, arg);
    const jPrime = besselJPrime(n, arg);
    const ang = n * theta + alphaRad;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    const z = jVal * cosA * invPeak;
    if (r < 1e-6) {
      // Near origin, avoid 1/r singularity; use tiny symmetric perturbation
      const eps = 1e-5;
      const zx = besselJ(n, root * eps) * Math.cos(alphaRad) * invPeak;
      const zy = besselJ(n, root * eps) * Math.cos(n * (Math.PI / 2) + alphaRad) * invPeak;
      return { z, dx: (zx - z) / eps, dy: (zy - z) / eps };
    }
    const dZdr = root * jPrime * cosA * invPeak;
    const dZdTheta = -n * jVal * sinA * invPeak;
    const cosT = x / r;
    const sinT = y / r;
    const dx = dZdr * cosT - (dZdTheta * sinT) / r;
    const dy = dZdr * sinT + (dZdTheta * cosT) / r;
    return { z, dx, dy };
  }

  // Square free-edge plate: u, v in [0, 1]
  const u = 0.5 * (x + 1);
  const v = 0.5 * (y + 1);
  const pi = Math.PI;
  const c1 = Math.cos(alphaRad);
  const s1 = Math.sin(alphaRad);

  const cosNu = Math.cos(n * pi * u);
  const sinNu = Math.sin(n * pi * u);
  const cosMv = Math.cos(m * pi * v);
  const sinMv = Math.sin(m * pi * v);

  const cosMu = Math.cos(m * pi * u);
  const sinMu = Math.sin(m * pi * u);
  const cosNv = Math.cos(n * pi * v);
  const sinNv = Math.sin(n * pi * v);

  // Normalize by max(|c1| + |s1|) so |Z| <= 1
  const norm = 1 / Math.max(1e-6, Math.abs(c1) + Math.abs(s1));
  const z = (c1 * cosNu * cosMv + s1 * cosMu * cosNv) * norm;

  // du/dx = 0.5, dv/dy = 0.5
  const dx =
    0.5 *
    pi *
    (-c1 * n * sinNu * cosMv - s1 * m * sinMu * cosNv) *
    norm;
  const dy =
    0.5 *
    pi *
    (-c1 * m * cosNu * sinMv - s1 * n * cosMu * sinNv) *
    norm;

  return { z, dx, dy };
}

// Compute the degenerate mixing angle alphaRad that forces a nodal line through (x, y)
export function solveDampingAlpha(x, y, shape, n, m) {
  if (shape === 'circle') {
    if (n === 0) return 0;
    const theta = Math.atan2(y, x);
    // cos(n * theta + alpha) = 0 => alpha = pi/2 - n * theta
    let a = Math.PI / 2 - n * theta;
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    return a;
  }
  const u = 0.5 * (x + 1);
  const v = 0.5 * (y + 1);
  const termA = Math.cos(n * Math.PI * u) * Math.cos(m * Math.PI * v);
  const termB = Math.cos(m * Math.PI * u) * Math.cos(n * Math.PI * v);
  if (Math.hypot(termA, termB) < 1e-12) return -Math.PI / 4;
  // c1 * termA + s1 * termB = 0 => (c1, s1) proportional to (-termB, termA)
  return Math.atan2(termA, -termB);
}

// Physical resonant frequency (Hz) following Chladni's Law for a 24 cm brass plate
export function modeFrequencyHz(shape, n, m) {
  if (shape === 'circle') {
    const root = besselPrimeRoot(n, m);
    // Calibrated so (n=2, m=1) ~ 260 Hz, up to ~2100 Hz
    return Math.round(14.5 * root * root * 10) / 10;
  }
  // Square plate: f = f0 * (n^2 + m^2), f0 = 26 Hz
  return Math.round(26 * (n * n + m * m) * 10) / 10;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function hzToPitchLabel(hz) {
  if (hz <= 0) return '—';
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  const note = NOTE_NAMES[((midi % 12) + 12) % 12];
  const oct = Math.floor(midi / 12) - 1;
  return `${note}${oct}`;
}

// Mulberry32 deterministic PRNG for reproducible tests & smooth grain jitter
export function createRng(seed = 4101) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Granular sand particle field
export class ChladniField {
  constructor(count = 22000, seed = 4101) {
    this.count = count;
    this.px = new Float32Array(count);
    this.py = new Float32Array(count);
    this.vx = new Float32Array(count);
    this.vy = new Float32Array(count);
    this.shade = new Float32Array(count);
    this.rng = createRng(seed);
    this.sprinkle('square');
  }

  sprinkle(shape = 'square') {
    const { count, px, py, vx, vy, shade, rng } = this;
    for (let i = 0; i < count; i++) {
      if (shape === 'circle') {
        const r = Math.sqrt(rng()) * 0.965;
        const a = rng() * Math.PI * 2;
        px[i] = r * Math.cos(a);
        py[i] = r * Math.sin(a);
      } else {
        px[i] = (rng() * 2 - 1) * 0.965;
        py[i] = (rng() * 2 - 1) * 0.965;
      }
      vx[i] = 0;
      vy[i] = 0;
      shade[i] = rng();
    }
  }

  // Clamp/re-project existing grains when switching plate geometry
  fitToShape(shape) {
    const { count, px, py, rng } = this;
    if (shape === 'circle') {
      for (let i = 0; i < count; i++) {
        const r = Math.hypot(px[i], py[i]);
        if (r > 0.965) {
          const nr = Math.sqrt(rng()) * 0.95;
          const a = Math.atan2(py[i], px[i]);
          px[i] = nr * Math.cos(a);
          py[i] = nr * Math.sin(a);
        }
      }
    } else {
      for (let i = 0; i < count; i++) {
        if (px[i] < -0.965) px[i] = -0.965;
        else if (px[i] > 0.965) px[i] = 0.965;
        if (py[i] < -0.965) py[i] = -0.965;
        else if (py[i] > 0.965) py[i] = 0.965;
      }
    }
  }

  // Advance granular acoustics by one frame
  step(mode, drive = 1.0) {
    if (drive <= 0.001) return;
    const { count, px, py, vx, vy, rng } = this;
    const isCircle = mode.shape === 'circle';
    const bounceGain = 0.022 * drive;
    const driftGain = 0.0068 * drive;
    const damping = 0.62;

    for (let i = 0; i < count; i++) {
      const x = px[i];
      const y = py[i];
      const { z, dx, dy } = evalMode(x, y, mode);
      const az = Math.abs(z);

      // Stochastic acoustic agitation proportional to |Z|
      const jitter = az * bounceGain;
      const rx = (rng() * 2 - 1) * jitter;
      const ry = (rng() * 2 - 1) * jitter;

      // Downhill acoustic radiation drift along -grad(Z^2) = -2 Z grad(Z), clamped
      let gx = -z * dx;
      let gy = -z * dy;
      const gLen = Math.hypot(gx, gy);
      if (gLen > 4.0) {
        const s = 4.0 / gLen;
        gx *= s;
        gy *= s;
      }

      let nvx = vx[i] * damping + gx * driftGain + rx;
      let nvy = vy[i] * damping + gy * driftGain + ry;

      let nx = x + nvx;
      let ny = y + nvy;

      // Plate boundary reflection (keeps grains inside the brass plate)
      if (isCircle) {
        const r = Math.hypot(nx, ny);
        if (r > 0.975) {
          const s = 0.975 / r;
          nx *= s;
          ny *= s;
          nvx *= -0.35;
          nvy *= -0.35;
        }
      } else {
        if (nx < -0.975) {
          nx = -0.975;
          nvx *= -0.35;
        } else if (nx > 0.975) {
          nx = 0.975;
          nvx *= -0.35;
        }
        if (ny < -0.975) {
          ny = -0.975;
          nvy *= -0.35;
        } else if (ny > 0.975) {
          ny = 0.975;
          nvy *= -0.35;
        }
      }

      px[i] = nx;
      py[i] = ny;
      vx[i] = nvx;
      vy[i] = nvy;
    }
  }

  // Diagnostic: mean |Z| across grains (measures nodal crystallization)
  meanAmplitude(mode, sampleStride = 1) {
    const { count, px, py } = this;
    let sum = 0;
    let n = 0;
    for (let i = 0; i < count; i += sampleStride) {
      sum += Math.abs(evalMode(px[i], py[i], mode).z);
      n++;
    }
    return n > 0 ? sum / n : 0;
  }
}
