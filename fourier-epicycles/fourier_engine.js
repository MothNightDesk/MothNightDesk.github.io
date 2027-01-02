// Fourier Epicycle Harmonic Synthesizer — Paris, 1822
// Exact Complex DFT, Epicycle Chain, Parseval Energy & Gibbs Overshoot Engine

export const PRESETS = {
  square: {
    id: 'square',
    name: 'Square Wave',
    mode: '1d',
    subtitle: 'Odd harmonics 1/n · Gibbs 8.95% overshoot',
    defaultHarmonics: 9,
    maxHarmonics: 40,
    samples: 256,
  },
  sawtooth: {
    id: 'sawtooth',
    name: 'Sawtooth Wave',
    mode: '1d',
    subtitle: 'All integer harmonics 1/n · bright ramp',
    defaultHarmonics: 12,
    maxHarmonics: 40,
    samples: 256,
  },
  triangle: {
    id: 'triangle',
    name: 'Triangle Wave',
    mode: '1d',
    subtitle: 'Odd harmonics 1/n² · rapid convergence',
    defaultHarmonics: 5,
    maxHarmonics: 40,
    samples: 256,
  },
  lighthouse: {
    id: 'lighthouse',
    name: 'Cape Kiri Lighthouse',
    mode: '2d',
    subtitle: 'Closed 2D complex contour z(t) = x(t) + iy(t)',
    defaultHarmonics: 28,
    maxHarmonics: 60,
    samples: 256,
  },
};

function resamplePolyline(points, nSamples) {
  // Compute cumulative arc length around closed polygon
  const cum = [0];
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    total += Math.hypot(b.re - a.re, b.im - a.im);
    cum.push(total);
  }
  const out = [];
  for (let s = 0; s < nSamples; s++) {
    const target = (s / nSamples) * total;
    let idx = 0;
    while (idx < points.length - 1 && cum[idx + 1] < target) idx++;
    const segLen = cum[idx + 1] - cum[idx];
    const t = segLen > 1e-12 ? (target - cum[idx]) / segLen : 0;
    const a = points[idx];
    const b = points[(idx + 1) % points.length];
    out.push({
      re: a.re + (b.re - a.re) * t,
      im: a.im + (b.im - a.im) * t,
    });
  }
  return out;
}

export function generateSamples(presetId, N = 256) {
  const samples = [];
  if (presetId === 'square') {
    for (let n = 0; n < N; n++) {
      const t = n / N;
      // Avoid sampling right on discontinuity so half-wave symmetry is exact
      const val = t < 0.5 ? 1.0 : -1.0;
      samples.push({ re: val, im: 0 });
    }
    return samples;
  }
  if (presetId === 'sawtooth') {
    for (let n = 0; n < N; n++) {
      const t = (n + 0.5) / N;
      const val = 1.0 - 2.0 * t; // +1 down to -1
      samples.push({ re: val, im: 0 });
    }
    return samples;
  }
  if (presetId === 'triangle') {
    for (let n = 0; n < N; n++) {
      const t = n / N;
      let val;
      if (t < 0.25) val = 4 * t;
      else if (t < 0.75) val = 2 - 4 * t;
      else val = -4 + 4 * t;
      samples.push({ re: val, im: 0 });
    }
    return samples;
  }
  if (presetId === 'lighthouse') {
    // Stylized Cape Kiri Lighthouse & headland silhouette (centered around 0)
    const poly = [
      { re: -0.95, im: 0.78 },
      { re: -0.62, im: 0.60 },
      { re: -0.34, im: 0.56 },
      { re: -0.26, im: 0.10 },
      { re: -0.19, im: -0.34 },
      { re: -0.27, im: -0.34 }, // gallery balcony left
      { re: -0.27, im: -0.41 },
      { re: -0.16, im: -0.41 },
      { re: -0.16, im: -0.64 }, // lantern room left
      { re: -0.20, im: -0.66 },
      { re: 0.00, im: -0.86 },  // cupola finial
      { re: 0.20, im: -0.66 },
      { re: 0.16, im: -0.64 },  // lantern room right
      { re: 0.16, im: -0.41 },
      { re: 0.27, im: -0.41 },  // gallery balcony right
      { re: 0.27, im: -0.34 },
      { re: 0.19, im: -0.34 },
      { re: 0.26, im: 0.10 },
      { re: 0.34, im: 0.56 },
      { re: 0.66, im: 0.62 },
      { re: 0.95, im: 0.78 },
      { re: 0.52, im: 0.84 },
      { re: 0.00, im: 0.86 },
      { re: -0.52, im: 0.84 },
    ];
    return resamplePolyline(poly, N);
  }
  throw new Error(`Unknown preset: ${presetId}`);
}

/**
 * Exact Complex DFT:
 *   c_k = (1/N) * sum_{n=0}^{N-1} z_n * exp(-i * 2*pi * k * n / N)
 * Maps k > N/2 to negative frequencies k - N so rotating arms spin both ways smoothly.
 */
export function computeComplexDFT(samples) {
  const N = samples.length;
  const coeffs = [];
  const half = Math.floor(N / 2);

  for (let rawK = 0; rawK < N; rawK++) {
    const k = rawK <= half ? rawK : rawK - N;
    let re = 0;
    let im = 0;
    const baseAngle = (-2 * Math.PI * k) / N;
    for (let n = 0; n < N; n++) {
      const phi = baseAngle * n;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const z = samples[n];
      re += z.re * c - z.im * s;
      im += z.re * s + z.im * c;
    }
    re /= N;
    im /= N;
    const amp = Math.hypot(re, im);
    const phase = Math.atan2(im, re);
    coeffs.push({ k, re, im, amp, phase });
  }
  return coeffs;
}

/**
 * For 1D real waveforms, we can represent each positive harmonic k >= 1 as a single
 * rotating epicycle of radius A_k = 2|c_k| (whose imaginary/vertical projection is
 * A_k * sin(k*theta + phi_k) or real projection A_k * cos(k*theta + phi_k)).
 * Using real-valued cosine/sine series:
 *   y(theta) = a_0 + sum_{k=1}^{M} R_k * sin(k*theta + phi_k)
 * Equivalently, complex 1D epicycle arm k contributes:
 *   x_k = R_k * cos(k*theta + phi_k), y_k = R_k * sin(k*theta + phi_k)
 * so the vertical projection y(theta) is the exact real Fourier series!
 */
export function build1DEpicycles(samples) {
  const N = samples.length;
  const half = Math.floor(N / 2);
  const dft = computeComplexDFT(samples);
  const byK = new Map();
  for (const c of dft) byK.set(c.k, c);

  const dc = byK.get(0)?.re || 0;
  const terms = [];
  for (let k = 1; k < half; k++) {
    const c = byK.get(k);
    // For real y_n = a0 + sum_{k=1} [a_k cos(k*t) + b_k sin(k*t)]
    // a_k = 2*Re(c_k), b_k = -2*Im(c_k)
    const a_k = 2 * c.re;
    const b_k = -2 * c.im;
    const amp = Math.hypot(a_k, b_k);
    // We want y_k(theta) = amp * sin(k*theta + phi) = amp*(sin(k*theta)cos(phi) + cos(k*theta)sin(phi))
    // => cos(phi) = b_k / amp, sin(phi) = a_k / amp => phi = atan2(a_k, b_k)
    const phase = Math.atan2(a_k, b_k);
    terms.push({ k, a_k, b_k, amp, phase, energy: 0.5 * amp * amp });
  }
  // Nyquist term if N is even
  if (N % 2 === 0 && byK.has(half)) {
    const c = byK.get(half);
    const amp = Math.abs(c.re);
    terms.push({ k: half, a_k: c.re, b_k: 0, amp, phase: c.re >= 0 ? Math.PI / 2 : -Math.PI / 2, energy: c.re * c.re });
  }
  // Keep non-trivial harmonics sorted by harmonic index k (so slider M adds harmonics 1..M)
  return { dc, terms, dft };
}

/**
 * Evaluate 1D epicycle chain at phase theta (radians) using the first M non-zero harmonics
 * (or harmonics k <= M). Using top-M by frequency order k = 1..M (skipping zero-amplitude
 * even harmonics for square/triangle only if requested, or keeping harmonic index k = 1..M).
 * Here we select the first M terms with amp > 1e-6 so every slider increment visibly adds a circle!
 */
export function selectActive1DTerms(terms, count) {
  const nonZero = terms.filter((t) => t.amp > 1e-4);
  return nonZero.slice(0, Math.max(1, Math.min(count, nonZero.length)));
}

export function evaluate1DEpicycles(dc, activeTerms, theta) {
  let x = 0;
  let y = dc;
  const chain = [];
  for (const term of activeTerms) {
    const angle = term.k * theta + term.phase;
    const nx = x + term.amp * Math.cos(angle);
    const ny = y + term.amp * Math.sin(angle);
    chain.push({
      cx: x,
      cy: y,
      nx,
      ny,
      radius: term.amp,
      k: term.k,
      angle,
    });
    x = nx;
    y = ny;
  }
  return { x, y, chain };
}

/**
 * For 2D complex contours, sort DFT coefficients by descending amplitude |c_k|
 * (putting DC k=0 first as the center anchor).
 */
export function build2DEpicycles(samples) {
  const dft = computeComplexDFT(samples);
  const dc = dft.find((c) => c.k === 0) || { k: 0, re: 0, im: 0, amp: 0, phase: 0 };
  const others = dft
    .filter((c) => c.k !== 0)
    .sort((a, b) => b.amp - a.amp);
  return { dc, terms: others, dft };
}

export function evaluate2DEpicycles(dc, terms, count, theta) {
  let x = dc.re;
  let y = dc.im;
  const used = terms.slice(0, Math.max(1, Math.min(count, terms.length)));
  const chain = [];
  for (const term of used) {
    const angle = term.k * theta + term.phase;
    const nx = x + term.amp * Math.cos(angle);
    const ny = y + term.amp * Math.sin(angle);
    chain.push({
      cx: x,
      cy: y,
      nx,
      ny,
      radius: term.amp,
      k: term.k,
      angle,
    });
    x = nx;
    y = ny;
  }
  return { x, y, chain };
}

/**
 * Parseval's Theorem check:
 *   Time-domain mean power:  E_time = (1/N) * sum_{n=0}^{N-1} |z_n|^2
 *   Freq-domain total power: E_freq = sum_{k} |c_k|^2
 */
export function computeParsevalStats(samples, dft, activeEnergy) {
  const N = samples.length;
  let timeEnergy = 0;
  for (const z of samples) {
    timeEnergy += z.re * z.re + z.im * z.im;
  }
  timeEnergy /= N;

  let freqEnergy = 0;
  for (const c of dft) {
    freqEnergy += c.re * c.re + c.im * c.im;
  }

  const capturedFraction = timeEnergy > 1e-12 ? Math.min(1, activeEnergy / timeEnergy) : 1;
  const rmsError = Math.sqrt(Math.max(0, timeEnergy - activeEnergy));

  return {
    timeEnergy,
    freqEnergy,
    parsevalDiff: Math.abs(timeEnergy - freqEnergy),
    capturedFraction,
    rmsError,
  };
}

/**
 * Exact analytical Square-wave partial sum S_M(theta) with M odd harmonics:
 *   S_M(theta) = (4/pi) * sum_{m=0}^{M-1} sin((2m+1)*theta) / (2m+1)
 * Used to measure exact Gibbs overshoot fraction relative to the jump height (2.0).
 */
export function measureGibbsOvershoot(numOddHarmonics) {
  // Peak occurs at theta = pi / (2 * numOddHarmonics)
  const thetaPeak = Math.PI / (2 * numOddHarmonics);
  let sum = 0;
  for (let m = 0; m < numOddHarmonics; m++) {
    const k = 2 * m + 1;
    sum += Math.sin(k * thetaPeak) / k;
  }
  const peakVal = (4 / Math.PI) * sum;
  const overshootOfJump = (peakVal - 1.0) / 2.0; // Wilbraham-Gibbs constant ≈ 0.08948987
  return { peakVal, overshootOfJump };
}
