import assert from 'node:assert/strict';

const E2_4PIEPS0 = 1.4399645;
const d0Of = (Z1, Z2, E) => (Z1 * Z2 * E2_4PIEPS0) / E;
const thetaOf = (b, d0) => 2 * Math.atan2(d0, 2 * b);
const rMinOf = (b, d0) => 0.5 * d0 * (1 + Math.sqrt(1 + (2 * b / d0) ** 2));
const dSigma = (th, d0) => ((0.25 * d0) ** 2) / (Math.sin(0.5 * th) ** 4);

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

const d0Au = d0Of(2, 79, 5.5);

// 1. Head-on closest approach for 5.5 MeV alpha on Gold (Z=79) is ~41.37 fm
check('5.5 MeV alpha on Au-79 head-on closest approach d_0 = 41.37 fm', () => {
  assert.ok(Math.abs(d0Au - 41.366) < 0.02, `d0Au=${d0Au}`);
});

// 2. Exact 90-degree scattering occurs at b = d_0 / 2
check('Exact 90-degree scattering occurs at impact parameter b = d_0 / 2', () => {
  const th = thetaOf(0.5 * d0Au, d0Au);
  assert.ok(Math.abs(th - Math.PI / 2) < 1e-12);
});

// 3. Head-on limit b -> 0 gives theta = pi and r_min = d_0
check('Head-on limit b -> 0 gives exact backscatter theta = pi and r_min = d_0', () => {
  assert.ok(Math.abs(thetaOf(0, d0Au) - Math.PI) < 1e-12);
  assert.ok(Math.abs(rMinOf(0, d0Au) - d0Au) < 1e-12);
});

// 4. Rutherford differential cross-section matches exact Jacobian (b/sin(theta)) |db/dtheta|
check('Differential cross-section dsigma/dOmega matches Jacobian (b/sin theta)|db/dtheta|', () => {
  const b = 30.0, h = 1e-4;
  const th = thetaOf(b, d0Au);
  const dthdb = (thetaOf(b + h, d0Au) - thetaOf(b - h, d0Au)) / (2 * h);
  const jac = (b / Math.sin(th)) / Math.abs(dthdb);
  assert.ok(Math.abs(jac - dSigma(th, d0Au)) / jac < 1e-6);
});

// 5. Energy & charge scaling: dsigma/dOmega ~ Z2^2 / E^2
check('Rutherford cross-section scales as Z2^2 / E^2', () => {
  const s1 = dSigma(Math.PI / 3, d0Of(2, 40, 5.0));
  const s2 = dSigma(Math.PI / 3, d0Of(2, 80, 5.0));
  const s3 = dSigma(Math.PI / 3, d0Of(2, 40, 10.0));
  assert.ok(Math.abs(s2 / s1 - 4.0) < 1e-12);
  assert.ok(Math.abs(s1 / s3 - 4.0) < 1e-12);
});

// 6. Angular integral int_{pi/2}^{pi} (dsigma/dOmega) 2*pi*sin(theta) dtheta = pi*(d0/2)^2
check('Integrated backscatter cross-section (>90 deg) equals pi*(d_0/2)^2', () => {
  const M = 1000, a = Math.PI / 2, b = Math.PI, h = (b - a) / M;
  let sum = 0;
  for (let i = 0; i <= M; i++) {
    const th = a + i * h;
    const w = (i === 0 || i === M) ? 1 : (i % 2 === 0 ? 2 : 4);
    sum += w * dSigma(th, d0Au) * 2 * Math.PI * Math.sin(th);
  }
  const integral = (h / 3) * sum;
  const exact = Math.PI * (0.5 * d0Au) ** 2;
  assert.ok(Math.abs(integral - exact) / exact < 1e-5, `int=${integral}, exact=${exact}`);
});

// 7. Closest approach identity r_min = (d0/2)*(1 + 1/sin(theta/2))
check('Closest approach identity r_min(b) = (d_0/2)*(1 + csc(theta/2))', () => {
  for (const b of [8, 25, 65]) {
    const th = thetaOf(b, d0Au);
    const rhs = 0.5 * d0Au * (1 + 1 / Math.sin(0.5 * th));
    assert.ok(Math.abs(rMinOf(b, d0Au) - rhs) < 1e-11);
  }
});

console.log(`ALL ${passed}/7 COULOMB-RUTHERFORD CHECKS PASSED`);
