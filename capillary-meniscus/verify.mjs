import assert from 'node:assert/strict';

const G = 9.81;
const jurinH = (gamma, thetaDeg, rho, R) => (2 * gamma * Math.cos(thetaDeg * Math.PI / 180)) / (rho * G * R);
const capLength = (gamma, rho) => Math.sqrt(gamma / (rho * G));
const wallHeight = (gamma, thetaDeg, rho) => {
  const th = thetaDeg * Math.PI / 180;
  const lc = capLength(gamma, rho);
  return (thetaDeg <= 90 ? 1 : -1) * Math.SQRT2 * lc * Math.sqrt(1 - Math.sin(th));
};

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Water capillary length at 20 C is ~2.724 mm
check('Water capillary length sqrt(gamma / rho*g) = 2.724 mm', () => {
  const lcMm = capLength(0.0728, 1000) * 1000;
  assert.ok(Math.abs(lcMm - 2.724) < 0.01, `lcMm=${lcMm}`);
});

// 2. Jurin 1/R inverse scaling law
check('Jurin capillary rise scales inversely with tube radius R', () => {
  const h1 = jurinH(0.0728, 0, 1000, 0.5e-3);
  const h2 = jurinH(0.0728, 0, 1000, 1.0e-3);
  assert.ok(Math.abs(h1 / h2 - 2.0) < 1e-12);
});

// 3. Hydrophilic water rises (+), hydrophobic mercury depresses (-)
check('Water (theta=10 deg) rises positively; Mercury (theta=140 deg) depresses negatively', () => {
  assert.ok(jurinH(0.0728, 10, 1000, 1e-3) > 0.014);
  assert.ok(jurinH(0.4865, 140, 13546, 1e-3) < -0.005);
});

// 4. Neutral wetting theta = 90 deg yields exact zero capillary rise and zero wall climb
check('Neutral contact angle theta = 90 deg gives zero rise and zero wall meniscus', () => {
  assert.ok(Math.abs(jurinH(0.0728, 90, 1000, 1e-3)) < 1e-15);
  assert.ok(Math.abs(wallHeight(0.0728, 90, 1000)) < 1e-15);
});

// 5. Hydrostatic force balance rho*g*h*pi*R^2 = 2*pi*R*gamma*cos(theta)
check('Exact hydrostatic weight equals upward surface tension rim force', () => {
  const gamma = 0.0728, th = 22, rho = 1000, R = 0.8e-3;
  const h = jurinH(gamma, th, rho, R);
  const weight = rho * G * h * Math.PI * R * R;
  const rimForce = 2 * Math.PI * R * gamma * Math.cos(th * Math.PI / 180);
  assert.ok(Math.abs(weight - rimForce) < 1e-14);
});

// 6. Complete wetting wall meniscus height y_0(0 deg) = sqrt(2) * l_c
check('Complete wetting wall meniscus height equals sqrt(2) * l_c', () => {
  const lc = capLength(0.0728, 1000);
  const y0 = wallHeight(0.0728, 0, 1000);
  assert.ok(Math.abs(y0 - Math.SQRT2 * lc) < 1e-12);
});

// 7. Bond number Bo = (R / l_c)^2 = rho*g*R^2 / gamma
check('Bond number Bo = (R/l_c)^2 matches dimensionless rho*g*R^2/gamma', () => {
  const gamma = 0.0728, rho = 1000, R = 1.5e-3;
  const bo1 = (R / capLength(gamma, rho)) ** 2;
  const bo2 = (rho * G * R * R) / gamma;
  assert.ok(Math.abs(bo1 - bo2) < 1e-12);
});

console.log(`ALL ${passed}/7 CAPILLARY-MENISCUS CHECKS PASSED`);
