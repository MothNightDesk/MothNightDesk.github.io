// Mandelbrot & Julia Complex-Plane Fractal Atlas — Yorktown Heights, 1980
// Exact quadratic map z_{n+1} = z_n^2 + c, smooth escape-time potential & Fatou-Julia dichotomy

export const LANDMARKS = {
  seahorse: { id: 'seahorse', name: 'Seahorse Valley', cx: -0.745, cy: 0.113, note: 'Spiraling seahorse filaments right outside the main cardioid.' },
  rabbit: { id: 'rabbit', name: "Douady's Rabbit", cx: -0.123, cy: 0.745, note: 'Classic period-3 attracting cycle with three symmetric rabbit ears.' },
  dendrite: { id: 'dendrite', name: 'Dendrite (c = i)', cx: 0.0, cy: 1.0, note: 'Pre-periodic Misiurewicz point: branching lightning with zero interior.' },
  basilica: { id: 'basilica', name: 'Basilica (c = −1)', cx: -1.0, cy: 0.0, note: 'Exact period-2 cycle 0 ↔ −1 at the heart of the secondary bulb.' },
  siegel: { id: 'siegel', name: 'Siegel Disk', cx: -0.39054, cy: -0.58679, note: 'Golden-mean irrational rotation disk embedded inside J_c.' },
  dust: { id: 'dust', name: 'Cantor Dust', cx: 0.36, cy: 0.36, note: 'Outside M: by Fatou–Julia theorem, J_c shatters into disconnected dust!' },
};

/**
 * Analytical main cardioid & period-2 bulb check for Mandelbrot set M.
 */
export function inMainCardioidOrBulb(cx, cy) {
  const cy2 = cy * cy;
  const xMinus = cx - 0.25;
  const q = xMinus * xMinus + cy2;
  if (q * (q + xMinus) <= 0.25 * cy2) return true;
  const xPlus = cx + 1.0;
  if (xPlus * xPlus + cy2 <= 0.0625) return true;
  return false;
}

/**
 * Evaluate Mandelbrot escape for parameter c = (cx, cy) starting from z0 = 0.
 * Returns { escaped, iter, smooth }.
 */
export function mandelbrotEscape(cx, cy, maxIter = 160) {
  if (inMainCardioidOrBulb(cx, cy)) {
    return { escaped: false, iter: maxIter, smooth: maxIter };
  }
  let zr = 0, zi = 0;
  let zr2 = 0, zi2 = 0;
  const bailout2 = 256.0; // |z| > 16 for artifact-free smooth potential
  for (let n = 0; n < maxIter; n++) {
    zi = 2 * zr * zi + cy;
    zr = zr2 - zi2 + cx;
    zr2 = zr * zr;
    zi2 = zi * zi;
    const mag2 = zr2 + zi2;
    if (mag2 > bailout2) {
      const logZn = 0.5 * Math.log(mag2);
      const nu = Math.log(logZn / Math.LN2) / Math.LN2;
      return { escaped: true, iter: n, smooth: Math.max(0, n + 1 - nu) };
    }
  }
  return { escaped: false, iter: maxIter, smooth: maxIter };
}

/**
 * Evaluate Julia set J_c escape for starting point z0 = (zr0, zi0) with fixed c = (cx, cy).
 */
export function juliaEscape(zr0, zi0, cx, cy, maxIter = 140) {
  let zr = zr0, zi = zi0;
  let zr2 = zr * zr, zi2 = zi * zi;
  const bailout2 = 256.0;
  for (let n = 0; n < maxIter; n++) {
    zi = 2 * zr * zi + cy;
    zr = zr2 - zi2 + cx;
    zr2 = zr * zr;
    zi2 = zi * zi;
    const mag2 = zr2 + zi2;
    if (mag2 > bailout2) {
      const logZn = 0.5 * Math.log(mag2);
      const nu = Math.log(logZn / Math.LN2) / Math.LN2;
      return { escaped: true, iter: n, smooth: Math.max(0, n + 1 - nu) };
    }
  }
  return { escaped: false, iter: maxIter, smooth: maxIter };
}

/**
 * Trace exact complex orbit z_{n+1} = z_n^2 + c from z0 = 0.
 */
export function traceOrbit(cx, cy, maxSteps = 48) {
  const pts = [{ re: 0, im: 0 }];
  let zr = 0, zi = 0;
  for (let n = 0; n < maxSteps; n++) {
    const nzr = zr * zr - zi * zi + cx;
    const nzi = 2 * zr * zi + cy;
    zr = nzr; zi = nzi;
    pts.push({ re: zr, im: zi });
    if (zr * zr + zi * zi > 16) break;
  }
  return pts;
}

/**
 * Smooth nocturnal palette mapping continuous escape value nu -> [r, g, b].
 */
export function paletteColor(smooth, escaped, palette = 0) {
  if (!escaped) return [7, 11, 20];
  const t = smooth * 0.14;
  if (palette === 1) {
    // Electric Cobalt & Mint
    const r = Math.round(18 + 90 * (0.5 + 0.5 * Math.cos(t + 2.8)));
    const g = Math.round(64 + 175 * (0.5 + 0.5 * Math.cos(t + 0.8)));
    const b = Math.round(100 + 150 * (0.5 + 0.5 * Math.cos(t + 0.0)));
    return [r, g, b];
  }
  if (palette === 2) {
    // Copper & Darkroom Ember
    const r = Math.round(70 + 180 * (0.5 + 0.5 * Math.cos(t + 0.0)));
    const g = Math.round(32 + 145 * (0.5 + 0.5 * Math.cos(t + 0.7)));
    const b = Math.round(24 + 90 * (0.5 + 0.5 * Math.cos(t + 1.8)));
    return [r, g, b];
  }
  // Default 0: Nocturnal Gold, Cyan & Indigo
  const r = Math.round(22 + 220 * Math.pow(0.5 + 0.5 * Math.cos(t + 3.2), 1.4));
  const g = Math.round(38 + 190 * (0.5 + 0.5 * Math.cos(t + 4.4)));
  const b = Math.round(64 + 175 * (0.5 + 0.5 * Math.cos(t + 5.6)));
  return [r, g, b];
}
