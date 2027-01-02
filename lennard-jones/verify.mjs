// Verification script for Exhibit 182: Lennard-Jones 12-6 Fluid & Virial State
function ljV(r, eps = 1, sig = 1) {
  const sr6 = Math.pow(sig / r, 6);
  return 4 * eps * (sr6 * sr6 - sr6);
}
function ljF(r, eps = 1, sig = 1) {
  const sr6 = Math.pow(sig / r, 6);
  return (24 * eps / r) * (2 * sr6 * sr6 - sr6);
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

// 1. Zero crossing at r = sigma
assert('V(sigma) = 0', Math.abs(ljV(1.0)) < 1e-12, `V(1)=${ljV(1.0)}`);

// 2. Minimum at r_m = 2^(1/6) with V(r_m) = -eps and F(r_m) = 0
const rm = Math.pow(2, 1 / 6);
assert('Minimum V(r_m) = -eps', Math.abs(ljV(rm) + 1.0) < 1e-12, `V(rm)=${ljV(rm)}`);
assert('Zero force at r_m', Math.abs(ljF(rm)) < 1e-12, `F(rm)=${ljF(rm)}`);

// 3. Inflection point at r_inf = (26/7)^(1/6) has maximum attractive force
const rInf = Math.pow(26 / 7, 1 / 6);
const fInf = ljF(rInf);
assert('Maximum attractive force at r_inf', fInf < ljF(rInf - 0.02) && fInf < ljF(rInf + 0.02), `F(rInf)=${fInf.toFixed(4)}`);

// 4. Short-range repulsion (r < r_m => F > 0) and long-range attraction (r > r_m => F < 0)
assert('Repulsive for r < r_m, attractive for r > r_m', ljF(0.95) > 0 && ljF(1.4) < 0, `F(0.95)=${ljF(0.95).toFixed(2)}, F(1.4)=${ljF(1.4).toFixed(3)}`);

// 5. Microcanonical (NVE) Velocity-Verlet energy conservation test on 2-body pair
let x1 = 0, x2 = 1.45, v1 = 0.25, v2 = -0.25;
const dt = 0.002;
const E0 = 0.5 * (v1 * v1 + v2 * v2) + ljV(x2 - x1);
for (let s = 0; s < 500; s++) {
  const fA = ljF(x2 - x1);
  v1 -= 0.5 * fA * dt; v2 += 0.5 * fA * dt;
  x1 += v1 * dt; x2 += v2 * dt;
  const fB = ljF(x2 - x1);
  v1 -= 0.5 * fB * dt; v2 += 0.5 * fB * dt;
}
const E1 = 0.5 * (v1 * v1 + v2 * v2) + ljV(x2 - x1);
assert('Velocity-Verlet conserves pair energy', Math.abs(E1 - E0) < 1e-4, `dE=${(E1 - E0).toExponential(2)}`);

// 6. Second virial coefficient B2(T*) changes sign near Boyle temperature (~3.4 in 3D, ~2.0 in 2D)
function B2_2D(T) {
  let sum = 0;
  const dr = 0.005;
  for (let r = 0.5; r < 8.0; r += dr) {
    const f = Math.exp(-ljV(r) / T) - 1;
    sum += -Math.PI * r * f * dr;
  }
  return sum + Math.PI * 0.5 * 0.5 * 0.5; // hard core < 0.5
}
assert('2D Virial B2 negative at low T*, positive at high T*', B2_2D(0.8) < 0 && B2_2D(4.0) > 0, `B2(0.8)=${B2_2D(0.8).toFixed(2)}, B2(4.0)=${B2_2D(4.0).toFixed(2)}`);

const passed = checks.filter(c => c.pass).length;
console.log(`lennard-jones: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
