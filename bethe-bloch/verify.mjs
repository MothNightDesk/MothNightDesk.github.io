// Verification script for Exhibit 181: Bethe-Bloch Stopping Power & Bragg Peak
const K_CONST = 0.307075;
const M_E = 0.51099895;

const PROJECTILES = {
  proton: { z: 1, mass: 938.272, A_u: 1 },
  alpha:  { z: 2, mass: 3727.38, A_u: 4 },
  carbon: { z: 6, mass: 11177.9, A_u: 12 },
  muon:   { z: 1, mass: 105.658, A_u: 0.1126 }
};

const MATERIALS = {
  water:   { Z_A: 0.55509, rho: 1.000, I_eV: 75.0,  C_d: 3.50, X0: 0.24, X1: 2.80, a_d: 0.091, m_d: 3.48 },
  lead:    { Z_A: 0.39575, rho: 11.35, I_eV: 823.0, C_d: 6.20, X0: 0.38, X1: 3.81, a_d: 0.094, m_d: 3.16 }
};

function densityEffect(bg, mat) {
  const X = Math.log10(Math.max(bg, 1e-6));
  if (X < mat.X0) return 0;
  if (X < mat.X1) return 4.6052 * X - mat.C_d + mat.a_d * Math.pow(mat.X1 - X, mat.m_d);
  return 4.6052 * X - mat.C_d;
}

function stoppingPower(T_total, proj, mat) {
  const M = proj.mass;
  const gamma = 1 + T_total / M;
  const beta2 = Math.max(1e-6, 1 - 1 / (gamma * gamma));
  const beta = Math.sqrt(beta2);
  const bg = beta * gamma;
  const ratio = M_E / M;
  const Tmax = (2 * M_E * beta2 * gamma * gamma) / (1 + 2 * gamma * ratio + ratio * ratio);
  const I_MeV = mat.I_eV * 1e-6;
  const arg = (2 * M_E * beta2 * gamma * gamma * Tmax) / (I_MeV * I_MeV);
  const delta = densityEffect(bg, mat);
  let bracket = 0.5 * Math.log(Math.max(arg, 1.05)) - beta2 - 0.5 * delta;
  if (bracket < 0.08) bracket = 0.08;
  const zEff = proj.z * (1 - Math.exp(-125 * beta * Math.pow(proj.z, -2 / 3)));
  const massS = K_CONST * zEff * zEff * mat.Z_A / beta2 * bracket;
  return { massS, linearS: massS * mat.rho, beta, gamma, bg };
}

function csdaRange(ePerU, proj, mat) {
  const T0 = ePerU * proj.A_u;
  let E = T0, x = 0;
  for (let i = 0; i < 2400 && E > 0.05 * proj.A_u; i++) {
    const dE = Math.min(E - 0.02 * proj.A_u, Math.max(T0 * 0.0007, Math.min(E * 0.015, T0 * 0.006)));
    if (dE <= 0) break;
    const spMid = stoppingPower(Math.max(0.02 * proj.A_u, E - 0.5 * dE), proj, mat).linearS;
    x += dE / spMid;
    E -= dE;
  }
  return x;
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

// 1. Proton MIP in water is ~1.99 MeV/cm at beta*gamma ~ 3-4
let minS = Infinity, minBG = 0;
for (let i = 0; i <= 200; i++) {
  const bg = Math.pow(10, -0.5 + (i / 200) * 3.0);
  const T = (Math.sqrt(1 + bg * bg) - 1) * PROJECTILES.proton.mass;
  const sp = stoppingPower(T, PROJECTILES.proton, MATERIALS.water).linearS;
  if (sp < minS) { minS = sp; minBG = bg; }
}
assert('Proton MIP in water (~2.0 MeV/cm)', minS > 1.75 && minS < 2.25, `minS=${minS.toFixed(3)}`);
assert('MIP occurs near beta*gamma ~ 3–4', minBG > 2.5 && minBG < 5.0, `minBG=${minBG.toFixed(2)}`);

// 2. 150 MeV proton CSDA range in water is ~15.8 cm (NIST PSTAR = 15.77 cm)
const r150 = csdaRange(150, PROJECTILES.proton, MATERIALS.water);
assert('150 MeV proton range in water (~15.8 cm)', r150 > 14.2 && r150 < 17.5, `R=${r150.toFixed(2)} cm`);

// 3. z^2 scaling: alpha at same beta (150 MeV/u) has ~4x stopping power of proton
const spP = stoppingPower(150, PROJECTILES.proton, MATERIALS.water).linearS;
const spA = stoppingPower(150 * 4, PROJECTILES.alpha, MATERIALS.water).linearS;
assert('Alpha/Proton z^2 stopping ratio (~4.0)', Math.abs(spA / spP - 4.0) < 0.08, `ratio=${(spA / spP).toFixed(3)}`);

// 4. Higher density absorber (lead) has shorter range than water
const rLead = csdaRange(150, PROJECTILES.proton, MATERIALS.lead);
assert('Lead range << Water range', rLead > 0.5 && rLead < r150 * 0.25, `R_Pb=${rLead.toFixed(2)} cm`);

// 5. Bragg peak exceeds entry stopping power (low E >> high E)
const spLow = stoppingPower(2.0, PROJECTILES.proton, MATERIALS.water).linearS;
assert('Low-energy Bragg spike >> 150 MeV entry', spLow > spP * 15, `spLow=${spLow.toFixed(1)}, spEntry=${spP.toFixed(2)}`);

// 6. Relativistic rise above MIP (beta*gamma = 100 > MIP)
const T100 = (Math.sqrt(1 + 100 * 100) - 1) * PROJECTILES.proton.mass;
const spRel = stoppingPower(T100, PROJECTILES.proton, MATERIALS.water).linearS;
assert('Relativistic rise above MIP', spRel > minS * 1.15, `spRel=${spRel.toFixed(3)}, MIP=${minS.toFixed(3)}`);

const passed = checks.filter(c => c.pass).length;
console.log(`bethe-bloch: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
