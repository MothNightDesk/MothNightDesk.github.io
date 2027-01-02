// Bézier–de Casteljau Parametric Spline & Curvature Comb Drafting Table — Paris, 1959
// Exact de Casteljau recursion, Bernstein basis, hodograph derivatives, signed curvature & arc length

export const PRESETS = {
  scurve: {
    id: 'scurve',
    name: 'Citroën S-Curve',
    points: [
      { x: -0.78, y: 0.34 },
      { x: -0.45, y: -0.78 },
      { x: 0.45, y: 0.78 },
      { x: 0.78, y: -0.34 },
    ],
  },
  loop: {
    id: 'loop',
    name: 'Ribbon Loop',
    points: [
      { x: -0.68, y: 0.52 },
      { x: 0.82, y: -0.72 },
      { x: -0.82, y: -0.72 },
      { x: 0.68, y: 0.52 },
    ],
  },
  arch: {
    id: 'arch',
    name: 'Cape Kiri Arch',
    points: [
      { x: -0.80, y: 0.46 },
      { x: -0.72, y: -0.68 },
      { x: 0.00, y: -0.82 },
      { x: 0.72, y: -0.68 },
      { x: 0.80, y: 0.46 },
    ],
  },
  fhole: {
    id: 'fhole',
    name: 'Violin F-Hole',
    points: [
      { x: -0.76, y: 0.56 },
      { x: -0.10, y: 0.72 },
      { x: -0.22, y: -0.68 },
      { x: 0.48, y: -0.74 },
      { x: 0.76, y: -0.24 },
    ],
  },
};

export function binom(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - i + 1)) / i;
  return r;
}

/**
 * Exact de Casteljau recursive linear interpolation.
 * Returns { point, levels } where levels[0] = control points and levels[n][0] = B(t).
 */
export function deCasteljau(points, t) {
  const levels = [points.map((p) => ({ x: p.x, y: p.y }))];
  let cur = levels[0];
  while (cur.length > 1) {
    const next = [];
    for (let i = 0; i < cur.length - 1; i++) {
      next.push({
        x: (1 - t) * cur[i].x + t * cur[i + 1].x,
        y: (1 - t) * cur[i].y + t * cur[i + 1].y,
      });
    }
    levels.push(next);
    cur = next;
  }
  return { point: cur[0], levels };
}

/**
 * Direct Bernstein polynomial evaluation B(t) = sum_i C(n,i) (1-t)^(n-i) t^i P_i
 */
export function evalBernstein(points, t) {
  const n = points.length - 1;
  let x = 0, y = 0;
  for (let i = 0; i <= n; i++) {
    const b = binom(n, i) * Math.pow(1 - t, n - i) * Math.pow(t, i);
    x += b * points[i].x;
    y += b * points[i].y;
  }
  return { x, y };
}

/**
 * Exact 1st and 2nd derivatives via hodograph control polygons.
 */
export function evalDerivatives(points, t) {
  const n = points.length - 1;
  const d1Pts = [];
  for (let i = 0; i < n; i++) {
    d1Pts.push({
      x: n * (points[i + 1].x - points[i].x),
      y: n * (points[i + 1].y - points[i].y),
    });
  }
  const d1 = evalBernstein(d1Pts, t);

  let d2 = { x: 0, y: 0 };
  if (n >= 2) {
    const d2Pts = [];
    for (let i = 0; i < n - 1; i++) {
      d2Pts.push({
        x: (n - 1) * (d1Pts[i + 1].x - d1Pts[i].x),
        y: (n - 1) * (d1Pts[i + 1].y - d1Pts[i].y),
      });
    }
    d2 = evalBernstein(d2Pts, t);
  }
  return { d1, d2 };
}

/**
 * Exact signed curvature kappa(t), speed ||B'(t)||, and unit normal (-ty, tx).
 */
export function evalCurvature(points, t) {
  const { d1, d2 } = evalDerivatives(points, t);
  const speed = Math.hypot(d1.x, d1.y);
  const cross = d1.x * d2.y - d1.y * d2.x;
  const kappa = speed > 1e-9 ? cross / (speed * speed * speed) : 0;
  const nx = speed > 1e-9 ? -d1.y / speed : 0;
  const ny = speed > 1e-9 ? d1.x / speed : 0;
  return { kappa, speed, nx, ny, d1, d2 };
}

/**
 * Numerical Simpson integration of exact arc length L = int_0^1 ||B'(t)|| dt.
 */
export function computeArcLength(points, steps = 120) {
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = 1 / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const t = i * h;
    const { d1 } = evalDerivatives(points, t);
    const spd = Math.hypot(d1.x, d1.y);
    const w = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
    sum += w * spd;
  }
  return (h / 3) * sum;
}
