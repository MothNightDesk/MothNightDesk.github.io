import assert from 'node:assert/strict';

const fMm = 500;
const lamMm = 532e-6;
const k = (2 * Math.PI) / lamMm;

function rZone(n) {
  return Math.sqrt(n * lamMm * fMm + 0.25 * n * n * lamMm * lamMm);
}

function intensityAt(zRatio, nZones, mode) {
  const z = zRatio * fMm;
  let re = 0, im = 0;
  for (let n = 1; n <= nZones; n++) {
    const r0 = rZone(n - 1), r1 = rZone(n);
    const d0 = Math.sqrt(z * z + r0 * r0) - z;
    const d1 = Math.sqrt(z * z + r1 * r1) - z;
    let zRe = 0.5 * (Math.cos(k * d0) - Math.cos(k * d1));
    let zIm = 0.5 * (Math.sin(k * d0) - Math.sin(k * d1));
    const odd = (n % 2 === 1);
    if (mode === 'amp' && !odd) { zRe = 0; zIm = 0; }
    if (mode === 'phase' && !odd) { zRe = -zRe; zIm = -zIm; }
    re += zRe; im += zIm;
  }
  return re * re + im * im;
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Exact half-wavelength optical path condition sqrt(f^2 + r_n^2) - f = n * lambda / 2
check('Exact half-period OPD sqrt(f^2 + r_n^2) - f = n*lambda/2', () => {
  for (const n of [1, 5, 16, 32]) {
    const r = rZone(n);
    const opd = Math.sqrt(fMm * fMm + r * r) - fMm;
    assert.ok(Math.abs(opd - 0.5 * n * lamMm) < 1e-12);
  }
});

// 2. Paraxial equal zone area property
check('Paraxial annular zones have equal area pi*lambda*f to < 0.01%', () => {
  const area0 = Math.PI * lamMm * fMm;
  const a1 = Math.PI * (rZone(1) ** 2 - rZone(0) ** 2);
  const a10 = Math.PI * (rZone(10) ** 2 - rZone(9) ** 2);
  assert.ok(Math.abs(a1 - area0) / area0 < 1e-4);
  assert.ok(Math.abs(a10 - area0) / area0 < 1e-4);
});

// 3. Amplitude zone plate primary focus intensity I(f) = (N/2)^2
check('Amplitude zone plate primary focus intensity I(f) = (N/2)^2', () => {
  assert.ok(Math.abs(intensityAt(1.0, 16, 'amp') - 64.0) < 1e-9);
  assert.ok(Math.abs(intensityAt(1.0, 32, 'amp') - 256.0) < 1e-9);
});

// 4. Wood phase-reversal plate gives exact 4x intensity gain I(f) = N^2
check('Phase-reversal (Wood) zone plate yields exact 4x intensity gain N^2', () => {
  assert.ok(Math.abs(intensityAt(1.0, 16, 'phase') - 256.0) < 1e-9);
  assert.ok(Math.abs(intensityAt(1.0, 16, 'phase') / intensityAt(1.0, 16, 'amp') - 4.0) < 1e-11);
});

// 5. Odd higher-order foci at f/3 and f/5 are bright constructive peaks
check('Odd higher-order foci at f/3 and f/5 produce strong constructive peaks', () => {
  assert.ok(intensityAt(1 / 3, 16, 'amp') > 60);
  assert.ok(intensityAt(1 / 5, 16, 'amp') > 55);
});

// 6. Even sub-foci at f/2 and f/4 destructively cancel to ~0
check('Even sub-foci at f/2 and f/4 destructively cancel near zero', () => {
  assert.ok(intensityAt(0.5, 16, 'amp') < 0.05);
  assert.ok(intensityAt(0.25, 16, 'amp') < 0.05);
});

// 7. Open circular aperture with even N zones cancels at z=f
check('Unmasked even-N circular aperture cancels to ~0 at z=f', () => {
  assert.ok(intensityAt(1.0, 16, 'open') < 1e-9);
});

console.log(`ALL ${passed}/7 FRESNEL-ZONE-PLATE CHECKS PASSED`);
