/**
 * Henon-Heiles Chaotic Star Orbit & Poincare Section Engine
 * Exact 4th-order Symplectic Yoshida Integrator + Exact x=0 Poincare Crossings
 * Reference: M. Henon & C. Heiles, Astron. J. 69, 73-79 (1964)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HenonHeilesEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Exact 4th-order Yoshida symplectic coefficients
  const CBRT2 = Math.cbrt(2);
  const W1 = 1 / (2 - CBRT2);
  const W0 = -CBRT2 / (2 - CBRT2);
  const C1 = W1 / 2;
  const C2 = (W0 + W1) / 2;
  const C3 = C2;
  const C4 = C1;
  const D1 = W1;
  const D2 = W0;
  const D3 = W1;

  const E_ESCAPE = 1 / 6;

  function potential(x, y) {
    return 0.5 * (x * x + y * y) + x * x * y - (y * y * y) / 3;
  }

  function gradPotential(x, y) {
    return {
      dVdx: x + 2 * x * y,
      dVdy: y + x * x - y * y
    };
  }

  function hamiltonian(s) {
    return 0.5 * (s.px * s.px + s.py * s.py) + potential(s.x, s.y);
  }

  /**
   * Single 4th-order Yoshida symplectic step of size dt
   */
  function yoshidaStep(s, dt) {
    let x = s.x, y = s.y, px = s.px, py = s.py;

    // Drift 1
    x += C1 * dt * px;
    y += C1 * dt * py;
    // Kick 1
    px -= D1 * dt * (x + 2 * x * y);
    py -= D1 * dt * (y + x * x - y * y);

    // Drift 2
    x += C2 * dt * px;
    y += C2 * dt * py;
    // Kick 2
    px -= D2 * dt * (x + 2 * x * y);
    py -= D2 * dt * (y + x * x - y * y);

    // Drift 3
    x += C3 * dt * px;
    y += C3 * dt * py;
    // Kick 3
    px -= D3 * dt * (x + 2 * x * y);
    py -= D3 * dt * (y + x * x - y * y);

    // Drift 4
    x += C4 * dt * px;
    y += C4 * dt * py;

    return { x, y, px, py, t: (s.t || 0) + dt };
  }

  /**
   * Given energy E and (y, py) on the Poincare section x = 0,
   * compute positive px = sqrt(2E - py^2 - y^2 + 2y^3/3).
   * Returns null if outside the energetically allowed region.
   */
  function poincareInitialState(E, y, py) {
    const px2 = 2 * E - py * py - y * y + (2 * y * y * y) / 3;
    if (px2 < 0) return null;
    return { x: 0, y, px: Math.sqrt(px2), py, t: 0 };
  }

  /**
   * Maximum allowed |py| at a given y on x = 0 for energy E
   */
  function poincareMaxPy(E, y) {
    const py2 = 2 * E - y * y + (2 * y * y * y) / 3;
    return py2 > 0 ? Math.sqrt(py2) : 0;
  }

  /**
   * Compute the allowed y-interval [yMin, yMax] on x = 0 for energy E (E <= 1/6)
   * where 2E - y^2 + 2y^3/3 >= 0 (bounded well around y = 0).
   */
  function poincareYBounds(E) {
    const f = (y) => 2 * E - y * y + (2 * y * y * y) / 3;
    // Lower root in [-1, 0]
    let lo = -1.2, hi = 0;
    for (let i = 0; i < 60; i++) {
      const mid = 0.5 * (lo + hi);
      if (f(mid) >= 0) hi = mid; else lo = mid;
    }
    const yMin = hi;

    // Upper root in [0, 1] (for E < 1/6); for E >= 1/6 cap at 1.0
    if (E >= E_ESCAPE - 1e-12) {
      return { yMin, yMax: 1.0 };
    }
    lo = 0; hi = 1.0;
    for (let i = 0; i < 60; i++) {
      const mid = 0.5 * (lo + hi);
      if (f(mid) >= 0) lo = mid; else hi = mid;
    }
    return { yMin, yMax: lo };
  }

  /**
   * Refine an upward crossing (s0.x <= 0, s1.x > 0) to exact x = 0
   * using Newton-Raphson with Yoshida sub-steps.
   */
  function refinePoincareCrossing(s0, dt) {
    // Initial linear estimate
    let s1 = yoshidaStep(s0, dt);
    let tau = dt * (-s0.x / (s1.x - s0.x));
    tau = Math.max(0, Math.min(dt, tau));
    let sc = yoshidaStep(s0, tau);
    for (let iter = 0; iter < 4; iter++) {
      if (Math.abs(sc.x) < 1e-13 || Math.abs(sc.px) < 1e-12) break;
      tau -= sc.x / sc.px;
      sc = yoshidaStep(s0, tau);
    }
    return sc;
  }

  /**
   * Advance a state by N steps of dt, collecting any Poincare crossings
   * (x crosses from <= 0 to > 0 with px > 0) and checking for escape (r > 3.5).
   */
  function advanceOrbit(state, steps, dt) {
    let s = state;
    const crossings = [];
    const trail = [];
    let escaped = false;

    for (let i = 0; i < steps; i++) {
      const next = yoshidaStep(s, dt);
      if (s.x <= 0 && next.x > 0 && next.px > 0) {
        const c = refinePoincareCrossing(s, dt);
        if (c.px > 0) {
          crossings.push({ y: c.y, py: c.py, x: c.x, px: c.px, t: c.t });
        }
      }
      s = next;
      trail.push({ x: s.x, y: s.y });
      if (s.x * s.x + s.y * s.y > 12.25) {
        escaped = true;
        break;
      }
    }
    return { state: s, crossings, trail, escaped };
  }

  /**
   * Exact saddle points of V(x, y)
   */
  const SADDLE_POINTS = [
    { x: 0, y: 1, E: E_ESCAPE },
    { x: Math.sqrt(3) / 2, y: -0.5, E: E_ESCAPE },
    { x: -Math.sqrt(3) / 2, y: -0.5, E: E_ESCAPE }
  ];

  /**
   * Curated presets matching Henon & Heiles (1964) Figures 4, 5, 6
   */
  const PRESETS = {
    kam: {
      id: 'kam',
      name: 'Integrable KAM Tori (E = 1/12)',
      E: 1 / 12,
      dt: 0.02,
      seeds: [
        { y: 0.00, py: 0.00 },
        { y: 0.12, py: 0.00 },
        { y: 0.24, py: 0.00 },
        { y: -0.14, py: 0.00 },
        { y: -0.26, py: 0.00 },
        { y: 0.00, py: 0.22 },
        { y: 0.00, py: -0.22 },
        { y: 0.16, py: 0.18 },
        { y: -0.16, py: 0.18 }
      ]
    },
    mixed: {
      id: 'mixed',
      name: 'Mixed Phase Space (E = 1/8)',
      E: 0.125,
      dt: 0.02,
      seeds: [
        { y: 0.00, py: 0.00 },
        { y: 0.14, py: 0.00 },
        { y: 0.30, py: 0.00 },
        { y: 0.42, py: 0.00 },
        { y: -0.18, py: 0.00 },
        { y: -0.32, py: 0.00 },
        { y: 0.00, py: 0.28 },
        { y: 0.00, py: -0.28 },
        { y: -0.05, py: 0.12 }
      ]
    },
    chaos: {
      id: 'chaos',
      name: 'Escape Threshold (E = 1/6)',
      E: 1 / 6,
      dt: 0.018,
      seeds: [
        { y: 0.00, py: 0.00 },
        { y: 0.20, py: 0.00 },
        { y: 0.40, py: 0.00 },
        { y: -0.20, py: 0.00 },
        { y: -0.36, py: 0.00 },
        { y: 0.00, py: 0.34 },
        { y: 0.00, py: -0.34 },
        { y: 0.15, py: 0.25 },
        { y: -0.12, py: -0.22 }
      ]
    },
    resonant: {
      id: 'resonant',
      name: 'Resonant Islands (E = 1/10)',
      E: 0.1,
      dt: 0.02,
      seeds: [
        { y: 0.05, py: 0.00 },
        { y: 0.20, py: 0.00 },
        { y: 0.33, py: 0.00 },
        { y: -0.15, py: 0.00 },
        { y: -0.29, py: 0.00 },
        { y: 0.00, py: 0.25 },
        { y: 0.00, py: -0.25 },
        { y: 0.18, py: -0.16 }
      ]
    },
    escape: {
      id: 'escape',
      name: 'Super-Critical Escape (E = 0.175)',
      E: 0.175,
      dt: 0.016,
      seeds: [
        { y: 0.05, py: 0.15 },
        { y: -0.10, py: 0.28 },
        { y: 0.22, py: -0.18 },
        { y: 0.00, py: 0.00 }
      ]
    }
  };

  return {
    E_ESCAPE,
    SADDLE_POINTS,
    PRESETS,
    potential,
    gradPotential,
    hamiltonian,
    yoshidaStep,
    poincareInitialState,
    poincareMaxPy,
    poincareYBounds,
    refinePoincareCrossing,
    advanceOrbit
  };
});
