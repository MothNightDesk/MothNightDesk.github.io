// Verification script for Exhibit 188: Gravitational Lensing & Einstein Ring
function lens(u) {
  const s = Math.sqrt(u * u + 4);
  const tp = 0.5 * (u + s);
  const tm = 0.5 * (u - s);
  const mtot = (u * u + 2) / (u * s);
  const mp = 0.5 * (mtot + 1);
  const mm = 0.5 * (mtot - 1);
  return { tp, tm, mp, mm, mtot };
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

// 1. Exact lens equation theta^2 - u*theta - 1 = 0 for both images
for (const u of [0.22, 0.7, 1.5]) {
  const q = lens(u);
  const resP = q.tp * q.tp - u * q.tp - 1;
  const resM = q.tm * q.tm - u * q.tm - 1;
  assert(`Lens equation satisfied at u=${u}`, Math.abs(resP) < 1e-12 && Math.abs(resM) < 1e-12, `resP=${resP}, resM=${resM}`);
}

// 2. Vieta product identity: theta_+ * theta_- = -1 (in units of theta_E^2)
const q05 = lens(0.5);
assert('Vieta product theta_+ * theta_- = -theta_E^2', Math.abs(q05.tp * q05.tm + 1) < 1e-12, `prod=${q05.tp * q05.tm}`);

// 3. Exact flux difference identity: mu_+ - |mu_-| === 1 identically for all u > 0
assert('Flux difference mu_+ - |mu_-| === 1', Math.abs((q05.mp - q05.mm) - 1.0) < 1e-12, `diff=${q05.mp - q05.mm}`);

// 4. At u = 1 (source on Einstein ring), total magnification = 3 / sqrt(5) = 1.34164...
const q1 = lens(1.0);
assert('At u=1, total magnification = 3/sqrt(5) ≈ 1.3416', Math.abs(q1.mtot - 3 / Math.sqrt(5)) < 1e-12, `mtot=${q1.mtot.toFixed(6)}`);

// 5. At exact alignment u -> 0, both images converge to the Einstein ring |theta| = 1
const q0 = lens(1e-6);
assert('Exact alignment u->0 gives Einstein ring |theta_±| = theta_E', Math.abs(q0.tp - 1) < 1e-5 && Math.abs(q0.tm + 1) < 1e-5, `tp=${q0.tp}, tm=${q0.tm}`);

const passed = checks.filter(c => c.pass).length;
console.log(`einstein-ring: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
