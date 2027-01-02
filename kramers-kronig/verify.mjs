// Verification script for Exhibit 184: Kramers-Kronig Causal Dispersion
function chiLorentz(w, w0 = 2.2, g = 0.45, f = 2.4) {
  const d = w0 * w0 - w * w;
  const gw = g * w;
  const denom = d * d + gw * gw;
  return { re: f * d / denom, im: f * gw / denom };
}

function kkReconstruct(w, w0 = 2.2, g = 0.45, f = 2.4) {
  const Wmax = 80.0;
  const N = 2000;
  const imW = chiLorentz(w, w0, g, f).im;
  let sum = 0;
  const uMax = Math.asinh(Wmax / 2.0);
  const du = uMax / N;
  for (let i = 1; i <= N; i++) {
    const u = (i - 0.5) * du;
    const wp = 2.0 * Math.sinh(u);
    const dwp = 2.0 * Math.cosh(u) * du;
    const denom = wp * wp - w * w;
    if (Math.abs(denom) < 1e-9) continue;
    const imWp = chiLorentz(wp, w0, g, f).im;
    sum += ((wp * imWp - w * imW) / denom) * dwp;
  }
  const tail = 0.5 * imW * Math.log(Math.abs((Wmax - w) / (Wmax + w)));
  return (2 / Math.PI) * (sum + tail);
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, pass: Boolean(cond), detail });
  if (!cond) console.error(`FAIL: ${name} — ${detail}`);
}

// 1. At resonance w = w0, chi'(w0) = 0 and chi''(w0) = f / (g * w0)
const atRes = chiLorentz(2.2);
assert("chi'(w0) = 0 at resonance", Math.abs(atRes.re) < 1e-12, `re=${atRes.re}`);
assert("chi''(w0) = f/(g*w0)", Math.abs(atRes.im - 2.4 / (0.45 * 2.2)) < 1e-12, `im=${atRes.im.toFixed(4)}`);

// 2. Static limit chi'(0) = f / w0^2, chi''(0) = 0
const at0 = chiLorentz(0);
assert("Static limit chi'(0) = f/w0^2", Math.abs(at0.re - 2.4 / (2.2 * 2.2)) < 1e-12 && at0.im === 0, `re=${at0.re.toFixed(4)}`);

// 3. Numerical Kramers-Kronig integral matches analytic chi'(w) across frequencies
let maxErr = 0;
for (const w of [0.5, 1.4, 2.0, 2.2, 2.5, 3.6, 4.8]) {
  const err = Math.abs(chiLorentz(w).re - kkReconstruct(w));
  if (err > maxErr) maxErr = err;
}
assert('Numerical KK integral matches exact chi\'(w) (< 0.005)', maxErr < 0.005, `maxErr=${maxErr.toExponential(2)}`);

// 4. Anomalous dispersion (d chi'/dw < 0) at resonance
const dChiDw = (chiLorentz(2.21).re - chiLorentz(2.19).re) / 0.02;
assert('Anomalous dispersion d(chi\')/dw < 0 at resonance', dChiDw < -2.0, `slope=${dChiDw.toFixed(2)}`);

// 5. Thomas-Reiche-Kuhn f-sum rule: (2/pi) int_0^inf w * chi''(w) dw = f
let fSum = 0;
const uMax = Math.asinh(200 / 2);
for (let i = 1; i <= 2500; i++) {
  const u = (i - 0.5) * (uMax / 2500);
  const wp = 2 * Math.sinh(u);
  const dwp = 2 * Math.cosh(u) * (uMax / 2500);
  fSum += wp * chiLorentz(wp).im * dwp;
}
fSum *= 2 / Math.PI;
assert('f-sum rule (2/pi) int w chi\'\'(w) dw = f', Math.abs(fSum - 2.4) < 0.02, `fSum=${fSum.toFixed(4)}`);

// 6. Crossing symmetry: chi'(-w) = chi'(w), chi''(-w) = -chi''(w)
const pos = chiLorentz(1.7), neg = chiLorentz(-1.7);
assert('Reality/crossing symmetry chi*(-w) = chi(w)', Math.abs(pos.re - neg.re) < 1e-12 && Math.abs(pos.im + neg.im) < 1e-12, `reDiff=${pos.re - neg.re}`);

const passed = checks.filter(c => c.pass).length;
console.log(`kramers-kronig: ${passed}/${checks.length} checks passed`);
if (passed !== checks.length) process.exit(1);
