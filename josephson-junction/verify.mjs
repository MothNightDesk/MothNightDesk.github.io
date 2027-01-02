// Verification script for Exhibit 186: Josephson Superconducting Junction & Shapiro Steps
function stepRCSJ(phi, dphi, tau, dt, idc, irf, om, bc) {
  const accel = (p, dp, t) => (idc + irf * Math.sin(om * t) - Math.sin(p) - dp) / bc;
  const k1p = dphi, k1v = accel(phi, dphi, tau);
  const k2p = dphi + 0.5 * dt * k1v, k2v = accel(phi + 0.5 * dt * k1p, k2p, tau + 0.5 * dt);
  const k3p = dphi + 0.5 * dt * k2v, k3v = accel(phi + 0.5 * dt * k2p, k3p, tau + 0.5 * dt);
  const k4p = dphi + dt * k3v, k4v = accel(phi + dt * k3p, k4p, tau + dt);
  return [
    phi + (dt / 6) * (k1p + 2 * k2p + 2 * k3p + k4p),
    dphi + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v)
  ];
}

function avgV(idc, irf, om, bc, warmup = 1500, meas = 2500) {
  let p = 0.2, dp = 0, t = 0;
  const dt = Math.min(0.02, 0.2 * bc);
  for (let i = 0; i < warmup; i++) { [p, dp] = stepRCSJ(p, dp, t, dt, idc, irf, om, bc); t += dt; }
  const steps = irf > 0 ? Math.round((20 * 2 * Math.PI / om) / dt) : meas;
  const p0 = p, t0 = t;
  for (let i = 0; i < steps; i++) { [p, dp] = stepRCSJ(p, dp, t, dt, idc, irf, om, bc); t += dt; }
  return { v: (p - p0) / (t - t0), phiEnd: p };
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

// 1. Subcritical DC bias (i_dc = 0.65 < 1) gives exact zero voltage and phi = arcsin(0.65)
const sub = avgV(0.65, 0, 0.8, 0.1);
assert('Subcritical i_dc=0.65 has zero voltage', Math.abs(sub.v) < 1e-4, `V=${sub.v}`);
assert('Subcritical phase locks to arcsin(i_dc)', Math.abs(Math.sin(sub.phiEnd) - 0.65) < 1e-3, `sin(phi)=${Math.sin(sub.phiEnd).toFixed(4)}`);

// 2. Overdamped analytical IV curve: <V> = sqrt(i_dc^2 - 1) for i_dc > 1
const over15 = avgV(1.5, 0, 0.8, 0.04, 2000, 4000);
const exact15 = Math.sqrt(1.5 * 1.5 - 1);
assert('Overdamped i_dc=1.5 matches sqrt(i_dc^2 - 1)', Math.abs(over15.v - exact15) < 0.02, `V=${over15.v.toFixed(4)}, exact=${exact15.toFixed(4)}`);

// 3. Overdamped i_dc=2.2 matches sqrt(2.2^2 - 1)
const over22 = avgV(2.2, 0, 0.8, 0.04, 2000, 4000);
const exact22 = Math.sqrt(2.2 * 2.2 - 1);
assert('Overdamped i_dc=2.2 matches sqrt(i_dc^2 - 1)', Math.abs(over22.v - exact22) < 0.02, `V=${over22.v.toFixed(4)}, exact=${exact22.toFixed(4)}`);

// 4. Shapiro step n=1 locks <V> = Omega under RF drive (i_rf=1.15, om=0.80)
const shapA = avgV(1.18, 1.15, 0.80, 0.10, 2000, 3500);
const shapB = avgV(1.30, 1.15, 0.80, 0.10, 2000, 3500);
assert('RF drive locks n=1 Shapiro plateau at <V> = Omega = 0.80', Math.abs(shapA.v - 0.80) < 0.015 && Math.abs(shapB.v - 0.80) < 0.015, `VA=${shapA.v.toFixed(4)}, VB=${shapB.v.toFixed(4)}`);

// 5. Higher RF frequency shifts Shapiro step proportionally (om=1.20 => <V>=1.20)
const shap12 = avgV(1.65, 1.45, 1.20, 0.10, 2000, 3500);
assert('Shapiro step scales linearly with RF frequency (V = 1.20)', Math.abs(shap12.v - 1.20) < 0.02, `V=${shap12.v.toFixed(4)}`);

// 6. Flux quantum h/(2e) = 2.067833848e-15 Wb
const phi0 = 6.62607015e-34 / (2 * 1.602176634e-19);
assert('Magnetic flux quantum Phi_0 = 2.0678e-15 Wb', Math.abs(phi0 - 2.0678338e-15) < 1e-21, `Phi0=${phi0.toExponential(6)}`);

const passed = checks.filter(c => c.pass).length;
console.log(`josephson-junction: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
