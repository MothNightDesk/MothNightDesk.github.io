/**
 * Euler-Bernoulli Structural Beam Bending Engine
 * Exact analytical deflection w(x), slope theta(x), bending moment M(x), shear V(x)
 * Supports: Simply Supported, Cantilever, Fixed-Fixed, Propped Cantilever
 * Sign convention: downward loads P > 0, q0 >= 0; downward deflection w(x) > 0;
 * sagging moment M(x) > 0 (tension on bottom fiber), EI * w''(x) = -M(x).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BeamEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function mac(x, a, p) {
    const d = x - a;
    if (d <= 0) return 0;
    if (p === 0) return 1;
    if (p === 1) return d;
    if (p === 2) return d * d;
    if (p === 3) return d * d * d;
    return Math.pow(d, p);
  }

  /**
   * Compute exact support reactions (RA, MA, RB, MB) for a beam of length L,
   * point load P at x = a, and uniform distributed load q0 across [0, L].
   */
  function reactions(type, L, P, a, q0) {
    const b = L - a;
    if (type === 'simply') {
      const RA = (P * b) / L + 0.5 * q0 * L;
      const RB = (P * a) / L + 0.5 * q0 * L;
      return { RA, MA: 0, RB, MB: 0 };
    }
    if (type === 'cantilever') {
      const RA = P + q0 * L;
      const MA = -(P * a + 0.5 * q0 * L * L);
      return { RA, MA, RB: 0, MB: 0 };
    }
    if (type === 'fixed') {
      const L2 = L * L, L3 = L2 * L;
      const RA = (P * b * b * (3 * a + b)) / L3 + 0.5 * q0 * L;
      const RB = (P * a * a * (a + 3 * b)) / L3 + 0.5 * q0 * L;
      const MA = -(P * a * b * b) / L2 - (q0 * L2) / 12;
      const MB = -(P * a * a * b) / L2 - (q0 * L2) / 12;
      return { RA, MA, RB, MB };
    }
    if (type === 'propped') {
      const L3 = L * L * L;
      const RB = (P * a * a * (3 * L - a)) / (2 * L3) + 0.375 * q0 * L;
      const RA = P + q0 * L - RB;
      const MA = RB * L - P * a - 0.5 * q0 * L * L;
      return { RA, MA, RB, MB: 0 };
    }
    throw new Error('Unknown beam type: ' + type);
  }

  /**
   * Evaluate exact V(x), M(x), slope theta(x) = w'(x), and deflection w(x) at position x in [0, L].
   * EI is flexural rigidity in N*m^2 (or kN*m^2 consistent with P in kN, q0 in kN/m).
   */
  function evaluate(x, params) {
    const { type = 'simply', L = 6.0, P = 12.0, a = 3.0, q0 = 2.0, EI = 4000.0 } = params;
    const r = reactions(type, L, P, a, q0);

    const V = r.RA - q0 * x - P * mac(x, a, 0);
    const M = r.MA + r.RA * x - 0.5 * q0 * x * x - P * mac(x, a, 1);

    let w = 0, theta = 0;
    if (type === 'simply') {
      const b = L - a;
      // Point load contribution
      let wP = 0, tP = 0;
      if (x <= a) {
        wP = (P * b * x * (L * L - b * b - x * x)) / (6 * EI * L);
        tP = (P * b * (L * L - b * b - 3 * x * x)) / (6 * EI * L);
      } else {
        const u = L - x;
        wP = (P * a * u * (2 * L * x - x * x - a * a)) / (6 * EI * L);
        tP = (P * a * (a * a + 3 * x * x - 6 * L * x + 2 * L * L)) / (6 * EI * L);
      }
      // Uniform load contribution
      const wQ = (q0 * x * (L * L * L - 2 * L * x * x + x * x * x)) / (24 * EI);
      const tQ = (q0 * (L * L * L - 6 * L * x * x + 4 * x * x * x)) / (24 * EI);
      w = wP + wQ;
      theta = tP + tQ;
    } else {
      // Cantilever, Fixed-Fixed, and Propped Cantilever all satisfy w(0) = 0, w'(0) = 0!
      // EI * w''(x) = -M(x) = -MA - RA*x + 0.5*q0*x^2 + P*<x-a>^1
      theta = (-r.MA * x - 0.5 * r.RA * x * x + (q0 / 6) * x * x * x + 0.5 * P * mac(x, a, 2)) / EI;
      w = (-0.5 * r.MA * x * x - (r.RA / 6) * x * x * x + (q0 / 24) * x * x * x * x + (P / 6) * mac(x, a, 3)) / EI;
    }

    return { x, V, M, theta, w, reactions: r };
  }

  /**
   * Sample beam profile across N+1 stations and compute extrema + strain energy U = integral M^2/(2EI) dx
   */
  function analyzeBeam(params, N = 160) {
    const { L = 6.0, EI = 4000.0 } = params;
    const pts = [];
    let maxW = 0, maxWX = 0;
    let maxAbsM = 0, maxMX = 0, maxMVal = 0;
    let maxAbsV = 0;
    let strainEnergy = 0;
    const dx = L / N;

    for (let i = 0; i <= N; i++) {
      const x = (i / N) * L;
      const ev = evaluate(x, params);
      pts.push(ev);
      if (Math.abs(ev.w) > Math.abs(maxW)) { maxW = ev.w; maxWX = x; }
      if (Math.abs(ev.M) > maxAbsM) { maxAbsM = Math.abs(ev.M); maxMX = x; maxMVal = ev.M; }
      if (Math.abs(ev.V) > maxAbsV) maxAbsV = Math.abs(ev.V);
      // Trapezoidal strain energy
      const weight = (i === 0 || i === N) ? 0.5 : 1.0;
      strainEnergy += weight * (ev.M * ev.M) / (2 * EI) * dx;
    }

    return {
      pts,
      reactions: pts[0].reactions,
      maxW, maxWX,
      maxAbsM, maxMVal, maxMX,
      maxAbsV,
      strainEnergy
    };
  }

  const PRESETS = {
    simply: {
      name: 'Simply Supported (Midspan Load)',
      type: 'simply', L: 6.0, P: 18.0, a: 3.0, q0: 2.0, EI: 4500.0
    },
    cantilever: {
      name: 'Cantilever Diving Board (Tip Load)',
      type: 'cantilever', L: 5.0, P: 10.0, a: 4.5, q0: 1.5, EI: 5500.0
    },
    fixed: {
      name: 'Clamped–Clamped Bridge Span',
      type: 'fixed', L: 6.0, P: 24.0, a: 2.4, q0: 3.0, EI: 4000.0
    },
    propped: {
      name: 'Propped Cantilever (Indeterminate)',
      type: 'propped', L: 6.0, P: 20.0, a: 3.6, q0: 2.5, EI: 4500.0
    }
  };

  return { PRESETS, reactions, evaluate, analyzeBeam };
});
