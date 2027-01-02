// Verification script for Exhibit 187: Fermi-Dirac Degenerate Electron Gas
function fd(e, mu, t) {
  const x = (e - mu) / Math.max(1e-6, t);
  if (x > 60) return 0;
  if (x < -60) return 1;
  return 1 / (Math.exp(x) + 1);
}

function solveMu(t) {
  const eMax = Math.max(8.0, 1.5 + 16 * t);
  const N = 400;
  function integral(mu) {
    let s = 0;
    const du = Math.sqrt(eMax) / N;
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) * du;
      s += 2 * u * u * fd(u * u, mu, t) * du;
    }
    return s;
  }
  let lo = -12 * t - 2, hi = 1.05;
  for (let it = 0; it < 50; it++) {
    const mid = 0.5 * (lo + hi);
    if (integral(mid) > 2 / 3) hi = mid; else lo = mid;
  }
  return 0.5 * (lo + hi);
}

function meanEnergy(t, mu) {
  const eMax = Math.max(8.0, 1.5 + 16 * t);
  const N = 400;
  const du = Math.sqrt(eMax) / N;
  let s = 0;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) * du;
    s += 2 * u * u * (u * u) * fd(u * u, mu, t) * du;
  }
  return 1.5 * s;
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

// 1. Occupancy at E = mu is identically 1/2
assert('f(mu) === 0.5 identically', fd(0.95, 0.95, 0.15) === 0.5, `f=${fd(0.95, 0.95, 0.15)}`);

// 2. Ground state (T -> 0): mu -> 1.0 and mean energy <E>/E_F -> 3/5 = 0.600
const muLow = solveMu(0.01);
const uLow = meanEnergy(0.01, muLow);
assert('T/T_F=0.01 gives mu -> 1.0', Math.abs(muLow - 1.0) < 0.002, `mu=${muLow.toFixed(5)}`);
assert('Ground state mean energy <E>/E_F = 3/5 = 0.600', Math.abs(uLow - 0.6) < 0.002, `u=${uLow.toFixed(5)}`);

// 3. Sommerfeld expansion: mu(0.15) matches 1 - (pi^2/12)*0.15^2 within 0.003
const mu015 = solveMu(0.15);
const muSomm = 1 - (Math.PI * Math.PI / 12) * 0.15 * 0.15;
assert('Sommerfeld mu(0.15) agrees with exact solver', Math.abs(mu015 - muSomm) < 0.003, `exact=${mu015.toFixed(4)}, somm=${muSomm.toFixed(4)}`);

// 4. Chemical potential crosses zero near T/T_F ~ 0.989
const mu099 = solveMu(0.989);
assert('Chemical potential crosses zero near T/T_F ≈ 0.989', Math.abs(mu099) < 0.015, `mu(0.989)=${mu099.toFixed(4)}`);

// 5. Sommerfeld linear heat capacity Cv/(N k_B) ≈ (pi^2/2)*(T/T_F) at T/T_F = 0.06
const dt = 0.002;
const cv006 = (meanEnergy(0.06 + dt, solveMu(0.06 + dt)) - meanEnergy(0.06 - dt, solveMu(0.06 - dt))) / (2 * dt);
const cvSomm = (Math.PI * Math.PI / 2) * 0.06;
assert('Linear Sommerfeld Cv at T/T_F=0.06 matches (pi^2/2)(T/T_F)', Math.abs(cv006 - cvSomm) < 0.02, `cv=${cv006.toFixed(4)}, somm=${cvSomm.toFixed(4)}`);

// 6. High-temperature classical limit: Cv -> 3/2 = 1.50
const cvHigh = (meanEnergy(3.05, solveMu(3.05)) - meanEnergy(2.95, solveMu(2.95))) / 0.10;
assert('High-T classical heat capacity approaches 3/2', Math.abs(cvHigh - 1.5) < 0.04, `cv(3.0)=${cvHigh.toFixed(4)}`);

const passed = checks.filter(c => c.pass).length;
console.log(`fermi-dirac: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
