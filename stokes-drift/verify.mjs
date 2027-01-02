import assert from 'node:assert/strict';

const G = 9.81;
function params(ak, lambda) {
  const k = (2 * Math.PI) / lambda;
  const a = ak / k;
  const omega = Math.sqrt(G * k);
  const c = omega / k;
  const T = (2 * Math.PI) / omega;
  const uS = z => ak * ak * c * Math.exp(2 * k * z);
  return { k, a, omega, c, T, uS };
}

function vel(x, z, t, p) {
  const fac = p.a * p.omega * Math.exp(p.k * z);
  const ph = p.k * x - p.omega * t;
  return { u: fac * Math.cos(ph), w: fac * Math.sin(ph) };
}

function integrateCycle(x0, z0, p, steps = 400) {
  let x = x0, z = z0, t = 0;
  const dt = p.T / steps;
  for (let i = 0; i < steps; i++) {
    const v1 = vel(x, z, t, p);
    const v2 = vel(x + 0.5 * dt * v1.u, z + 0.5 * dt * v1.w, t + 0.5 * dt, p);
    const v3 = vel(x + 0.5 * dt * v2.u, z + 0.5 * dt * v2.w, t + 0.5 * dt, p);
    const v4 = vel(x + dt * v3.u, z + dt * v3.w, t + dt, p);
    x += (dt / 6) * (v1.u + 2 * v2.u + 2 * v3.u + v4.u);
    z += (dt / 6) * (v1.w + 2 * v2.w + 2 * v3.w + v4.w);
    t += dt;
  }
  return { dx: x - x0, dz: z - z0 };
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}/7] ${name}`);
}

// 1. Deep-water dispersion relation omega^2 = g*k and c_g = c/2
check('Deep-water dispersion omega^2 = g*k and group speed c_g = c/2', () => {
  const p = params(0.2, 10.0);
  assert.ok(Math.abs(p.omega * p.omega - G * p.k) < 1e-12);
  const dk = 1e-4;
  const cgNum = (Math.sqrt(G * (p.k + dk)) - Math.sqrt(G * (p.k - dk))) / (2 * dk);
  assert.ok(Math.abs(cgNum - 0.5 * p.c) < 1e-6);
});

// 2. Eulerian velocity field is incompressible (du/dx + dw/dz = 0)
check('Eulerian deep-water velocity field is divergence-free (incompressible)', () => {
  const p = params(0.2, 10.0);
  const h = 1e-4, x = 2.3, z = -1.2, t = 0.7;
  const dudx = (vel(x + h, z, t, p).u - vel(x - h, z, t, p).u) / (2 * h);
  const dwdz = (vel(x, z + h, t, p).w - vel(x, z - h, t, p).w) / (2 * h);
  assert.ok(Math.abs(dudx + dwdz) < 1e-6);
});

// 3. Eulerian velocity field is irrotational (dw/dx - du/dz = 0)
check('Eulerian deep-water velocity field is irrotational (zero vorticity)', () => {
  const p = params(0.2, 10.0);
  const h = 1e-4, x = 2.3, z = -1.2, t = 0.7;
  const dwdx = (vel(x + h, z, t, p).w - vel(x - h, z, t, p).w) / (2 * h);
  const dudz = (vel(x, z + h, t, p).u - vel(x, z - h, t, p).u) / (2 * h);
  assert.ok(Math.abs(dwdx - dudz) < 1e-6);
});

// 4. RK4 Lagrangian drift over 1 cycle matches exact Stokes formula (ak)^2 c e^{2kz} * T
check('RK4 Lagrangian forward drift matches analytic Stokes drift (ak)^2 c e^{2kz} T', () => {
  const p = params(0.05, 10.0); // small steepness; start at x0=lambda/4 so z0 is exact mean depth
  const z0 = -1.5;
  const res = integrateCycle(2.5, z0, p, 500);
  const expected = p.uS(z0) * p.T;
  assert.ok(Math.abs(res.dx - expected) / expected < 0.015, `dx=${res.dx}, exp=${expected}`);
});

// 5. Quadratic steepness scaling u_S ~ (ak)^2
check('Stokes drift scales quadratically with steepness (ak)^2', () => {
  const p1 = params(0.1, 10.0), p2 = params(0.2, 10.0);
  assert.ok(Math.abs(p2.uS(0) / p1.uS(0) - 4.0) < 1e-12);
});

// 6. Exponential depth decay e^{2kz} (twice as fast as orbital radius e^{kz})
check('Stokes drift decays as e^{2kz} with depth', () => {
  const p = params(0.2, 10.0);
  const zHalf = -1 / (2 * p.k);
  assert.ok(Math.abs(p.uS(zHalf) / p.uS(0) - Math.exp(-1)) < 1e-12);
});

// 7. Depth-integrated Stokes volume transport Q_S = int_{-inf}^0 u_S(z) dz = (a^2 omega)/2
check('Depth-integrated Stokes transport equals a^2 * omega / 2', () => {
  const p = params(0.24, 10.0);
  const Qexact = 0.5 * p.a * p.a * p.omega;
  const QfromFormula = p.uS(0) / (2 * p.k);
  assert.ok(Math.abs(QfromFormula - Qexact) < 1e-12);
});

console.log(`ALL ${passed}/7 STOKES-DRIFT CHECKS PASSED`);
