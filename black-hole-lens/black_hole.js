/**
 * Schwarzschild Black Hole Photon-Ring & Geodesic Lens Observatory (1916 / EHT 2019)
 * Pure General Relativity module — exact RK4 null geodesic integration in Schwarzschild
 * spacetime (d^2u/dphi^2 + u = 1.5 * r_s * u^2), critical shadow b_crit = 3*sqrt(3)/2 * r_s,
 * photon sphere r_ph = 1.5 r_s, ISCO r_ISCO = 3.0 r_s, and gravitational redshift.
 */

export const R_S = 1.0;                                 // Normalized Schwarzschild radius
export const R_PHOTON = 1.5 * R_S;                      // Photon sphere radius
export const R_ISCO = 3.0 * R_S;                        // Innermost Stable Circular Orbit
export const B_CRIT = (3.0 * Math.sqrt(3.0) / 2.0) * R_S; // 2.59807621135 r_s
export const R_S_SOLAR_KM = 2.95325;                    // 2 G M_sun / c^2 in km

export const TRIALS = [
  {
    id: 'm87-eht',
    name: 'M87* EHT Shadow',
    probeB: 2.75,
    logMass: 9.813, // 6.5e9 M_sun
    rayCount: 18,
    note: 'EHT 2019: rays inside b_crit = 2.598 r_s vanish into M87*’s shadow; rays just outside sculpt the glowing photon ring.'
  },
  {
    id: 'photon-grazing',
    name: 'Photon-Sphere Grazing',
    probeB: 2.605,
    logMass: 6.618, // Sgr A* ~4.15e6 M_sun
    rayCount: 14,
    note: 'Just 0.27% above b_crit, the gold probe photon wraps past 180° around the unstable r = 1.5 r_s photon sphere!'
  },
  {
    id: 'einstein-lens',
    name: 'Einstein Weak-Field',
    probeB: 5.80,
    logMass: 1.0, // 10 M_sun stellar BH
    rayCount: 16,
    note: 'Far from the horizon, curved spacetime bends light by Einstein’s 1915 deflection law Δφ ≈ 2 r_s / b = 4GM/(c²b).'
  },
  {
    id: 'plunge-capture',
    name: 'Plunge Capture',
    probeB: 2.15,
    logMass: 1.81, // 65 M_sun (GW150914 remnant)
    rayCount: 16,
    note: 'With impact parameter b < 2.598 r_s, no centrifugal barrier exists — light spirals irreversibly across the Event Horizon.'
  }
];

/**
 * Physical Schwarzschild radius in km for a black hole of mass M (solar masses).
 */
export function schwarzschildRadiusKm(massSolar) {
  return R_S_SOLAR_KM * Math.max(1.0, Number(massSolar));
}

/**
 * Exact gravitational redshift factor (1 + z) = (1 - r_s / r)^(-1/2) for a static emitter at r > r_s.
 */
export function gravitationalRedshift(rOverRs) {
  const r = Math.max(1.0001, Number(rOverRs));
  return 1.0 / Math.sqrt(1.0 - R_S / r);
}

/**
 * Weak-field Einstein deflection angle in radians: Delta_phi = 2 r_s / |b|.
 */
export function einsteinWeakDeflection(bOverRs) {
  const b = Math.max(0.1, Math.abs(Number(bOverRs)));
  return (2.0 * R_S) / b;
}

/**
 * Trace a single null geodesic coming from x = -rStart along +x with impact parameter b (in units of r_s).
 * Integrates d^2u/dphi^2 + u = 1.5 * u^2 via RK4 in polar angle phi.
 */
export function traceNullGeodesic(b, rStart = 14.0, maxSteps = 2200, dPhi = 0.008) {
  const sign = b >= 0 ? 1 : -1;
  const bAbs = Math.max(0.05, Math.abs(Number(b)));

  // Start at x = -sqrt(rStart^2 - b^2), y = bAbs (upper half-plane, then mirror y by sign)
  const x0 = -Math.sqrt(Math.max(1.0, rStart * rStart - bAbs * bAbs));
  const y0 = bAbs;
  let phi = Math.atan2(y0, x0); // in (pi/2, pi)
  let u = 1.0 / rStart;

  // Exact first integral: (du/dphi)^2 = 1/b^2 - u^2 (1 - u).
  // Moving from x = -rStart toward the origin decreases phi (dphi < 0) while u increases (du/dphi < 0).
  const rad = Math.max(0, 1.0 / (bAbs * bAbs) - u * u * (1.0 - u));
  let v = -Math.sqrt(rad); // v = du/dphi < 0 since dphi < 0 gives du > 0

  const points = [];
  let captured = false;
  let rMin = rStart;
  const step = -Math.abs(dPhi); // integrate in decreasing phi

  const fU = (_u, _v) => _v;
  const fV = (_u) => 1.5 * _u * _u - _u;

  for (let i = 0; i <= maxSteps; i++) {
    const r = u > 1e-6 ? 1.0 / u : rStart * 2;
    if (r < rMin) rMin = r;
    points.push({
      x: r * Math.cos(phi),
      y: sign * r * Math.sin(phi),
      r
    });

    if (r <= 1.005 * R_S) {
      captured = true;
      break;
    }
    if (i > 20 && r > rStart * 1.05 && v * step < 0) {
      // Escaped back past rStart
      break;
    }

    const k1u = fU(u, v);
    const k1v = fV(u);
    const k2u = fU(u + 0.5 * step * k1u, v + 0.5 * step * k1v);
    const k2v = fV(u + 0.5 * step * k1u);
    const k3u = fU(u + 0.5 * step * k2u, v + 0.5 * step * k2v);
    const k3v = fV(u + 0.5 * step * k2u);
    const k4u = fU(u + step * k3u, v + step * k3v);
    const k4v = fV(u + step * k3u);

    u += (step / 6.0) * (k1u + 2 * k2u + 2 * k3u + k4u);
    v += (step / 6.0) * (k1v + 2 * k2v + 2 * k3v + k4v);
    phi += step;

    if (u <= 0) break;
  }

  // Compute total deflection angle Delta_phi for escaping rays
  let deflectionRad = 0;
  if (!captured && points.length > 4) {
    const phiStart = Math.atan2(y0, x0);
    const rEnd = points[points.length - 1].r;
    const totalSwept = phiStart - phi;
    const finiteCorr =
      Math.asin(Math.min(0.999, bAbs / rStart)) +
      Math.asin(Math.min(0.999, bAbs / rEnd));
    deflectionRad = Math.max(0, totalSwept - (Math.PI - finiteCorr));
  }

  return {
    b,
    captured,
    rMin,
    deflectionRad,
    deflectionDeg: (deflectionRad * 180.0) / Math.PI,
    points
  };
}
