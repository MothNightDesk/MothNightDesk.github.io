// J. J. Thomson's Cathode-Ray e/m Tube (Cavendish Laboratory, 1897)
// Exact 2D RK4 Lorentz trajectory integration + crossed-field velocity selector

export const E_OVER_M = 1.75882001076e11; // CODATA e/m_e (C/kg)
export const E_CHARGE = 1.602176634e-19;  // C
export const M_ELECTRON = 9.1093837015e-31; // kg
export const C_LIGHT = 299792458; // m/s

// Authentic Cavendish-scale tube geometry (meters)
export const TUBE_GEOM = {
  plateLength: 0.060,   // L = 60 mm deflecting plates & Helmholtz coil region
  plateGap: 0.016,      // d = 16 mm separation between horizontal plates
  driftLength: 0.140,   // D = 140 mm field-free drift to phosphor screen
  screenRadius: 0.045,  // ±45 mm graduated phosphor screen
  gunLength: 0.075,     // visual cathode-to-anode gun length (not in deflection math)
};

export const TRIALS = [
  {
    id: 'electric',
    name: 'Electric Deflection',
    short: '1 · E-Field',
    Va: 1200,
    Vp: 140,
    BmT: 0.0,
    note: 'Pure electrostatic field between brass plates bends the cathode beam parabolically toward the positive upper plate.'
  },
  {
    id: 'magnetic',
    name: 'Magnetic Deflection',
    short: '2 · B-Field',
    Va: 1200,
    Vp: 0,
    BmT: 0.42,
    note: 'Helmholtz coils direct B into the page; the Lorentz force curves electrons into a downward circular arc.'
  },
  {
    id: 'balanced',
    name: 'Crossed-Field Balance',
    short: '3 · E = vB',
    Va: 1200,
    Vp: 180,
    BmT: 0.5476, // Exact E/(v0) for Va=1200 V, Vp=180 V, d=0.016 m
    note: 'Thomson’s Wien velocity selector: upward electric force cancels downward magnetic force (v = E/B), returning the spot to zero.'
  },
  {
    id: 'high-v',
    name: 'Stiff High-V Beam',
    short: '4 · 3 kV Beam',
    Va: 3000,
    Vp: 220,
    BmT: 0.55,
    note: 'Higher anode potential accelerates electrons to 0.11c, stiffening the beam against both electric and magnetic deflection.'
  }
];

/**
 * Initial electron speed leaving the accelerating anode (non-relativistic classical Thomson model).
 * Also returns relativistic beta = v/c for diagnostic display.
 */
export function electronSpeed(Va, emRatio = E_OVER_M) {
  const v = Math.sqrt(Math.max(1e-6, 2 * emRatio * Math.max(1, Va)));
  return { v, beta: v / C_LIGHT };
}

/**
 * Exact magnetic field B (in mT) required to balance a given (Va, Vp) so that y_screen = 0.
 */
export function balanceFieldMilliTesla(Va, Vp, geom = TUBE_GEOM, emRatio = E_OVER_M) {
  const E = Vp / geom.plateGap; // V/m
  const { v } = electronSpeed(Va, emRatio);
  return (E / v) * 1000; // mT
}

/**
 * Analytical small-angle pure-electric deflection at phosphor screen (m).
 */
export function analyticalElectricDeflection(Va, Vp, geom = TUBE_GEOM, emRatio = E_OVER_M) {
  const E = Vp / geom.plateGap;
  const { v } = electronSpeed(Va, emRatio);
  const L = geom.plateLength;
  const D = geom.driftLength;
  return (emRatio * E * L / (v * v)) * (L * 0.5 + D);
}

/**
 * Exact 2D RK4 trajectory through the crossed-field region (0 <= x <= L)
 * followed by straight-line drift to the phosphor screen (L < x <= L + D).
 *
 * Sign convention:
 *   +Vp => top plate positive => upward force +e*E on electron (+y)
 *   +BmT => B into page => downward magnetic force -e*vx*B on electron (-y)
 *   Lorentz acceleration: ax = +(e/m)*vy*B, ay = +(e/m)*(E - vx*B)
 */
export function traceBeam({ Va, Vp, BmT, geom = TUBE_GEOM, emRatio = E_OVER_M, steps = 240 }) {
  const L = geom.plateLength;
  const d = geom.plateGap;
  const D = geom.driftLength;
  const Rscr = geom.screenRadius;

  const E = Vp / d;           // V/m
  const B = BmT * 1e-3;       // Tesla
  const { v: v0, beta } = electronSpeed(Va, emRatio);

  // Time step scaled to transit time L / v0
  const tTransitEst = L / v0;
  const dt = tTransitEst / steps;

  let x = 0, y = 0, vx = v0, vy = 0;
  const points = [{ x: 0, y: 0, region: 'field' }];
  let clipped = false;
  let clipReason = null;

  const accel = (vx_, vy_) => ({
    ax: emRatio * vy_ * B,
    ay: emRatio * (E - vx_ * B)
  });

  // Integrate until x >= L or beam hits a plate or reverses
  for (let i = 0; i < steps * 3; i++) {
    const k1a = accel(vx, vy);
    const k1x = vx, k1y = vy;

    const vx2 = vx + 0.5 * dt * k1a.ax;
    const vy2 = vy + 0.5 * dt * k1a.ay;
    const k2a = accel(vx2, vy2);
    const k2x = vx2, k2y = vy2;

    const vx3 = vx + 0.5 * dt * k2a.ax;
    const vy3 = vy + 0.5 * dt * k2a.ay;
    const k3a = accel(vx3, vy3);
    const k3x = vx3, k3y = vy3;

    const vx4 = vx + dt * k3a.ax;
    const vy4 = vy + dt * k3a.ay;
    const k4a = accel(vx4, vy4);
    const k4x = vx4, k4y = vy4;

    const nx = x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    const ny = y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
    const nvx = vx + (dt / 6) * (k1a.ax + 2 * k2a.ax + 2 * k3a.ax + k4a.ax);
    const nvy = vy + (dt / 6) * (k1a.ay + 2 * k2a.ay + 2 * k3a.ay + k4a.ay);

    // Check plate collision inside field region
    if (Math.abs(ny) >= d * 0.5 && nx <= L) {
      const sign = ny >= 0 ? 1 : -1;
      const frac = Math.max(0, Math.min(1, (sign * d * 0.5 - y) / (ny - y || 1e-12)));
      const cx = x + frac * (nx - x);
      const cy = sign * d * 0.5;
      points.push({ x: cx, y: cy, region: 'clip' });
      clipped = true;
      clipReason = sign > 0 ? 'upper-plate' : 'lower-plate';
      x = cx; y = cy; vx = nvx; vy = nvy;
      break;
    }

    if (nx >= L) {
      // Exact linear interpolation to x = L
      const frac = (L - x) / (nx - x || 1e-12);
      x = L;
      y = y + frac * (ny - y);
      vx = vx + frac * (nvx - vx);
      vy = vy + frac * (nvy - vy);
      points.push({ x, y, region: 'exit' });
      break;
    }

    if (nvx <= 0) {
      // Tight cyclotron loop turned backward before exiting
      clipped = true;
      clipReason = 'cyclotron-loop';
      points.push({ x: nx, y: ny, region: 'clip' });
      x = nx; y = ny; vx = nvx; vy = nvy;
      break;
    }

    x = nx; y = ny; vx = nvx; vy = nvy;
    if (i % 4 === 0) points.push({ x, y, region: 'field' });
  }

  const vExit = Math.hypot(vx, vy);
  const exitAngleRad = Math.atan2(vy, vx);
  const exitSlope = vx > 1e-6 ? vy / vx : 0;

  let yScreen = null;
  let screenHit = false;

  if (!clipped) {
    const rawY = y + D * exitSlope;
    if (Math.abs(rawY) <= Rscr) {
      yScreen = rawY;
      screenHit = true;
      points.push({ x: L + D, y: yScreen, region: 'screen' });
    } else {
      const sign = rawY >= 0 ? 1 : -1;
      const xWall = L + (sign * Rscr - y) / (exitSlope || 1e-12);
      yScreen = sign * Rscr;
      clipped = true;
      clipReason = sign > 0 ? 'upper-glass' : 'lower-glass';
      points.push({ x: Math.min(L + D, Math.max(L, xWall)), y: yScreen, region: 'clip' });
    }
  }

  const cyclotronRadius = Math.abs(B) > 1e-9 ? v0 / (emRatio * Math.abs(B)) : Infinity;
  const vSelector = Math.abs(B) > 1e-9 ? E / B : null;
  const netForceRatio = Math.abs(E) + Math.abs(v0 * B) > 1e-9
    ? (E - v0 * B) / (Math.abs(E) + Math.abs(v0 * B))
    : 0;

  return {
    points,
    v0,
    vExit,
    beta,
    E,
    B,
    exitY: y,
    exitAngleDeg: exitAngleRad * (180 / Math.PI),
    yScreen,
    screenHit,
    clipped,
    clipReason,
    cyclotronRadius,
    vSelector,
    netForceRatio,
    balanceBmT: balanceFieldMilliTesla(Va, Vp, geom, emRatio)
  };
}

/**
 * Thomson's 1897 two-step e/m measurement:
 * 1) Balance E and B so the beam is undeflected -> v = E_bal / B_bal
 * 2) Turn off B (keep E_bal) and read deflection y_E on phosphor screen ->
 *    e/m = y_E * v^2 / (E_bal * L * (L/2 + D))
 */
export function solveThomsonEM({ E_bal, B_bal, yE, geom = TUBE_GEOM }) {
  if (Math.abs(B_bal) < 1e-12 || Math.abs(E_bal) < 1e-12) return null;
  const v = E_bal / B_bal;
  const L = geom.plateLength;
  const D = geom.driftLength;
  const em = (yE * v * v) / (E_bal * L * (L * 0.5 + D));
  return { v, em };
}
