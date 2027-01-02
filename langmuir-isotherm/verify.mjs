// Independent physics verification for Exhibit 173: Langmuir & BET Surface Adsorption
const R_GAS = 8.314462618e-3; // kJ/(mol·K)
const K0_REF = 4.0e-4;

function computeK(T, dH) { return K0_REF * Math.exp(dH / (R_GAS * T)); }
function langmuirTheta(P, K) { return (K * P) / (1 + K * P); }
function betUptake(x, c) { return (c * x) / ((1 - x) * (1 + (c - 1) * x)); }

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

const K = computeK(300, 24.0);

// 1. Zero pressure gives zero coverage
check('Zero-pressure boundary θ(0)=0', langmuirTheta(0, K) === 0 && betUptake(0, K) === 0, 'θ(0)=0');

// 2. Half-coverage pressure P_1/2 = 1/K gives exact θ = 0.5
const thHalf = langmuirTheta(1 / K, K);
check('Half-coverage P_1/2 = 1/K => θ = 0.5', Math.abs(thHalf - 0.5) < 1e-15, `θ(1/K) = ${thHalf}`);

// 3. Kinetic detailed balance: r_ads = K P (1 - θ) equals r_des = θ
const P = 0.35;
const th = langmuirTheta(P, K);
const rAds = K * P * (1 - th);
const rDes = th;
check('Kinetic detailed balance r_ads = r_des', Math.abs(rAds - rDes) < 1e-15, `r_ads=${rAds.toFixed(6)}, r_des=${rDes.toFixed(6)}`);

// 4. Henry's law low-pressure limit: θ(P) / (K P) -> 1 as P -> 0
const pTiny = 1e-7;
const ratioHen = langmuirTheta(pTiny, K) / (K * pTiny);
check("Henry's law limit θ/(KP) -> 1", Math.abs(ratioHen - 1.0) < 1e-5, `ratio = ${ratioHen.toFixed(8)}`);

// 5. Saturation limit as P -> infinity: θ -> 1
const thHigh = langmuirTheta(1e8, K);
check('Monolayer saturation θ(∞) -> 1', Math.abs(thHigh - 1.0) < 1e-6, `θ(1e8) = ${thHigh.toFixed(9)}`);

// 6. Exothermic van't Hoff behavior: higher T decreases K(T) for ΔH_ads > 0
const K_hot = computeK(400, 24.0);
const K_cold = computeK(250, 24.0);
check("van't Hoff temperature dependence K(250K) > K(300K) > K(400K)", K_cold > K && K > K_hot, `K(250)=${K_cold.toFixed(2)}, K(300)=${K.toFixed(2)}, K(400)=${K_hot.toFixed(2)}`);

// 7. Linearized BET plot: x / [v (1 - x)] = 1/c + ((c - 1)/c) x
const x1 = 0.15, x2 = 0.30, c = 12.0;
const y1 = x1 / (betUptake(x1, c) * (1 - x1));
const y2 = x2 / (betUptake(x2, c) * (1 - x2));
const slope = (y2 - y1) / (x2 - x1);
const intercept = y1 - slope * x1;
check('BET linearization slope=(c-1)/c & intercept=1/c', Math.abs(slope - (c - 1) / c) < 1e-12 && Math.abs(intercept - 1 / c) < 1e-12, `slope=${slope.toFixed(6)}, intercept=${intercept.toFixed(6)}`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
