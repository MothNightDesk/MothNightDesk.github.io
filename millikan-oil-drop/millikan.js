// Millikan Oil-Drop Apparatus (Ryerson Physical Laboratory, Chicago, 1909)
// Exact Stokes drag + Millikan-Cunningham slip correction & discrete charge quantization

export const E_CHARGE = 1.602176634e-19; // C (elementary charge)
export const G_ACCEL = 9.80665;          // m/s^2
export const ETA_AIR = 1.832e-5;         // Pa·s (air viscosity at 23 °C)
export const RHO_OIL = 886.0;            // kg/m^3 (clock oil)
export const RHO_AIR = 1.20;             // kg/m^3
export const DELTA_RHO = RHO_OIL - RHO_AIR;
export const B_SLIP = 8.20e-3;           // Pa·m (Millikan-Cunningham slip constant)
export const P_ATM = 101325.0;           // Pa (1 atm)

export const CHAMBER = {
  plateGap: 0.008,       // d = 8.0 mm brass capacitor gap
  reticleSpan: 0.0010,   // 1.00 mm visible vertical reticle span in microscope
  maxVoltage: 600        // ±600 V DC supply
};

export const TRIALS = [
  {
    id: 'levitate',
    name: 'Balanced Levitation',
    short: '1 · Levitate (n=3)',
    radiusUm: 0.85,
    n: 3,
    voltage: null, // auto-set to exact balance voltage
    note: 'A 0.85 µm golden oil droplet carrying 3 excess electrons hangs motionless where upward electric force equals weight.'
  },
  {
    id: 'freefall',
    name: 'Stokes Free Fall',
    short: '2 · Free Fall (V=0)',
    radiusUm: 1.05,
    n: 4,
    voltage: 0,
    note: 'With plates shorted (V = 0), the droplet reaches constant terminal Stokes-Cunningham fall speed v_f, revealing its radius r.'
  },
  {
    id: 'single-e',
    name: 'Single Electron Drop',
    short: '3 · Single e (n=1)',
    radiusUm: 0.62,
    n: 1,
    voltage: null,
    note: 'A fine 0.62 µm droplet carrying a single elementary charge (1e = 1.602×10⁻¹⁹ C) poised delicately in the reticle.'
  },
  {
    id: 'rise',
    name: 'Driven Ascent',
    short: '4 · High-q Rise',
    radiusUm: 0.90,
    n: 6,
    voltage: 320,
    note: 'With 6 excess electrons under +320 V, upward electrostatic pull overcomes gravity and drives the droplet smoothly upward.'
  }
];

/**
 * Cunningham slip correction factor C(r) = 1 + b / (P * r)
 */
export function slipFactor(radiusM, useSlip = true) {
  if (!useSlip) return 1.0;
  return 1.0 + B_SLIP / (P_ATM * Math.max(1e-9, radiusM));
}

/**
 * Effective buoyant weight W_eff = (4/3) pi r^3 (rho_oil - rho_air) g
 */
export function dropWeight(radiusM) {
  return (4 / 3) * Math.PI * radiusM * radiusM * radiusM * DELTA_RHO * G_ACCEL;
}

/**
 * Effective Stokes-Cunningham drag coefficient k(r) = 6 pi eta r / C(r)
 */
export function dragCoeff(radiusM, useSlip = true) {
  return (6 * Math.PI * ETA_AIR * radiusM) / slipFactor(radiusM, useSlip);
}

/**
 * Field-off terminal fall speed v_f (m/s, positive downward).
 */
export function terminalFallSpeed(radiusM, useSlip = true) {
  return dropWeight(radiusM) / dragCoeff(radiusM, useSlip);
}

/**
 * Exact DC voltage V_bal (volts) required to suspend a droplet with n elementary charges.
 */
export function balanceVoltage(radiusM, n, d = CHAMBER.plateGap) {
  if (n === 0) return Infinity;
  return (dropWeight(radiusM) * d) / (n * E_CHARGE);
}

/**
 * Terminal vertical velocity v_y (m/s, positive UPWARD) at applied voltage V.
 */
export function dropVelocity({ radiusM, n, voltage, d = CHAMBER.plateGap, useSlip = true }) {
  const fElec = (n * E_CHARGE * voltage) / d; // upward for n > 0, V > 0
  const w = dropWeight(radiusM);
  return (fElec - w) / dragCoeff(radiusM, useSlip);
}

/**
 * Millikan's exact inversion from measured fall speed v_f (positive downward)
 * and measured rise speed v_r (positive upward; 0 when suspended) at voltage V.
 */
export function solveDropCharge({ vf, vr = 0, voltage, d = CHAMBER.plateGap, useSlip = true }) {
  if (vf <= 0 || Math.abs(voltage) < 1e-6) return null;
  const slipLen = useSlip ? B_SLIP / P_ATM : 0;
  const cTerm = (9 * ETA_AIR * vf) / (2 * DELTA_RHO * G_ACCEL);
  // Solve r^2 + slipLen * r - cTerm = 0
  const radiusM = 0.5 * (-slipLen + Math.sqrt(slipLen * slipLen + 4 * cTerm));
  const k = dragCoeff(radiusM, useSlip);
  const q = (k * (vf + vr)) / (voltage / d);
  return {
    radiusM,
    radiusUm: radiusM * 1e6,
    q,
    qInE: q / E_CHARGE,
    nNearest: Math.round(q / E_CHARGE)
  };
}

/**
 * Deterministic-friendly random oil droplet generator for the brass atomizer.
 */
export function generateDrop(rng = Math.random) {
  const radiusUm = 0.58 + rng() * 0.62; // 0.58 - 1.20 µm
  const n = 1 + Math.floor(rng() * 7);  // 1 - 7 electrons
  return {
    radiusM: radiusUm * 1e-6,
    radiusUm,
    n
  };
}
