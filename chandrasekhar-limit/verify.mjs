import assert from 'node:assert/strict';

const OMEGA_3 = 2.01823595;

function solveWhiteDwarf(x0, mu = 2.0) {
  const y0 = Math.sqrt(1 + x0 * x0);
  const invY02 = 1 / (y0 * y0);
  const phiSurf = 1 / y0;
  const h = 0.005;
  let eta = 1e-4;
  const c0 = Math.pow(Math.max(0, 1 - invY02), 1.5);
  let phi = 1 - (c0 / 6) * eta * eta;
  let dphi = -(c0 / 3) * eta;

  const deriv = (e, p, dp) => {
    const diff = p * p - invY02;
    const src = diff > 0 ? Math.pow(diff, 1.5) : 0;
    return [dp, -src - (2 / e) * dp];
  };

  for (let step = 0; step < 6000; step++) {
    const [k1p, k1d] = deriv(eta, phi, dphi);
    const [k2p, k2d] = deriv(eta + 0.5 * h, phi + 0.5 * h * k1p, dphi + 0.5 * h * k1d);
    const [k3p, k3d] = deriv(eta + 0.5 * h, phi + 0.5 * h * k2p, dphi + 0.5 * h * k2d);
    const [k4p, k4d] = deriv(eta + h, phi + h * k3p, dphi + h * k3d);
    const nextEta = eta + h;
    const nextPhi = phi + (h / 6) * (k1p + 2 * k2p + 2 * k3p + k4p);
    const nextDphi = dphi + (h / 6) * (k1d + 2 * k2d + 2 * k3d + k4d);
    if (nextPhi <= phiSurf) {
      const frac = (phi - phiSurf) / Math.max(1e-12, phi - nextPhi);
      eta += frac * h;
      dphi += frac * (nextDphi - dphi);
      break;
    }
    eta = nextEta; phi = nextPhi; dphi = nextDphi;
  }

  const omega = -eta * eta * dphi;
  const mCh = 5.76 / (mu * mu);
  const massSolar = mCh * (omega / OMEGA_3);
  const radiusKm = (7713.0 / mu) * (eta / y0);
  return { eta1: eta, omega, massSolar, radiusKm, mCh };
}

function gammaOfX(x) {
  const s = Math.sqrt(1 + x * x);
  const f = x * (2 * x * x - 3) * s + 3 * Math.asinh(x);
  const df = (8 * Math.pow(x, 4)) / s;
  return (x * df) / (3 * f);
}

let passed = 0;
const check = (name, fn) => { fn(); passed++; };

check('Ultra-relativistic limit (x0 = 40) converges to Lane-Emden n=3 (omega -> 2.0182, M -> 1.44 M_sun)', () => {
  const s = solveWhiteDwarf(40, 2.0);
  assert.ok(Math.abs(s.omega - OMEGA_3) < 0.015, `omega=${s.omega}`);
  assert.ok(Math.abs(s.massSolar - 1.44) < 0.02, `M=${s.massSolar}`);
});

check('Mass strictly increases with central Fermi momentum x0', () => {
  const s1 = solveWhiteDwarf(0.5, 2.0);
  const s2 = solveWhiteDwarf(2.0, 2.0);
  const s3 = solveWhiteDwarf(8.0, 2.0);
  assert.ok(s1.massSolar < s2.massSolar && s2.massSolar < s3.massSolar);
});

check('Radius strictly decreases as white dwarf mass increases', () => {
  const s1 = solveWhiteDwarf(0.5, 2.0);
  const s2 = solveWhiteDwarf(2.0, 2.0);
  const s3 = solveWhiteDwarf(8.0, 2.0);
  assert.ok(s1.radiusKm > s2.radiusKm && s2.radiusKm > s3.radiusKm);
});

check('Sirius B benchmark (~1.0 M_sun has Earth-like radius ~4800-6500 km)', () => {
  const s = solveWhiteDwarf(2.65, 2.0);
  assert.ok(s.massSolar > 0.95 && s.massSolar < 1.10, `M=${s.massSolar}`);
  assert.ok(s.radiusKm > 4500 && s.radiusKm < 6500, `R=${s.radiusKm}`);
});

check('Chandrasekhar limit scales as 1 / mu_e^2', () => {
  const s2 = solveWhiteDwarf(30, 2.0);
  const sFe = solveWhiteDwarf(30, 2.15);
  const ratio = s2.massSolar / sFe.massSolar;
  const expected = (2.15 / 2.0) ** 2;
  assert.ok(Math.abs(ratio - expected) < 1e-3);
});

check('Non-relativistic adiabatic index gamma(x << 1) -> 5/3', () => {
  assert.ok(Math.abs(gammaOfX(0.02) - 5 / 3) < 1e-3);
});

check('Ultra-relativistic adiabatic index gamma(x >> 1) -> 4/3', () => {
  assert.ok(Math.abs(gammaOfX(100) - 4 / 3) < 1e-3);
});

console.log(`chandrasekhar-limit verify: ${passed}/7 checks passed`);
