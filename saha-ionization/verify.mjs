// Verification script for Exhibit 183: Saha Ionization Equilibrium & Stellar Spectra
const K_B = 1.380649e-23;
const K_B_EV = 8.617333e-5;
const M_E = 9.1093837e-31;
const H_P = 6.62607015e-34;
const SAHA_PRE = Math.pow(2 * Math.PI * M_E / (H_P * H_P), 1.5);

function sahaRatio(T, Pe, chi_eV, zRatio) {
  const kT = K_B * T;
  return (2 * zRatio / Pe) * SAHA_PRE * Math.pow(kT, 2.5) * Math.exp(-chi_eV / (K_B_EV * T));
}

function hBalmerN2(T, Pe) {
  const rH = sahaRatio(T, Pe, 13.598, 0.5);
  const fracHI = 1 / (1 + rH);
  const b21 = 4 * Math.exp(-10.199 / (K_B_EV * T));
  return { fracHI, fracHII: rH / (1 + rH), fracHn2: fracHI * (b21 / (1 + b21)) };
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

const Pe = 20; // Pa (typical A/G dwarf photosphere)

// 1. Hydrogen 50% ionization occurs near ~9,600 K at Pe=20 Pa
let t50 = 0;
for (let T = 5000; T <= 15000; T += 25) {
  if (hBalmerN2(T, Pe).fracHII >= 0.5) { t50 = T; break; }
}
assert('H 50% ionization near ~9,600 K (Pe=20 Pa)', t50 > 9000 && t50 < 10300, `T50=${t50} K`);

// 2. Balmer n=2 population peaks near A0 (~9,500–10,500 K)
let peakT = 0, peakVal = 0;
for (let T = 4000; T <= 20000; T += 50) {
  const v = hBalmerN2(T, Pe).fracHn2;
  if (v > peakVal) { peakVal = v; peakT = T; }
}
assert('Balmer n=2 peaks in A-type stars (~9,500–10,500 K)', peakT >= 9400 && peakT <= 10600, `peakT=${peakT} K`);

// 3. Solar photosphere (5780 K) is overwhelmingly neutral H I (>99%)
const sun = hBalmerN2(5780, Pe);
assert('Solar photosphere (5780 K) is >99% neutral H I', sun.fracHI > 0.99, `HI=${(sun.fracHI * 100).toFixed(3)}%`);

// 4. O-type star (34,000 K) is >99.9% ionized H II
const oStar = hBalmerN2(34000, Pe);
assert('O-type star (34,000 K) is >99.9% ionized H II', oStar.fracHII > 0.999, `HII=${(oStar.fracHII * 100).toFixed(4)}%`);

// 5. Higher electron pressure suppresses ionization (Le Chatelier)
const rLowP = sahaRatio(9800, 2, 13.598, 0.5);
const rHighP = sahaRatio(9800, 200, 13.598, 0.5);
assert('Higher Pe suppresses ionization (exact 1/Pe scaling)', Math.abs(rLowP / rHighP - 100) < 1e-9, `ratio=${(rLowP / rHighP).toFixed(2)}`);

// 6. Calcium II dominates at solar temperatures (5780 K) due to low 6.11 eV first IP
const rCa12 = sahaRatio(5780, Pe, 6.113, 2.30 / 1.32);
const rCa23 = sahaRatio(5780, Pe, 11.872, 1 / 2.30);
const fracCaII = rCa12 / (1 + rCa12 + rCa12 * rCa23);
assert('Ca II dominates at 5780 K (>95%)', fracCaII > 0.95, `CaII=${(fracCaII * 100).toFixed(2)}%`);

// 7. Helium II requires much higher T than H II (24.59 eV > 13.60 eV)
const rHe12_10k = sahaRatio(10000, Pe, 24.587, 2);
const rHe12_22k = sahaRatio(22000, Pe, 24.587, 2);
assert('He stays neutral at 10,000 K and ionizes by 22,000 K', rHe12_10k < 1e-4 && rHe12_22k > 10, `r10k=${rHe12_10k.toExponential(2)}, r22k=${rHe12_22k.toFixed(1)}`);

const passed = checks.filter(c => c.pass).length;
console.log(`saha-ionization: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
