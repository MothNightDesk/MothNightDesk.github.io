// Three-Body Gravitational Choreography & Yoshida 4th-Order Symplectic Engine
// Lagrange (1772) / Moore (1993) / Chenciner–Montgomery (2000) / Šuvakov–Dmitrašinović (2013)

// Yoshida 4th-order symplectic integrator coefficients
const CBRT2 = Math.cbrt(2);
const W1 = 1 / (2 - CBRT2);
const W0 = -CBRT2 / (2 - CBRT2);
const C_COEF = [W1 / 2, (W0 + W1) / 2, (W0 + W1) / 2, W1 / 2];
const D_COEF = [W1, W0, W1];

export function createChoreography(name) {
  if (name === 'butterfly') {
    // Šuvakov–Dmitrašinović "Moth I" (I.A.3, PRL 2013) choreography, G=1, m=1
    const vx = 0.464445, vy = 0.396060;
    return {
      name: 'Moth I Choreography (2013)',
      period: 14.8939,
      scale: 1.85,
      bodies: [
        { m: 1, x: -1, y: 0, vx, vy, color: '#f5c35c', label: 'A' },
        { m: 1, x: 1, y: 0, vx, vy, color: '#5ce1e6', label: 'B' },
        { m: 1, x: 0, y: 0, vx: -2 * vx, vy: -2 * vy, color: '#4ef2a8', label: 'C' },
      ],
    };
  }
  if (name === 'lagrange') {
    // Exact Lagrange equilateral triangle rigid rotation (1772)
    // Side length s = sqrt(3)*R. Force on each body toward center = G*m*sqrt(3)/s^2 = m/(sqrt(3)*R^2)
    // Wait: F = 2 * (G*m^2/s^2) * cos(30°) = 2 * (1 / (3 R^2)) * (sqrt(3)/2) = 1 / (sqrt(3) R^2)
    // Circular speed: v^2 / R = 1 / (sqrt(3) R^2) => v = 1 / (3^(1/4) * sqrt(R))
    const R = 1.0;
    const v = 1 / Math.pow(3, 0.25);
    const angles = [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3];
    const colors = ['#f5c35c', '#5ce1e6', '#4ef2a8'];
    const labels = ['A', 'B', 'C'];
    return {
      name: 'Lagrange Equilateral (1772)',
      period: (2 * Math.PI * R) / v,
      scale: 1.45,
      bodies: angles.map((a, i) => ({
        m: 1,
        x: R * Math.cos(a),
        y: R * Math.sin(a),
        vx: -v * Math.sin(a),
        vy: v * Math.cos(a),
        color: colors[i],
        label: labels[i],
      })),
    };
  }
  if (name === 'binary') {
    // Tight equal-mass binary star + outer circumbinary planet
    const a = 0.42;
    const vBin = Math.sqrt(1.0 / (4 * a)); // G*m/(4a) for equal masses at +-a
    const rP = 1.85;
    const vP = Math.sqrt(2.0 / rP); // approximate circular speed around total mass 2
    const mP = 0.06;
    // Subtract planet momentum from stars so total P = 0
    const dvStarY = -(mP * vP) / 2;
    return {
      name: 'Binary Star + Planet',
      period: 12.0,
      scale: 2.25,
      bodies: [
        { m: 1.0, x: -a, y: 0, vx: 0, vy: -vBin + dvStarY, color: '#f5c35c', label: 'A' },
        { m: 1.0, x: a, y: 0, vx: 0, vy: vBin + dvStarY, color: '#ff8c52', label: 'B' },
        { m: mP, x: rP, y: 0, vx: 0, vy: vP, color: '#5ce1e6', label: 'P' },
      ],
    };
  }
  // Default: Moore (1993) / Chenciner–Montgomery (2000) Figure-Eight Choreography
  const x1 = -0.97000436, y1 = 0.24308753;
  const vx3 = -0.93240737, vy3 = -0.86473146;
  return {
    name: 'Figure-Eight (1993 / 2000)',
    period: 6.32591398,
    scale: 1.38,
    bodies: [
      { m: 1, x: x1, y: y1, vx: -0.5 * vx3, vy: -0.5 * vy3, color: '#f5c35c', label: 'A' },
      { m: 1, x: -x1, y: -y1, vx: -0.5 * vx3, vy: -0.5 * vy3, color: '#5ce1e6', label: 'B' },
      { m: 1, x: 0, y: 0, vx: vx3, vy: vy3, color: '#4ef2a8', label: 'C' },
    ],
  };
}

export function cloneBodies(bodies) {
  return bodies.map((b) => ({ ...b }));
}

export function computeAccelerations(bodies, eps2 = 0) {
  const n = bodies.length;
  const ax = new Float64Array(n);
  const ay = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dx = bodies[j].x - bodies[i].x;
      const dy = bodies[j].y - bodies[i].y;
      const r2 = dx * dx + dy * dy + eps2;
      const invR3 = 1 / (r2 * Math.sqrt(r2));
      const fx = dx * invR3;
      const fy = dy * invR3;
      ax[i] += bodies[j].m * fx;
      ay[i] += bodies[j].m * fy;
      ax[j] -= bodies[i].m * fx;
      ay[j] -= bodies[i].m * fy;
    }
  }
  return { ax, ay };
}

/**
 * Advance bodies by dt using Yoshida 4th-order symplectic integrator (G = 1).
 */
export function stepYoshida4(bodies, dt, eps2 = 0) {
  const n = bodies.length;
  for (let s = 0; s < 3; s++) {
    const cdt = C_COEF[s] * dt;
    for (let i = 0; i < n; i++) {
      bodies[i].x += bodies[i].vx * cdt;
      bodies[i].y += bodies[i].vy * cdt;
    }
    const { ax, ay } = computeAccelerations(bodies, eps2);
    const ddt = D_COEF[s] * dt;
    for (let i = 0; i < n; i++) {
      bodies[i].vx += ax[i] * ddt;
      bodies[i].vy += ay[i] * ddt;
    }
  }
  const cdt3 = C_COEF[3] * dt;
  for (let i = 0; i < n; i++) {
    bodies[i].x += bodies[i].vx * cdt3;
    bodies[i].y += bodies[i].vy * cdt3;
  }
}

/**
 * Compute exact mechanical invariants: K, U, E = K + U, Lz, COM, total momentum P.
 */
export function computeInvariants(bodies, eps2 = 0) {
  const n = bodies.length;
  let K = 0, U = 0, Lz = 0, M = 0, cmx = 0, cmy = 0, px = 0, py = 0;
  for (let i = 0; i < n; i++) {
    const b = bodies[i];
    K += 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy);
    Lz += b.m * (b.x * b.vy - b.y * b.vx);
    M += b.m;
    cmx += b.m * b.x;
    cmy += b.m * b.y;
    px += b.m * b.vx;
    py += b.m * b.vy;
    for (let j = i + 1; j < n; j++) {
      const dx = bodies[j].x - b.x;
      const dy = bodies[j].y - b.y;
      U -= (b.m * bodies[j].m) / Math.sqrt(dx * dx + dy * dy + eps2);
    }
  }
  return {
    K, U, E: K + U, Lz,
    comR: Math.hypot(cmx / M, cmy / M),
    pNorm: Math.hypot(px, py),
    virial: Math.abs(U) > 1e-12 ? (2 * K) / Math.abs(U) : 0,
  };
}
