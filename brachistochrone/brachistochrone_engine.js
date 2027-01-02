/**
 * Euler-Lagrange Brachistochrone & Huygens Tautochrone Cycloid Engine
 * Exact analytical cycloid solver, tautochrone isochronous oscillator,
 * and singularity-free quadrature for Straight Line, Circular Arc & Parabola.
 * Reference: Johann Bernoulli (1696), Christiaan Huygens (1673)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BrachistochroneEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const G = 9.80665;

  /**
   * Solve (theta - sin(theta)) / (1 - cos(theta)) = X / Y for theta in (0, 2*pi)
   * Returns { theta1, R, T, maxDepth }
   */
  function solveCycloid(X, Y, g = G) {
    const ratio = X / Y;
    const f = (th) => (th - Math.sin(th)) / (1 - Math.cos(th)) - ratio;
    // Monotonically increasing from 0 (at th->0+) to +inf (at th->2pi-)
    let lo = 1e-6, hi = 2 * Math.PI - 1e-6;
    for (let i = 0; i < 80; i++) {
      const mid = 0.5 * (lo + hi);
      if (f(mid) < 0) lo = mid; else hi = mid;
    }
    const theta1 = 0.5 * (lo + hi);
    const R = Y / (1 - Math.cos(theta1));
    const T = theta1 * Math.sqrt(R / g);
    const maxDepth = theta1 >= Math.PI ? 2 * R : Y;
    return { theta1, R, T, maxDepth };
  }

  function cycloidPoint(R, theta) {
    return {
      x: R * (theta - Math.sin(theta)),
      y: R * (1 - Math.cos(theta))
    };
  }

  /**
   * Exact position on cycloid at time t >= 0 (started from rest at theta = 0)
   * Remarkable identity: theta(t) = t * sqrt(g / R) is strictly linear in t!
   */
  function cycloidAtTime(cyc, t, g = G) {
    const tClamped = Math.max(0, Math.min(cyc.T, t));
    const theta = tClamped * Math.sqrt(g / cyc.R);
    const pt = cycloidPoint(cyc.R, theta);
    const speed = Math.sqrt(2 * g * Math.max(0, pt.y));
    return { x: pt.x, y: pt.y, theta, speed, finished: t >= cyc.T };
  }

  /**
   * Huygens Tautochrone: bead released from rest at theta0 in [0, pi)
   * along cycloid of radius R. Reaches bottom (theta = pi) at exact time
   * T_taut = pi * sqrt(R / g), completely independent of theta0!
   */
  function tautochroneAtTime(R, theta0, t, g = G) {
    const omega = Math.sqrt(g / (4 * R));
    const T = Math.PI * Math.sqrt(R / g);
    const tClamped = Math.max(0, Math.min(T, t));
    const u0 = Math.cos(theta0 * 0.5);
    const u = u0 * Math.cos(omega * tClamped);
    const theta = 2 * Math.acos(Math.max(-1, Math.min(1, u)));
    const pt = cycloidPoint(R, theta);
    const y0 = R * (1 - Math.cos(theta0));
    const speed = Math.sqrt(Math.max(0, 2 * g * (pt.y - y0)));
    return { x: pt.x, y: pt.y, theta, speed, T, finished: t >= T };
  }

  /**
   * Straight line from (0,0) to (X,Y)
   */
  function solveLine(X, Y, g = G) {
    const L = Math.hypot(X, Y);
    const T = Math.sqrt((2 * L * L) / (g * Y));
    return { X, Y, L, T };
  }

  function lineAtTime(line, t, g = G) {
    const tClamped = Math.max(0, Math.min(line.T, t));
    const a = (g * line.Y) / line.L;
    const s = 0.5 * a * tClamped * tClamped;
    const frac = Math.min(1, s / line.L);
    return {
      x: frac * line.X,
      y: frac * line.Y,
      speed: a * tClamped,
      finished: t >= line.T
    };
  }

  /**
   * Build exact time-vs-parameter lookup table for a general curve (x(u), y(u))
   * parameterized by u in [0, 1] where y(u) ~ c * u^2 near u = 0 so ds/sqrt(2gy) is smooth!
   */
  function buildCurveTable(evalXY, N = 400, g = G) {
    const pts = [];
    let tAcc = 0;
    let prev = evalXY(0);
    pts.push({ u: 0, t: 0, x: prev.x, y: prev.y });

    for (let i = 1; i <= N; i++) {
      const u0 = (i - 1) / N;
      const u1 = i / N;
      const um = 0.5 * (u0 + u1);
      const p1 = evalXY(u1);
      const pm = evalXY(um);
      // 3-point arc segment length & speed
      const ds1 = Math.hypot(pm.x - prev.x, pm.y - prev.y);
      const ds2 = Math.hypot(p1.x - pm.x, p1.y - pm.y);
      const v0 = Math.sqrt(Math.max(0, 2 * g * prev.y));
      const vm = Math.sqrt(Math.max(1e-12, 2 * g * pm.y));
      const v1 = Math.sqrt(Math.max(1e-12, 2 * g * p1.y));
      // Average velocity on each sub-segment (exact for constant acceleration near u=0: dt = 2*ds/(v0+vm))
      tAcc += (2 * ds1) / (v0 + vm) + (2 * ds2) / (vm + v1);
      pts.push({ u: u1, t: tAcc, x: p1.x, y: p1.y });
      prev = p1;
    }
    return { pts, T: tAcc };
  }

  function evalTableAtTime(table, t, g = G) {
    if (t <= 0) return { x: table.pts[0].x, y: table.pts[0].y, speed: 0, finished: false };
    if (t >= table.T) {
      const last = table.pts[table.pts.length - 1];
      return { x: last.x, y: last.y, speed: Math.sqrt(2 * g * last.y), finished: true };
    }
    // Binary search
    let lo = 0, hi = table.pts.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (table.pts[mid].t <= t) lo = mid; else hi = mid;
    }
    const a = table.pts[lo], b = table.pts[hi];
    const frac = (t - a.t) / Math.max(1e-12, b.t - a.t);
    const x = a.x + frac * (b.x - a.x);
    const y = a.y + frac * (b.y - a.y);
    return { x, y, speed: Math.sqrt(Math.max(0, 2 * g * y)), finished: false };
  }

  /**
   * Circular arc through (0,0) and (X,Y) tangent to horizontal at (X,Y):
   * Center at (X, Y - rc) where rc = (X^2 + Y^2)/(2Y).
   * Parameterized by u in [0,1] with phi = phi0 * (1 - u^2) so y(u) ~ O(u^2) near start.
   */
  function solveCircle(X, Y, g = G) {
    const rc = (X * X + Y * Y) / (2 * Y);
    const phi0 = Math.asin(Math.min(1, X / rc));
    const cy = Y - rc;
    const evalXY = (u) => {
      // u=0 -> phi=phi0 (0,0); u=1 -> phi=0 (X,Y)
      const phi = phi0 * (1 - u * u);
      return {
        x: X - rc * Math.sin(phi),
        y: cy + rc * Math.cos(phi)
      };
    };
    const table = buildCurveTable(evalXY, 400, g);
    return { rc, phi0, cy, table, T: table.T };
  }

  /**
   * Steep-start Parabola y(x) = Y * (1 - (1 - x/X)^2), parameterized by x = X * u^2
   * so y(u) = Y * u^2 * (2 - u^2) ~ 2*Y*u^2 near u = 0!
   */
  function solveParabola(X, Y, g = G) {
    const evalXY = (u) => {
      const s = u * u;
      return {
        x: X * s,
        y: Y * s * (2 - s)
      };
    };
    const table = buildCurveTable(evalXY, 400, g);
    return { X, Y, table, T: table.T };
  }

  return {
    G,
    solveCycloid,
    cycloidPoint,
    cycloidAtTime,
    tautochroneAtTime,
    solveLine,
    lineAtTime,
    solveCircle,
    solveParabola,
    evalTableAtTime
  };
});
