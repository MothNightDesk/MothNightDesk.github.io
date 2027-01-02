// Verification script for Exhibit 189: Johnson-Nyquist Thermal Noise
const K_B = 1.380649e-23;
const H_P = 6.62607015e-34;

function svQuantum(f, T, R) {
  const x = (H_P * f) / (K_B * T);
  const factor = x < 1e-6 ? 1 - 0.5 * x : (x > 60 ? 0 : x / (Math.exp(x) - 1));
  return 4 * K_B * T * R * factor;
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

// 1. Textbook 10 kOhm resistor at 300 K has sqrt(S_V) = 12.87 nV/sqrt(Hz)
const sv10k = Math.sqrt(4 * K_B * 300 * 1e4);
assert('10 kOhm @ 300 K noise density ≈ 12.87 nV/sqrt(Hz)', Math.abs(sv10k * 1e9 - 12.871) < 0.01, `sv=${(sv10k * 1e9).toFixed(3)}`);

// 2. Quantum Callen-Welton low-frequency limit matches classical 4*k_B*T*R
const qLow = svQuantum(1e6, 300, 1e4);
const cl = 4 * K_B * 300 * 1e4;
assert('Quantum PSD matches classical at 1 MHz (< 1e-6 rel err)', Math.abs(qLow / cl - 1) < 1e-6, `ratio=${qLow / cl}`);

// 3. Quantum crossover frequency f_q = k_B*T/h ≈ 6.25 THz at 300 K
const fq300 = (K_B * 300) / H_P;
assert('Quantum crossover f_q at 300 K ≈ 6.251 THz', Math.abs(fq300 / 1e12 - 6.251) < 0.01, `fq=${(fq300 / 1e12).toFixed(3)} THz`);

// 4. At f = f_q (x = 1), quantum reduction factor is 1/(e - 1) = 0.581977
const red1 = svQuantum(fq300, 300, 1e4) / cl;
assert('At f = f_q, S_V / (4kTR) = 1/(e - 1) = 0.5820', Math.abs(red1 - 1 / (Math.E - 1)) < 1e-6, `red=${red1.toFixed(6)}`);

// 5. Equipartition RC integral: int_0^inf 4kTR / (1 + (2*pi*f*R*C)^2) df = k_B*T / C (independent of R!)
function rcIntegral(T, R, C) {
  const fc = 1 / (2 * Math.PI * R * C);
  // Change variable f = fc * tan(theta), df = fc * sec^2(theta) dtheta => exact integral = 4kTR * fc * (pi/2) = kT/C
  let sum = 0;
  const N = 1000;
  const dth = (0.5 * Math.PI) / N;
  for (let i = 0; i < N; i++) {
    const th = (i + 0.5) * dth;
    const f = fc * Math.tan(th);
    const df = fc / (Math.cos(th) * Math.cos(th)) * dth;
    sum += (4 * K_B * T * R) / (1 + Math.pow(f / fc, 2)) * df;
  }
  return sum;
}
const ktcExact = K_B * 300 / 100e-12;
const intA = rcIntegral(300, 1e3, 100e-12);
const intB = rcIntegral(300, 1e6, 100e-12);
assert('RC integral equals kT/C for R=1k', Math.abs(intA / ktcExact - 1) < 1e-5, `ratio=${intA / ktcExact}`);
assert('RC integral independent of R (1k vs 1M)', Math.abs(intA / intB - 1) < 1e-9, `ratio=${intA / intB}`);

// 6. Cryogenic 4 K reduces RMS noise by sqrt(300/4) = 8.66x
const ratioCryo = Math.sqrt(4 * K_B * 300 * 1e4) / Math.sqrt(4 * K_B * 4 * 1e4);
assert('300 K / 4 K RMS voltage ratio = sqrt(75) ≈ 8.660', Math.abs(ratioCryo - Math.sqrt(75)) < 1e-9, `ratio=${ratioCryo.toFixed(4)}`);

const passed = checks.filter(c => c.pass).length;
console.log(`nyquist-johnson: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
