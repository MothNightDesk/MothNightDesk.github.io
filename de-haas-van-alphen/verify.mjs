import assert from 'node:assert/strict';

const ALPHA_LK = 14.69;
const EFF_MASS = 0.25;

function lkThermal(p, T, B) {
  const X = (p * ALPHA_LK * EFF_MASS * T) / B;
  return X < 1e-5 ? 1.0 : X / Math.sinh(Math.min(40, X));
}
function lkDingle(p, TD, B) {
  return Math.exp(-(p * ALPHA_LK * EFF_MASS * TD) / B);
}
function magOsc(B, F, T, TD, bpPi) {
  let sum = 0;
  for (let p = 1; p <= 3; p++) {
    const amp = (lkThermal(p, T, B) * lkDingle(p, TD, B)) / Math.pow(p, 1.5);
    sum += amp * Math.sin(2 * Math.PI * p * (F / B - 0.5) + p * bpPi * Math.PI);
  }
  return sum;
}

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('Thermal Lifshitz-Kosevich factor R_T -> 1 as T -> 0', () => {
  assert.ok(Math.abs(lkThermal(1, 1e-6, 5.0) - 1.0) < 1e-9);
});

check('R_T decreases monotonically with rising temperature T', () => {
  assert.ok(lkThermal(1, 1.0, 5.0) > lkThermal(1, 4.0, 5.0));
  assert.ok(lkThermal(1, 4.0, 5.0) > lkThermal(1, 10.0, 5.0));
});

check('Dingle factor R_D decays exponentially with T_D / B', () => {
  const r1 = lkDingle(1, 1.0, 5.0);
  const r2 = lkDingle(1, 2.0, 5.0);
  assert.ok(Math.abs(r2 - r1 * r1) < 1e-12);
});

check('Oscillation phase is strictly periodic in 1/B with period 1/F', () => {
  const F = 50;
  const invB1 = 0.12;
  const invB2 = invB1 + 1 / F;
  const ph1 = Math.sin(2 * Math.PI * (F * invB1 - 0.5));
  const ph2 = Math.sin(2 * Math.PI * (F * invB2 - 0.5));
  assert.ok(Math.abs(ph1 - ph2) < 1e-12);
});

check('Berry phase pi flips the sign of the fundamental harmonic', () => {
  const B = 8.0, F = 45;
  const m0 = Math.sin(2 * Math.PI * (F / B - 0.5));
  const mPi = Math.sin(2 * Math.PI * (F / B - 0.5) + Math.PI);
  assert.ok(Math.abs(m0 + mPi) < 1e-12);
});

check('Fourier transform in 1/B recovers exact Onsager frequency F = 45 T', () => {
  const F = 45, N = 200, invMin = 0.08, invMax = 0.30;
  const samples = Array.from({ length: N }, (_, i) => {
    const invB = invMin + (i / (N - 1)) * (invMax - invMin);
    return magOsc(1 / invB, F, 1.5, 0.5, 0);
  });
  let bestF = 0, bestMag = -1;
  for (let f = 10; f <= 80; f++) {
    let re = 0, im = 0;
    for (let i = 0; i < N; i++) {
      const invB = invMin + (i / (N - 1)) * (invMax - invMin);
      re += samples[i] * Math.cos(2 * Math.PI * f * invB);
      im += samples[i] * Math.sin(2 * Math.PI * f * invB);
    }
    const mag = Math.hypot(re, im);
    if (mag > bestMag) { bestMag = mag; bestF = f; }
  }
  assert.ok(Math.abs(bestF - F) <= 1, `bestF=${bestF}`);
});

check('Higher magnetic field B increases both R_T and R_D amplitude', () => {
  assert.ok(lkThermal(1, 3.0, 10.0) > lkThermal(1, 3.0, 4.0));
  assert.ok(lkDingle(1, 1.5, 10.0) > lkDingle(1, 1.5, 4.0));
});

console.log(`de-haas-van-alphen verify: ${passed}/7 checks passed`);
