// Snell–Fresnel Optical Prism & Total Internal Reflection Engine
// Leiden (1621) / Paris (1823)

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

export const MATERIALS = {
  air:     { name: 'Air',         n: 1.0003, A: 1.00028, B: 0.0000 },
  water:   { name: 'Water',       n: 1.3330, A: 1.3199,  B: 0.0046 },
  crown:   { name: 'Crown BK7',   n: 1.5168, A: 1.5046,  B: 0.0042 },
  flint:   { name: 'Flint SF11',  n: 1.7847, A: 1.7380,  B: 0.0165 },
  diamond: { name: 'Diamond',     n: 2.4170, A: 2.3780,  B: 0.0135 },
};

export const SPECTRUM = [
  { name: 'Red',    nm: 650, color: '#ff4b5c' },
  { name: 'Orange', nm: 605, color: '#ff9642' },
  { name: 'Yellow', nm: 580, color: '#ffd954' },
  { name: 'Green',  nm: 532, color: '#4ef2a8' },
  { name: 'Cyan',   nm: 486, color: '#5ce1e6' },
  { name: 'Blue',   nm: 450, color: '#5c9dff' },
  { name: 'Violet', nm: 405, color: '#b47cff' },
];

/**
 * Cauchy dispersion index n(lambda_nm) = A + B / lambda_um^2
 */
export function cauchyIndex(matKey, wavelengthNm) {
  const m = MATERIALS[matKey] || MATERIALS.flint;
  const um = wavelengthNm / 1000;
  return m.A + m.B / (um * um);
}

/**
 * Exact Snell + Fresnel equations at a planar interface.
 * @param {number} n1 - incident medium index
 * @param {number} n2 - transmitted medium index
 * @param {number} theta1Deg - angle of incidence in degrees [0, 90)
 * @param {number} wavelengthNm - wavelength in nm (for evanescent depth)
 */
export function solveInterface(n1, n2, theta1Deg, wavelengthNm = 532) {
  const t1 = Math.max(0, Math.min(89.999, theta1Deg)) * DEG;
  const sin1 = Math.sin(t1);
  const cos1 = Math.cos(t1);

  const brewsterDeg = Math.atan(n2 / n1) * RAD;
  const hasCritical = n1 > n2;
  const criticalDeg = hasCritical ? Math.asin(n2 / n1) * RAD : null;

  const sin2 = (n1 / n2) * sin1;

  if (sin2 >= 1.0 - 1e-15) {
    // Total Internal Reflection
    const disc = Math.max(0, n1 * n1 * sin1 * sin1 - n2 * n2);
    const evanescentDepthNm = disc > 1e-12 ? wavelengthNm / (2 * Math.PI * Math.sqrt(disc)) : Infinity;
    return {
      n1, n2,
      theta1Deg,
      theta2Deg: null,
      isTIR: true,
      Rs: 1.0,
      Rp: 1.0,
      Ravg: 1.0,
      Ts: 0.0,
      Tp: 0.0,
      Tavg: 0.0,
      brewsterDeg,
      criticalDeg,
      evanescentDepthNm,
    };
  }

  const t2 = Math.asin(sin2);
  const cos2 = Math.cos(t2);

  const rsNum = n1 * cos1 - n2 * cos2;
  const rsDen = n1 * cos1 + n2 * cos2;
  const rpNum = n1 * cos2 - n2 * cos1;
  const rpDen = n1 * cos2 + n2 * cos1;

  const Rs = (rsNum / rsDen) ** 2;
  const Rp = (rpNum / rpDen) ** 2;
  const Ravg = 0.5 * (Rs + Rp);

  return {
    n1, n2,
    theta1Deg,
    theta2Deg: t2 * RAD,
    isTIR: false,
    Rs,
    Rp,
    Ravg,
    Ts: 1.0 - Rs,
    Tp: 1.0 - Rp,
    Tavg: 1.0 - Ravg,
    brewsterDeg,
    criticalDeg,
    evanescentDepthNm: 0,
  };
}

/**
 * Sample Fresnel reflectance curves from 0..89.5 degrees for plotting.
 */
export function sampleFresnelCurve(n1, n2, steps = 180) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const deg = (i / steps) * 89.5;
    const s = solveInterface(n1, n2, deg);
    pts.push({ deg, Rs: s.Rs, Rp: s.Rp, Ravg: s.Ravg, isTIR: s.isTIR });
  }
  return pts;
}

/**
 * Exact ray trace through an equilateral prism (apex angle alphaDeg = 60).
 * Incident angle theta1Deg is measured from the left face normal (positive = below normal, typical downward-entering ray from lower-left).
 */
export function solvePrismRay(nGlass, theta1Deg, apexDeg = 60, nAir = 1.0) {
  const t1 = theta1Deg * DEG;
  const alpha = apexDeg * DEG;
  const sin2 = (nAir / nGlass) * Math.sin(t1);
  if (Math.abs(sin2) >= 1) {
    return { exited: false, reason: 'entry_tir', nGlass };
  }
  const t2 = Math.asin(sin2);
  const t3 = alpha - t2; // internal incidence angle at right face
  const sin4 = (nGlass / nAir) * Math.sin(t3);
  if (Math.abs(sin4) >= 1.0 - 1e-15) {
    return {
      exited: false,
      reason: 'internal_tir',
      nGlass,
      theta1Deg,
      theta2Deg: t2 * RAD,
      theta3Deg: t3 * RAD,
      theta4Deg: null,
      deviationDeg: null,
    };
  }
  const t4 = Math.asin(sin4);
  const deviationDeg = (t1 + t4 - alpha) * RAD;
  const minDevDeg = (2 * Math.asin((nGlass / nAir) * Math.sin(alpha / 2)) - alpha) * RAD;
  return {
    exited: true,
    nGlass,
    theta1Deg,
    theta2Deg: t2 * RAD,
    theta3Deg: t3 * RAD,
    theta4Deg: t4 * RAD,
    deviationDeg,
    minDevDeg,
  };
}

export function solvePrismSpectrum(matKey, theta1Deg, apexDeg = 60) {
  return SPECTRUM.map((band) => {
    const n = cauchyIndex(matKey, band.nm);
    const trace = solvePrismRay(n, theta1Deg, apexDeg, 1.0);
    return { ...band, ...trace };
  });
}
