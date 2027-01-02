/**
 * Ulam Prime Spiral, Sacks Archimedean Spiral & Prime Number Theorem Engine
 * Reference: S. Ulam (1963), M. Gardner (Sci. Am. 1964), R. Sacks (1994)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UlamEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * Sieve of Eratosthenes up to maxN (inclusive).
   * Returns { isPrime: Uint8Array, pi: Int32Array, maxN }
   */
  function buildSieve(maxN) {
    const isPrime = new Uint8Array(maxN + 1);
    isPrime.fill(1);
    isPrime[0] = 0;
    if (maxN >= 1) isPrime[1] = 0;
    const limit = Math.floor(Math.sqrt(maxN));
    for (let p = 2; p <= limit; p++) {
      if (isPrime[p]) {
        for (let m = p * p; m <= maxN; m += p) {
          isPrime[m] = 0;
        }
      }
    }
    const pi = new Int32Array(maxN + 1);
    let count = 0;
    for (let i = 0; i <= maxN; i++) {
      if (isPrime[i]) count++;
      pi[i] = count;
    }
    return { isPrime, pi, maxN };
  }

  /**
   * Exact O(1) mapping from 0-based spiral index k = n - startNum >= 0
   * to integer grid coordinates (gx, gy) (right=+x, up=+y, counter-clockwise):
   * k=0:(0,0), k=1:(1,0), k=2:(1,1), k=3:(0,1), k=4:(-1,1), k=5:(-1,0), ...
   */
  function ulamCoords(k) {
    if (k <= 0) return { x: 0, y: 0 };
    const r = Math.ceil((Math.sqrt(k + 1) - 1) / 2);
    const t = 2 * r;
    const m = (2 * r + 1) * (2 * r + 1) - 1; // bottom-right corner of ring r: (r, -r)
    if (k >= m - t) {
      // Bottom edge going right to (r, -r)
      return { x: r - (m - k), y: -r };
    }
    const m1 = m - t;
    if (k >= m1 - t) {
      // Left edge going down to (-r, -r)
      return { x: -r, y: -r + (m1 - k) };
    }
    const m2 = m1 - t;
    if (k >= m2 - t) {
      // Top edge going left to (-r, r)
      return { x: -r + (m2 - k), y: r };
    }
    // Right edge going up to (r, r)
    const m3 = m2 - t;
    return { x: r, y: r - (m3 - k) };
  }

  /**
   * Exact O(1) inverse mapping from integer grid (x, y) to 0-based spiral index k
   */
  function ulamIndex(x, y) {
    if (x === 0 && y === 0) return 0;
    const r = Math.max(Math.abs(x), Math.abs(y));
    const m = (2 * r + 1) * (2 * r + 1) - 1;
    const t = 2 * r;
    if (y === -r) return m - (r - x);
    if (x === -r) return m - t - (y + r);
    if (y === r) return m - 2 * t - (x + r);
    // Right edge (x === r, y > -r)
    return m - 3 * t - (r - y);
  }

  /**
   * Sacks Archimedean spiral coordinates for integer n >= 1:
   * r = sqrt(n), theta = 2*pi*sqrt(n)
   */
  function sacksCoords(n) {
    const r = Math.sqrt(n);
    const theta = 2 * Math.PI * r;
    return { x: r * Math.cos(theta), y: r * Math.sin(theta) };
  }

  /**
   * Check if integer n is of Euler's form k^2 + k + 41 for integer k >= 0
   */
  function isEuler41(n) {
    if (n < 41) return false;
    const disc = 1 + 4 * (n - 41);
    const s = Math.round(Math.sqrt(disc));
    return s * s === disc && (s - 1) % 2 === 0;
  }

  /**
   * Check if integer n is of Ulam's diagonal 4k^2 - 2k + 41 for integer k >= 0
   */
  function isUlamDiag41(n) {
    if (n < 41) return false;
    const disc = 4 + 16 * (n - 41);
    const s = Math.round(Math.sqrt(disc));
    return s * s === disc && (s + 2) % 8 === 0;
  }

  /**
   * Prime factorization of n >= 1 as array of { p, e }
   */
  function factorize(n) {
    if (n <= 1) return [];
    const factors = [];
    let rem = n;
    for (let d = 2; d * d <= rem; d += (d === 2 ? 1 : 2)) {
      if (rem % d === 0) {
        let e = 0;
        while (rem % d === 0) { rem = Math.floor(rem / d); e++; }
        factors.push({ p: d, e });
      }
    }
    if (rem > 1) factors.push({ p: rem, e: 1 });
    return factors;
  }

  function formatFactors(n) {
    if (n <= 1) return String(n);
    const fs = factorize(n);
    if (fs.length === 1 && fs[0].e === 1) return 'PRIME';
    return fs.map(f => f.e > 1 ? `${f.p}^${f.e}` : `${f.p}`).join(' × ');
  }

  /**
   * Offset Logarithmic Integral Li(x) = integral_2^x dt / ln(t)
   * Substitutes u = ln(t) => integral_{ln 2}^{ln x} (e^u / u) du via Simpson's rule
   */
  function logIntegral(x, steps = 400) {
    if (x <= 2) return 0;
    const a = Math.LN2;
    const b = Math.log(x);
    const n = steps % 2 === 0 ? steps : steps + 1;
    const h = (b - a) / n;
    let sum = Math.exp(a) / a + Math.exp(b) / b;
    for (let i = 1; i < n; i++) {
      const u = a + i * h;
      sum += (i % 2 === 0 ? 2 : 4) * (Math.exp(u) / u);
    }
    return (h / 3) * sum;
  }

  return {
    buildSieve,
    ulamCoords,
    ulamIndex,
    sacksCoords,
    isEuler41,
    isUlamDiag41,
    factorize,
    formatFactors,
    logIntegral
  };
});
