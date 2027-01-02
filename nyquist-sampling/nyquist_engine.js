/**
 * Nyquist-Shannon Sampling Theorem, Whittaker-Shannon Sinc Reconstruction & Aliasing Engine
 * Reference: H. Nyquist (1928), C. E. Shannon, Proc. IRE 37, 10-21 (1949)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NyquistEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function sinc(u) {
    if (Math.abs(u) < 1e-12) return 1.0;
    const pu = Math.PI * u;
    return Math.sin(pu) / pu;
  }

  /**
   * Signed aliased frequency folded into [-fs/2, +fs/2].
   * Negative sign means phase reversal (backward-spinning wagon wheel).
   */
  function aliasedFrequency(f, fs) {
    if (fs <= 0) return 0;
    const k = Math.round(f / fs);
    return f - k * fs;
  }

  /**
   * Evaluate continuous two-tone signal x(t)
   */
  function evalSignal(t, params) {
    const { f1 = 3, a1 = 1, phi1 = 0, f2 = 0, a2 = 0, phi2 = 0 } = params;
    let v = a1 * Math.cos(2 * Math.PI * f1 * t + phi1);
    if (a2 !== 0 && f2 > 0) {
      v += a2 * Math.cos(2 * Math.PI * f2 * t + phi2);
    }
    return v;
  }

  /**
   * Exact analytical aliased signal obtained by replacing each frequency with its folded alias.
   * For a cosine A cos(2*pi*f*t + phi):
   *   if f_alias >= 0: A cos(2*pi*f_alias*t + phi)
   *   if f_alias < 0:  A cos(2*pi*|f_alias|*t - phi)  [equivalent to cos(2*pi*f_alias*t + phi)]
   */
  function evalAnalyticalAlias(t, params, fs) {
    const { f1 = 3, a1 = 1, phi1 = 0, f2 = 0, a2 = 0, phi2 = 0 } = params;
    const fa1 = aliasedFrequency(f1, fs);
    let v = a1 * Math.cos(2 * Math.PI * fa1 * t + phi1);
    if (a2 !== 0 && f2 > 0) {
      const fa2 = aliasedFrequency(f2, fs);
      v += a2 * Math.cos(2 * Math.PI * fa2 * t + phi2);
    }
    return v;
  }

  /**
   * Whittaker-Shannon sinc interpolation from discrete samples x[n] = x(n/fs)
   * Uses a Blackman-tapered window only optionally; default is pure sinc over [-halfN, +halfN].
   */
  function sincReconstruct(t, params, fs, halfN = 64) {
    const uCenter = fs * t;
    const n0 = Math.round(uCenter);
    let sum = 0;
    for (let k = -halfN; k <= halfN; k++) {
      const n = n0 + k;
      const xn = evalSignal(n / fs, params);
      sum += xn * sinc(uCenter - n);
    }
    return sum;
  }

  /**
   * Compute discrete samples on [tStart, tEnd]
   */
  function sampleSignal(params, fs, tStart, tEnd) {
    const nMin = Math.ceil(tStart * fs - 1e-9);
    const nMax = Math.floor(tEnd * fs + 1e-9);
    const samples = [];
    for (let n = nMin; n <= nMax; n++) {
      const t = n / fs;
      samples.push({ n, t, y: evalSignal(t, params) });
    }
    return samples;
  }

  /**
   * Compute single-sided DFT magnitude spectrum of N samples taken at fs
   * Uses Hann window for clean display, normalized to peak amplitude.
   */
  function computeSpectrum(params, fs, N = 256) {
    const x = new Float64Array(N);
    for (let n = 0; n < N; n++) {
      const w = 0.5 * (1 - Math.cos((2 * Math.PI * n) / (N - 1)));
      x[n] = evalSignal(n / fs, params) * w;
    }
    const half = N >> 1;
    const bins = [];
    for (let k = 0; k <= half; k++) {
      let re = 0, im = 0;
      const angStep = (-2 * Math.PI * k) / N;
      for (let n = 0; n < N; n++) {
        const a = angStep * n;
        re += x[n] * Math.cos(a);
        im += x[n] * Math.sin(a);
      }
      // Hann coherent gain = 0.5; single-sided factor = 2 (except DC & Nyquist)
      const scale = (k === 0 || k === half) ? (2 / N) : (4 / N);
      bins.push({
        freq: (k * fs) / N,
        mag: Math.hypot(re, im) * scale
      });
    }
    return bins;
  }

  /**
   * Parseval Energy check for unwindowed N-point DFT:
   * sum |x[n]|^2 === (1/N) sum |X[k]|^2
   */
  function parsevalCheck(params, fs, N = 64) {
    let timeEnergy = 0;
    const x = new Float64Array(N);
    for (let n = 0; n < N; n++) {
      x[n] = evalSignal(n / fs, params);
      timeEnergy += x[n] * x[n];
    }
    let freqEnergy = 0;
    for (let k = 0; k < N; k++) {
      let re = 0, im = 0;
      for (let n = 0; n < N; n++) {
        const a = (-2 * Math.PI * k * n) / N;
        re += x[n] * Math.cos(a);
        im += x[n] * Math.sin(a);
      }
      freqEnergy += (re * re + im * im) / N;
    }
    return { timeEnergy, freqEnergy, relErr: Math.abs(timeEnergy - freqEnergy) / Math.max(1e-12, timeEnergy) };
  }

  const PRESETS = {
    faithful: {
      name: 'Nyquist Faithful (f = 3.0 Hz, fs = 12 Hz)',
      f1: 3.0, a1: 1.0, phi1: 0.2, f2: 0, a2: 0, phi2: 0, fs: 12.0
    },
    critical: {
      name: 'Critical Nyquist Wall (f = 6.0 Hz, fs = 12 Hz)',
      f1: 6.0, a1: 1.0, phi1: 0.0, f2: 0, a2: 0, phi2: 0, fs: 12.0
    },
    wagon: {
      name: 'Backward Wagon-Wheel (f = 9.5 Hz, fs = 12 Hz)',
      f1: 9.5, a1: 1.0, phi1: 0.0, f2: 0, a2: 0, phi2: 0, fs: 12.0
    },
    strobe: {
      name: 'Frozen Strobe Lock (f = 12.0 Hz, fs = 12 Hz)',
      f1: 12.0, a1: 1.0, phi1: 0.0, f2: 0, a2: 0, phi2: 0, fs: 12.0
    },
    chord: {
      name: 'Dual-Tone Alias Fold (2.5 + 9.2 Hz, fs = 12 Hz)',
      f1: 2.5, a1: 0.65, phi1: 0.0, f2: 9.2, a2: 0.55, phi2: 0.4, fs: 12.0
    }
  };

  return {
    PRESETS,
    sinc,
    aliasedFrequency,
    evalSignal,
    evalAnalyticalAlias,
    sincReconstruct,
    sampleSignal,
    computeSpectrum,
    parsevalCheck
  };
});
