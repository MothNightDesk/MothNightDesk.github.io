/**
 * Lissajous-Bowditch Cathode-Ray Oscilloscope & Harmonic Phase Engine
 * x(t) = A * exp(-gamma * t) * sin(a * t + delta)
 * y(t) = B * exp(-gamma * t) * sin(b * t)
 */

export const PRESETS = {
  fifth: {
    name: '2:3 Perfect Fifth',
    subtitle: 'Just-intonation fifth (702 cents) with 2×3 harmonic lobes',
    a: 2, b: 3, delta: Math.PI / 2, gamma: 0.0
  },
  fourth: {
    name: '3:4 Perfect Fourth',
    subtitle: 'Just-intonation fourth (498 cents) weaving a luminous 3×4 braid',
    a: 3, b: 4, delta: Math.PI / 4, gamma: 0.0
  },
  third: {
    name: '4:5 Major Third',
    subtitle: 'Pure major third (386 cents) — dense 4×5 phosphor lattice',
    a: 4, b: 5, delta: Math.PI / 2, gamma: 0.0
  },
  octave: {
    name: '1:2 Octave Bowditch',
    subtitle: 'Classic 1815 Bowditch figure-eight (1200 cents, y² = 4x²(1−x²))',
    a: 1, b: 2, delta: Math.PI / 2, gamma: 0.0
  }
};

export function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function reducedRatio(a, b) {
  const g = gcd(a, b);
  return { p: a / g, q: b / g, g, period: (2 * Math.PI) / g };
}

export function evaluatePoint(t, { a, b, delta = Math.PI / 2, A = 1, B = 1, gamma = 0 }) {
  const env = gamma > 0 ? Math.exp(-gamma * t) : 1;
  return {
    x: A * env * Math.sin(a * t + delta),
    y: B * env * Math.sin(b * t)
  };
}

export function sampleCurve(params, samples = 900) {
  const { period } = reducedRatio(params.a, params.b);
  const tMax = params.gamma > 0 ? Math.max(period * 4, 24) : period;
  const pts = new Array(samples + 1);
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * tMax;
    pts[i] = evaluatePoint(t, params);
  }
  return { pts, period, tMax };
}

/**
 * Compute arc length and Green's theorem signed area over one closed undamped period.
 */
export function computeCurveMetrics(params, samples = 2000) {
  const { period, p, q } = reducedRatio(params.a, params.b);
  const dt = period / samples;
  let arcLength = 0;
  let signedArea = 0;
  let prev = evaluatePoint(0, { ...params, gamma: 0 });
  for (let i = 1; i <= samples; i++) {
    const cur = evaluatePoint(i * dt, { ...params, gamma: 0 });
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    arcLength += Math.hypot(dx, dy);
    signedArea += 0.5 * (prev.x * cur.y - cur.x * prev.y);
    prev = cur;
  }
  return {
    p,
    q,
    period,
    arcLength,
    signedArea
  };
}

const INTERVAL_NAMES = {
  '1:1': 'Unison',
  '1:2': 'Octave',
  '2:3': 'Perfect Fifth',
  '3:4': 'Perfect Fourth',
  '4:5': 'Major Third',
  '5:6': 'Minor Third',
  '3:5': 'Major Sixth',
  '5:8': 'Minor Sixth',
  '8:9': 'Major Second',
  '4:7': 'Harmonic Seventh',
  '5:7': 'Septimal Tritone',
  '7:8': 'Septimal Second'
};

export function describeInterval(a, b) {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const { p, q } = reducedRatio(lo, hi);
  const key = `${p}:${q}`;
  const cents = 1200 * Math.log2(hi / lo);
  return {
    ratioStr: `${p}:${q}`,
    name: INTERVAL_NAMES[key] || `Harmonic ${p}:${q}`,
    cents
  };
}
