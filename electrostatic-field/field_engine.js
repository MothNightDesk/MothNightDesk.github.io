/**
 * Maxwell-Coulomb 2D Electrostatic Field & Equipotential Engine
 * Exact 2D logarithmic potential: Phi(r) = -sum q_i ln(|r - r_i|)
 * Exact 2D electric field:      E(r)   =  sum q_i (r - r_i) / |r - r_i|^2
 * Satisfies exact 2D Laplace equation (div E = 0 away from charges) and
 * exact 2D Gauss's Law: (1 / 2pi) * oint E . n ds = Q_enc.
 */

export const PRESETS = {
  dipole: {
    name: 'Electric Dipole',
    subtitle: 'Opposite charges (+q, -q) with closed field arcs & zero-potential bisector',
    conductorX: null,
    gaussDefault: { x: -1.4, y: 0.0, r: 0.95 },
    charges: [
      { x: -1.4, y: 0.0, q: 1.0 },
      { x: 1.4, y: 0.0, q: -1.0 }
    ]
  },
  quadrupole: {
    name: 'Electric Quadrupole',
    subtitle: 'Alternating square of four charges with central saddle stagnation point',
    conductorX: null,
    gaussDefault: { x: 0.0, y: 0.0, r: 2.3 },
    charges: [
      { x: -1.25, y: 1.05, q: 1.0 },
      { x: 1.25, y: 1.05, q: -1.0 },
      { x: 1.25, y: -1.05, q: 1.0 },
      { x: -1.25, y: -1.05, q: -1.0 }
    ]
  },
  capacitor: {
    name: 'Parallel Capacitor',
    subtitle: 'Uniform interior field between opposing plates with classical edge fringing',
    conductorX: null,
    gaussDefault: { x: -1.4, y: 0.0, r: 1.75 },
    charges: [
      { x: -1.4, y: -1.4, q: 0.6 },
      { x: -1.4, y: -0.7, q: 0.6 },
      { x: -1.4, y: 0.0, q: 0.6 },
      { x: -1.4, y: 0.7, q: 0.6 },
      { x: -1.4, y: 1.4, q: 0.6 },
      { x: 1.4, y: -1.4, q: -0.6 },
      { x: 1.4, y: -0.7, q: -0.6 },
      { x: 1.4, y: 0.0, q: -0.6 },
      { x: 1.4, y: 0.7, q: -0.6 },
      { x: 1.4, y: 1.4, q: -0.6 }
    ]
  },
  images: {
    name: 'Method of Images',
    subtitle: 'Point charge +1.5q near grounded conducting plane x = 0 (Phi = 0 boundary)',
    conductorX: 0.0,
    gaussDefault: { x: 1.45, y: 0.25, r: 0.85 },
    charges: [
      { x: 1.45, y: 0.25, q: 1.5 },
      { x: -1.45, y: 0.25, q: -1.5, isImage: true }
    ]
  }
};

export function clonePreset(key) {
  const p = PRESETS[key] || PRESETS.dipole;
  return {
    key,
    name: p.name,
    subtitle: p.subtitle,
    conductorX: p.conductorX,
    gauss: { ...p.gaussDefault },
    charges: p.charges.map((c) => ({ ...c }))
  };
}

/**
 * Evaluate electrostatic potential Phi(x, y) = -sum q_i * ln(sqrt(r^2 + eps^2)).
 */
export function evaluatePotential(x, y, charges, eps = 0.0) {
  let phi = 0.0;
  const eps2 = eps * eps;
  for (let i = 0; i < charges.length; i++) {
    const c = charges[i];
    const dx = x - c.x;
    const dy = y - c.y;
    const r2 = dx * dx + dy * dy + eps2;
    if (r2 < 1e-18) return c.q > 0 ? 1e6 : -1e6;
    phi -= 0.5 * c.q * Math.log(r2);
  }
  return phi;
}

/**
 * Evaluate electric field E(x, y) = -grad Phi = sum q_i * (r - r_i) / (|r - r_i|^2 + eps^2).
 */
export function evaluateField(x, y, charges, eps = 0.0) {
  let ex = 0.0;
  let ey = 0.0;
  const eps2 = eps * eps;
  for (let i = 0; i < charges.length; i++) {
    const c = charges[i];
    const dx = x - c.x;
    const dy = y - c.y;
    const r2 = dx * dx + dy * dy + eps2;
    if (r2 < 1e-18) continue;
    const inv = c.q / r2;
    ex += inv * dx;
    ey += inv * dy;
  }
  return { ex, ey, mag: Math.hypot(ex, ey) };
}

/**
 * Compute numerical 2D Gauss flux: (1 / 2pi) * oint_C E . n ds around circle (cx, cy, radius).
 * Also computes exact enclosed charge Q_enc.
 */
export function computeGaussFlux(cx, cy, radius, charges, samples = 256) {
  let flux = 0.0;
  const dTheta = (2 * Math.PI) / samples;
  for (let i = 0; i < samples; i++) {
    const theta = (i + 0.5) * dTheta;
    const nx = Math.cos(theta);
    const ny = Math.sin(theta);
    const px = cx + radius * nx;
    const py = cy + radius * ny;
    const { ex, ey } = evaluateField(px, py, charges, 0.0);
    flux += (ex * nx + ey * ny) * radius * dTheta;
  }
  let qEnclosed = 0.0;
  for (const c of charges) {
    if (Math.hypot(c.x - cx, c.y - cy) < radius) {
      qEnclosed += c.q;
    }
  }
  return {
    flux,
    fluxOver2Pi: flux / (2 * Math.PI),
    qEnclosed,
    error: Math.abs(flux / (2 * Math.PI) - qEnclosed)
  };
}

/**
 * Trace a single RK4 electric field line starting at (x0, y0).
 * dir = +1 traces along +E, dir = -1 traces along -E.
 */
export function traceFieldLine(x0, y0, charges, {
  dir = 1,
  stepSize = 0.055,
  maxSteps = 420,
  bounds = { xMin: -5.2, xMax: 5.2, yMin: -3.6, yMax: 3.6 },
  stopRadius = 0.13
} = {}) {
  const pts = [{ x: x0, y: y0 }];
  let x = x0;
  let y = y0;

  const unitDir = (px, py) => {
    const { ex, ey, mag } = evaluateField(px, py, charges, 1e-4);
    if (mag < 1e-7) return null;
    return { ux: (dir * ex) / mag, uy: (dir * ey) / mag };
  };

  for (let step = 0; step < maxSteps; step++) {
    const k1 = unitDir(x, y);
    if (!k1) break;
    const k2 = unitDir(x + 0.5 * stepSize * k1.ux, y + 0.5 * stepSize * k1.uy);
    if (!k2) break;
    const k3 = unitDir(x + 0.5 * stepSize * k2.ux, y + 0.5 * stepSize * k2.uy);
    if (!k3) break;
    const k4 = unitDir(x + stepSize * k3.ux, y + stepSize * k3.uy);
    if (!k4) break;

    const nx = x + (stepSize / 6) * (k1.ux + 2 * k2.ux + 2 * k3.ux + k4.ux);
    const ny = y + (stepSize / 6) * (k1.uy + 2 * k2.uy + 2 * k3.uy + k4.uy);

    if (!Number.isFinite(nx) || !Number.isFinite(ny)) break;

    pts.push({ x: nx, y: ny });
    x = nx;
    y = ny;

    if (x < bounds.xMin || x > bounds.xMax || y < bounds.yMin || y > bounds.yMax) {
      break;
    }

    // Stop if captured by an opposite-sign charge
    let hit = false;
    for (let i = 0; i < charges.length; i++) {
      const c = charges[i];
      if (Math.hypot(x - c.x, y - c.y) < stopRadius && step > 3) {
        pts.push({ x: c.x, y: c.y });
        hit = true;
        break;
      }
    }
    if (hit) break;
  }

  return { dir, points: pts };
}

/**
 * Generate a clean, balanced family of field lines seeded proportionally to |q_i|.
 */
export function generateFieldLines(charges, {
  linesPerUnitQ = 10,
  seedRadius = 0.16,
  bounds = { xMin: -5.2, xMax: 5.2, yMin: -3.6, yMax: 3.6 }
} = {}) {
  const lines = [];
  if (!charges.length) return lines;

  let posTotal = 0;
  let negTotal = 0;
  for (const c of charges) {
    if (c.q > 0) posTotal += c.q;
    else if (c.q < 0) negTotal += -c.q;
  }

  // Seed from positive charges along +E
  for (const c of charges) {
    if (c.q <= 0) continue;
    const count = Math.max(6, Math.min(24, Math.round(Math.abs(c.q) * linesPerUnitQ)));
    for (let k = 0; k < count; k++) {
      const angle = ((k + 0.5) / count) * 2 * Math.PI;
      const sx = c.x + seedRadius * Math.cos(angle);
      const sy = c.y + seedRadius * Math.sin(angle);
      lines.push(traceFieldLine(sx, sy, charges, { dir: 1, bounds }));
    }
  }

  // If net charge is negative (or no positive charges), also seed from negative charges along -E
  if (negTotal > posTotal + 0.05) {
    for (const c of charges) {
      if (c.q >= 0) continue;
      const count = Math.max(6, Math.min(20, Math.round(Math.abs(c.q) * linesPerUnitQ)));
      for (let k = 0; k < count; k++) {
        const angle = ((k + 0.25) / count) * 2 * Math.PI;
        const sx = c.x + seedRadius * Math.cos(angle);
        const sy = c.y + seedRadius * Math.sin(angle);
        lines.push(traceFieldLine(sx, sy, charges, { dir: -1, bounds }));
      }
    }
  }

  return lines;
}

/**
 * Marching-squares equipotential contour extraction for a list of target potential levels.
 * Returns array of { level, segments: [{x1, y1, x2, y2}, ...] }.
 */
export function computeEquipotentials(charges, {
  levels = [-2.4, -1.8, -1.2, -0.7, -0.35, 0.0, 0.35, 0.7, 1.2, 1.8, 2.4],
  bounds = { xMin: -5.0, xMax: 5.0, yMin: -3.4, yMax: 3.4 },
  nx = 96,
  ny = 66
} = {}) {
  const dx = (bounds.xMax - bounds.xMin) / nx;
  const dy = (bounds.yMax - bounds.yMin) / ny;
  const grid = new Float64Array((nx + 1) * (ny + 1));

  for (let j = 0; j <= ny; j++) {
    const y = bounds.yMin + j * dy;
    for (let i = 0; i <= nx; i++) {
      const x = bounds.xMin + i * dx;
      grid[j * (nx + 1) + i] = evaluatePotential(x, y, charges, 0.03);
    }
  }

  const interp = (v1, v2, level) => {
    const denom = v2 - v1;
    if (Math.abs(denom) < 1e-12) return 0.5;
    return Math.max(0, Math.min(1, (level - v1) / denom));
  };

  const results = [];
  for (const level of levels) {
    const segments = [];
    for (let j = 0; j < ny; j++) {
      const y0 = bounds.yMin + j * dy;
      const y1 = y0 + dy;
      for (let i = 0; i < nx; i++) {
        const x0 = bounds.xMin + i * dx;
        const x1 = x0 + dx;

        const vBL = grid[j * (nx + 1) + i];
        const vBR = grid[j * (nx + 1) + (i + 1)];
        const vTR = grid[(j + 1) * (nx + 1) + (i + 1)];
        const vTL = grid[(j + 1) * (nx + 1) + i];

        // Skip cells directly straddling a charge singularity
        if (Math.abs(vBL) > 12 || Math.abs(vBR) > 12 || Math.abs(vTR) > 12 || Math.abs(vTL) > 12) {
          continue;
        }

        const idx =
          (vBL >= level ? 1 : 0) |
          (vBR >= level ? 2 : 0) |
          (vTR >= level ? 4 : 0) |
          (vTL >= level ? 8 : 0);

        if (idx === 0 || idx === 15) continue;

        const ptB = () => ({ x: x0 + interp(vBL, vBR, level) * dx, y: y0 });
        const ptR = () => ({ x: x1, y: y0 + interp(vBR, vTR, level) * dy });
        const ptT = () => ({ x: x0 + interp(vTL, vTR, level) * dx, y: y1 });
        const ptL = () => ({ x: x0, y: y0 + interp(vBL, vTL, level) * dy });

        const addSeg = (a, b) => segments.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });

        switch (idx) {
          case 1: case 14: addSeg(ptL(), ptB()); break;
          case 2: case 13: addSeg(ptB(), ptR()); break;
          case 3: case 12: addSeg(ptL(), ptR()); break;
          case 4: case 11: addSeg(ptR(), ptT()); break;
          case 5: {
            const center = 0.25 * (vBL + vBR + vTR + vTL);
            if (center >= level) { addSeg(ptL(), ptT()); addSeg(ptB(), ptR()); }
            else { addSeg(ptL(), ptB()); addSeg(ptR(), ptT()); }
            break;
          }
          case 6: case 9: addSeg(ptB(), ptT()); break;
          case 7: case 8: addSeg(ptL(), ptT()); break;
          case 10: {
            const center = 0.25 * (vBL + vBR + vTR + vTL);
            if (center >= level) { addSeg(ptL(), ptB()); addSeg(ptR(), ptT()); }
            else { addSeg(ptL(), ptT()); addSeg(ptB(), ptR()); }
            break;
          }
        }
      }
    }
    results.push({ level, segments });
  }
  return results;
}
