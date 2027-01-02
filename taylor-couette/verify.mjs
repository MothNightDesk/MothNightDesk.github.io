// Verification script for Exhibit 190: Taylor-Couette Rotating Cylinder Vortices
function couetteAB(w1, w2, eta) {
  const e2 = eta * eta;
  return {
    A: (w2 - w1 * e2) / (1 - e2),
    B: (w1 - w2) * e2 / (1 - e2)
  };
}
function vTheta(r, w1, w2, eta) {
  const { A, B } = couetteAB(w1, w2, eta);
  return A * r + B / r;
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

// 1. No-slip boundary conditions at r = R1 = eta and r = R2 = 1
const eta = 0.72, w1 = 4.2, w2 = -1.5;
assert('Inner wall no-slip v_theta(R1) = Omega_1 * R1', Math.abs(vTheta(eta, w1, w2, eta) - w1 * eta) < 1e-12, `diff=${vTheta(eta, w1, w2, eta) - w1 * eta}`);
assert('Outer wall no-slip v_theta(R2) = Omega_2 * R2', Math.abs(vTheta(1.0, w1, w2, eta) - w2 * 1.0) < 1e-12, `diff=${vTheta(1.0, w1, w2, eta) - w2}`);

// 2. Solid-body rotation when Omega_1 = Omega_2 => B = 0 and v_theta(r) = Omega * r
const sb = couetteAB(3.0, 3.0, 0.72);
assert('Solid-body rotation has B = 0 and A = Omega', Math.abs(sb.B) < 1e-12 && Math.abs(sb.A - 3.0) < 1e-12, `A=${sb.A}, B=${sb.B}`);

// 3. Exact Navier-Stokes azimuthal equilibrium: d/dr[(1/r) d(r v_theta)/dr] = 0
const r0 = 0.85, dr = 1e-5;
const f = r => r * vTheta(r, w1, w2, eta);
const d1p = (f(r0 + dr) - f(r0)) / dr / (r0 + 0.5 * dr);
const d1m = (f(r0) - f(r0 - dr)) / dr / (r0 - 0.5 * dr);
const nsRes = (d1p - d1m) / dr;
assert('Exact circular Couette Navier-Stokes residual = 0', Math.abs(nsRes) < 1e-4, `res=${nsRes.toExponential(2)}`);

// 4. Rayleigh discriminant Phi = (1/r^3) d(L^2)/dr is positive iff Omega_2 > eta^2 * Omega_1 (for Omega_1 > 0)
const L = (r, om1, om2) => r * vTheta(r, om1, om2, eta);
const dL2_unstable = (Math.pow(L(0.86, 4.0, 0.0), 2) - Math.pow(L(0.84, 4.0, 0.0), 2)) / 0.02;
const dL2_stable   = (Math.pow(L(0.86, 3.0, 3.2), 2) - Math.pow(L(0.84, 3.0, 3.2), 2)) / 0.02;
assert('Rayleigh unstable (w2=0) has d(L^2)/dr < 0', dL2_unstable < 0, `dL2=${dL2_unstable.toFixed(4)}`);
assert('Rayleigh stable (w2 > eta^2 w1) has d(L^2)/dr > 0', dL2_stable > 0, `dL2=${dL2_stable.toFixed(4)}`);

// 5. Rayleigh stability boundary occurs identically at mu = Omega_2/Omega_1 = eta^2 (constant L(r) => A = 0)
const onBoundary = couetteAB(4.0, 4.0 * eta * eta, eta);
assert('Rayleigh boundary mu = eta^2 gives potential vortex A = 0', Math.abs(onBoundary.A) < 1e-12, `A=${onBoundary.A}`);

const passed = checks.filter(c => c.pass).length;
console.log(`taylor-couette: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
