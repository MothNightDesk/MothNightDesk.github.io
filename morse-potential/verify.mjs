// Independent physics verification for Exhibit 176: Morse Anharmonic Potential
const HBAR2_OVER_2U = 0.00209007705; // eV * A^2

function morseV(r, De, a, re) {
  const e = 1 - Math.exp(-a * (r - re));
  return De * e * e;
}

function morseSpectrum(De, a, mu, re) {
  const hwe = 2 * a * Math.sqrt(De * HBAR2_OVER_2U / mu);
  const xe = hwe / (4 * De);
  const lambda = 1 / (2 * xe);
  const vMax = Math.floor(lambda - 0.5);
  const levels = [];
  for (let v = 0; v <= vMax; v++) {
    const n = v + 0.5;
    const E = hwe * n - hwe * xe * n * n;
    const sq = Math.sqrt(E / De);
    levels.push({ v, E, rMin: re - Math.log(1 + sq) / a, rMax: re - Math.log(1 - sq) / a });
  }
  return { hwe, xe, lambda, vMax, levels };
}

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

const De = 4.75, a = 1.94, re = 0.741, mu = 0.5039; // H2
const sp = morseSpectrum(De, a, mu, re);

// 1. Minimum at r = re: V(re) = 0 and dV/dr = 0
const eps = 1e-6;
const dV = (morseV(re + eps, De, a, re) - morseV(re - eps, De, a, re)) / (2 * eps);
check('Equilibrium minimum V(re)=0 & V\'(re)=0', morseV(re, De, a, re) === 0 && Math.abs(dV) < 1e-9, `V(re)=0, dV/dr=${dV.toExponential(2)}`);

// 2. Dissociation asymptote V(r -> inf) -> De
check('Dissociation asymptote V(∞) = De', Math.abs(morseV(25, De, a, re) - De) < 1e-12, `V(25Å) = ${morseV(25, De, a, re).toFixed(6)} eV`);

// 3. Harmonic curvature at equilibrium: d^2V/dr^2 = 2 De a^2
const d2V = (morseV(re + eps, De, a, re) - 2 * morseV(re, De, a, re) + morseV(re - eps, De, a, re)) / (eps * eps);
const exactK = 2 * De * a * a;
check('Harmonic curvature V\'\'(re) = 2 De a²', Math.abs(d2V - exactK) / exactK < 1e-5, `V''=${d2V.toFixed(4)}, 2Dea²=${exactK.toFixed(4)}`);

// 4. All bound states strictly below dissociation De
const allBound = sp.levels.every(lv => lv.E > 0 && lv.E < De);
check('All bound eigenvalues satisfy 0 < E_v < De', allBound, `${sp.levels.length} states, E_max=${sp.levels[sp.levels.length - 1].E.toFixed(4)} < ${De}`);

// 5. Birge-Sponer constant second difference Δ²G = -2 hwe xe
const dG0 = sp.levels[1].E - sp.levels[0].E;
const dG1 = sp.levels[2].E - sp.levels[1].E;
const d2G = dG1 - dG0;
check('Birge–Sponer linear decrement Δ²G = -2 ħω_e x_e', Math.abs(d2G + 2 * sp.hwe * sp.xe) < 1e-12, `Δ²G=${d2G.toFixed(6)}, -2hwe*xe=${(-2 * sp.hwe * sp.xe).toFixed(6)}`);

// 6. Turning points satisfy exact V(rMin) = V(rMax) = E_v
const lv3 = sp.levels[3];
check('Turning points satisfy V(r_min)=V(r_max)=E_v', Math.abs(morseV(lv3.rMin, De, a, re) - lv3.E) < 1e-12 && Math.abs(morseV(lv3.rMax, De, a, re) - lv3.E) < 1e-12, `E3=${lv3.E.toFixed(5)} eV`);

// 7. Anharmonic asymmetry: outer stretch (rMax - re) > inner compression (re - rMin)
check('Anharmonic asymmetry (r_max - re) > (re - r_min)', (lv3.rMax - re) > (re - lv3.rMin), `outer=${(lv3.rMax - re).toFixed(3)}Å > inner=${(re - lv3.rMin).toFixed(3)}Å`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
