// Chladni Vibrating Brass Plate & Nodal Sand Patterns — Wittenberg, 1787
// Exact square free-edge standing-wave eigenmodes W_{m,n}(x,y) & sand-grain migration

export const PRESETS = {
  cross: { id: 'cross', name: 'Maltese Cross', m: 2, n: 3, sign: -1, desc: '(m=2, n=3, −) Classic antisymmetric cross' },
  rosette: { id: 'rosette', name: 'Wittenberg Rosette', m: 3, n: 5, sign: 1, desc: '(m=3, n=5, +) Symmetric 4-petal nodal blossom' },
  lattice: { id: 'lattice', name: 'Diamond Lattice', m: 4, n: 7, sign: -1, desc: '(m=4, n=7, −) High-harmonic woven lattice' },
  cathedral: { id: 'cathedral', name: 'Cathedral Rose', m: 5, n: 8, sign: 1, desc: '(m=5, n=8, +) Intricate 8th-overtone rose' },
};

/**
 * Normalized Chladni standing-wave displacement W_{m,n}(x, y) on x, y in [0, 1]:
 *   W(x, y) = 0.5 * (cos(m*pi*x)*cos(n*pi*y) + sign * cos(n*pi*x)*cos(m*pi*y))
 * Range is [-1, 1]. Nodal lines satisfy W(x, y) = 0.
 */
export function chladniAmplitude(x, y, m, n, sign = 1) {
  const a = Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);
  const b = Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y);
  return 0.5 * (a + sign * b);
}

/**
 * Exact analytical gradient (dW/dx, dW/dy) for acoustic sand drift toward |W|=0.
 */
export function chladniGradient(x, y, m, n, sign = 1) {
  const mp = m * Math.PI;
  const np = n * Math.PI;
  const dWdx = 0.5 * (
    -mp * Math.sin(mp * x) * Math.cos(np * y)
    - sign * np * Math.sin(np * x) * Math.cos(mp * y)
  );
  const dWdy = 0.5 * (
    -np * Math.cos(mp * x) * Math.sin(np * y)
    - sign * mp * Math.cos(np * x) * Math.sin(mp * y)
  );
  return { dWdx, dWdy };
}

/**
 * Chladni's law for a square brass plate (f_0 ≈ 68 Hz fundamental scale):
 *   f_{m,n} = f_0 * (m^2 + n^2)  (Kirchhoff-Love thin-plate dispersion)
 */
export function modeFrequencyHz(m, n, f0 = 32.0) {
  return f0 * (m * m + n * n);
}

/**
 * Step a sand grain array (Float32Array interleaved [x, y, ...]) under acoustic vibration.
 * Grains bounce proportionally to |W(x,y)| and drift down the gradient of W(x,y)^2.
 */
export function stepSandGrains(grains, count, m, n, sign, drive = 1.0, rng = Math.random) {
  const stepScale = 0.0024 * drive;
  const jitterScale = 0.011 * drive;
  let sumAbsW = 0;

  for (let i = 0; i < count; i++) {
    let x = grains[i * 2];
    let y = grains[i * 2 + 1];
    const w = chladniAmplitude(x, y, m, n, sign);
    const absW = Math.abs(w);
    sumAbsW += absW;

    if (absW > 0.008) {
      const { dWdx, dWdy } = chladniGradient(x, y, m, n, sign);
      // Gradient of 0.5*W^2 is W * grad(W); move opposite to descend toward W=0
      const gx = w * dWdx;
      const gy = w * dWdy;
      const gnorm = Math.hypot(gx, gy) + 1e-6;
      x -= (gx / gnorm) * stepScale * (0.4 + absW);
      y -= (gy / gnorm) * stepScale * (0.4 + absW);

      // Stochastic acoustic bounce proportional to local plate amplitude |W|
      x += (rng() * 2 - 1) * jitterScale * absW;
      y += (rng() * 2 - 1) * jitterScale * absW;

      // Reflect gently at plate edges [0.006, 0.994]
      if (x < 0.006) x = 0.006 + (0.006 - x);
      if (x > 0.994) x = 0.994 - (x - 0.994);
      if (y < 0.006) y = 0.006 + (0.006 - y);
      if (y > 0.994) y = 0.994 - (y - 0.994);

      grains[i * 2] = Math.max(0.004, Math.min(0.996, x));
      grains[i * 2 + 1] = Math.max(0.004, Math.min(0.996, y));
    }
  }
  return sumAbsW / count;
}

export function createSandGrains(count = 2400, rng = Math.random) {
  const arr = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    arr[i * 2] = 0.01 + rng() * 0.98;
    arr[i * 2 + 1] = 0.01 + rng() * 0.98;
  }
  return arr;
}
