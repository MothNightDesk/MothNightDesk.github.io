// Verification script for Exhibit 185: Rayleigh-Benard Thermal Convection Rolls
const RA_C = 27 * Math.pow(Math.PI, 4) / 4;
const K_C = Math.PI / Math.SQRT2;
const B_GEOM = 8 / 3;

function marginalRa(k) {
  const t = k * k + Math.PI * Math.PI;
  return (t * t * t) / (k * k);
}

function integrateLorenz(r, pr, steps = 4000, dt = 0.005) {
  let X = 1.0, Y = 1.0, Z = 1.0;
  const deriv = (x, y, z) => [pr * (y - x), x * (r - z) - y, x * y - B_GEOM * z];
  for (let i = 0; i < steps; i++) {
    const [dx1, dy1, dz1] = deriv(X, Y, Z);
    const [dx2, dy2, dz2] = deriv(X + 0.5 * dt * dx1, Y + 0.5 * dt * dy1, Z + 0.5 * dt * dz1);
    const [dx3, dy3, dz3] = deriv(X + 0.5 * dt * dx2, Y + 0.5 * dt * dy2, Z + 0.5 * dt * dz2);
    const [dx4, dy4, dz4] = deriv(X + dt * dx3, Y + dt * dy3, Z + dt * dz3);
    X += (dt / 6) * (dx1 + 2 * dx2 + 2 * dx3 + dx4);
    Y += (dt / 6) * (dy1 + 2 * dy2 + 2 * dy3 + dy4);
    Z += (dt / 6) * (dz1 + 2 * dz2 + 2 * dz3 + dz4);
  }
  return { X, Y, Z };
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

// 1. Critical free-slip Rayleigh number Ra_c = 27*pi^4/4 = 657.51136...
assert('Free-slip Ra_c = 657.511', Math.abs(RA_C - 657.511364) < 1e-4, `Ra_c=${RA_C.toFixed(6)}`);

// 2. Marginal stability curve attains exact global minimum Ra_c at k_c = pi/sqrt(2)
assert('marginalRa(k_c) === Ra_c', Math.abs(marginalRa(K_C) - RA_C) < 1e-9, `diff=${marginalRa(K_C) - RA_C}`);
assert('k_c is strict local minimum', marginalRa(K_C - 0.1) > RA_C && marginalRa(K_C + 0.1) > RA_C, `left=${marginalRa(K_C - 0.1).toFixed(2)}, right=${marginalRa(K_C + 0.1).toFixed(2)}`);

// 3. Subcritical regime (r = 0.7 < 1) decays to pure conduction (X=Y=Z=0, Nu=1)
const sub = integrateLorenz(0.7, 10, 6500, 0.005);
assert('Subcritical r=0.7 decays to conduction (X,Y,Z -> 0)', Math.hypot(sub.X, sub.Y, sub.Z) < 1e-3, `norm=${Math.hypot(sub.X, sub.Y, sub.Z).toExponential(2)}`);

// 4. Supercritical steady rolls (r = 3.2) converge to pitchfork fixed point X = sqrt(b*(r-1)), Z = r-1
const sup = integrateLorenz(3.2, 10, 6000, 0.005);
const expectedX = Math.sqrt(B_GEOM * (3.2 - 1));
assert('Supercritical r=3.2 converges to pitchfork X = sqrt(b(r-1))', Math.abs(Math.abs(sup.X) - expectedX) < 1e-3, `X=${sup.X.toFixed(4)}, exp=${expectedX.toFixed(4)}`);
assert('Supercritical r=3.2 Z = r - 1', Math.abs(sup.Z - 2.2) < 1e-3, `Z=${sup.Z.toFixed(4)}`);

// 5. Steady Nusselt number Nu = 1 + 2(1 - 1/r) > 1 above threshold
const nuSteady = 1 + 2 * sup.Z / 3.2;
const nuExact = 1 + 2 * (1 - 1 / 3.2);
assert('Steady Nusselt Nu = 1 + 2(1 - 1/r)', Math.abs(nuSteady - nuExact) < 1e-3 && nuSteady > 2.3, `Nu=${nuSteady.toFixed(4)}`);

// 6. Hopf bifurcation threshold for Pr=10, b=8/3 is r_H = 24.7368...
const rHopf = 10 * (10 + B_GEOM + 3) / (10 - B_GEOM - 1);
assert('Subcritical Hopf threshold r_H = 24.74 at Pr=10', Math.abs(rHopf - 24.736842) < 1e-3, `r_H=${rHopf.toFixed(4)}`);

const passed = checks.filter(c => c.pass).length;
console.log(`rayleigh-benard: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
