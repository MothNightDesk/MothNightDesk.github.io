// Stirling Hot-Air Engine & Regenerative P-V Cycle Physics Engine (Edinburgh, 1816)
// Exact Gustav Schmidt (1871) closed-form isothermal beta-Stirling model,
// trapezoidal closed-loop P-V work integration, regenerator thermal efficiency,
// and RK4 spoked-flywheel angular dynamics.

export const R_GAS = 8.314462618; // J/(mol·K)

export const GASES = {
  air:    { id: 'air',    label: 'Dry Air',    gamma: 1.40 },
  helium: { id: 'helium', label: 'Helium',     gamma: 1.66 },
  co2:    { id: 'co2',    label: 'Carbon Dioxide', gamma: 1.30 }
};

export const DEFAULTS = {
  Th: 560,          // Hot end temperature (K)
  Tc: 300,          // Cold end temperature (K)
  chargeAtm: 1.0,   // Mean charge pressure (atm)
  phaseDeg: 90,     // Displacer lead angle alpha (degrees)
  regenEff: 0.85,   // Copper-mesh regenerator effectiveness [0..1]
  brakeLoad: 0.0,   // Prony brake load torque (N·m)
  gasId: 'air',
  Vsd: 42e-6,       // Displacer swept volume (42 cm^3 -> m^3)
  Vsp: 34e-6,       // Power piston swept volume (34 cm^3 -> m^3)
  Vr: 16e-6,        // Regenerator & dead volume (16 cm^3 -> m^3)
  J: 0.012,         // Flywheel moment of inertia (kg·m^2)
  bVisc: 0.0028     // Bearing viscous friction (N·m·s/rad)
};

/**
 * Logarithmic mean regenerator temperature Tr (K).
 */
export function regeneratorTemp(Th, Tc) {
  if (Math.abs(Th - Tc) < 0.5) return 0.5 * (Th + Tc);
  return (Th - Tc) / Math.log(Th / Tc);
}

/**
 * Instantaneous expansion, compression, and total volumes (m^3) at crank angle theta (rad).
 * Beta-Stirling configuration: displacer leads power piston by phaseDeg.
 */
export function volumesAt(theta, params) {
  const Vsd = params.Vsd ?? DEFAULTS.Vsd;
  const Vsp = params.Vsp ?? DEFAULTS.Vsp;
  const Vr  = params.Vr  ?? DEFAULTS.Vr;
  const alpha = ((params.phaseDeg ?? DEFAULTS.phaseDeg) * Math.PI) / 180;

  const Ve = 0.5 * Vsd * (1 - Math.cos(theta));
  const Vc = 0.5 * Vsd * (1 + Math.cos(theta)) + 0.5 * Vsp * (1 - Math.cos(theta - alpha));
  const Vtot = Ve + Vr + Vc; // = Vsd + Vr + 0.5*Vsp*(1 - cos(theta - alpha))
  const dVtot_dTheta = 0.5 * Vsp * Math.sin(theta - alpha);
  return { Ve, Vc, Vr, Vtot, dVtot_dTheta };
}

/**
 * Compute total moles of working gas for a given mean charge pressure (atm).
 */
export function workingMoles(params) {
  const Th = Math.max(150, params.Th ?? DEFAULTS.Th);
  const Tc = Math.max(150, params.Tc ?? DEFAULTS.Tc);
  const Tr = regeneratorTemp(Th, Tc);
  const Vsd = params.Vsd ?? DEFAULTS.Vsd;
  const Vsp = params.Vsp ?? DEFAULTS.Vsp;
  const Vr  = params.Vr  ?? DEFAULTS.Vr;
  const pMeanPa = (params.chargeAtm ?? DEFAULTS.chargeAtm) * 101325;
  // Mean denominator at mid-stroke
  const denomMean = (0.5 * Vsd) / Th + Vr / Tr + (0.5 * Vsd + 0.5 * Vsp) / Tc;
  return (pMeanPa * denomMean) / R_GAS;
}

/**
 * Instantaneous Schmidt pressure (Pa) and volumes at crank angle theta (rad).
 */
export function stateAtAngle(theta, params) {
  const Th = Math.max(150, params.Th ?? DEFAULTS.Th);
  const Tc = Math.max(150, params.Tc ?? DEFAULTS.Tc);
  const Tr = regeneratorTemp(Th, Tc);
  const vols = volumesAt(theta, params);
  const nMol = workingMoles(params);
  const denom = vols.Ve / Th + vols.Vr / Tr + vols.Vc / Tc;
  const P = (nMol * R_GAS) / denom; // Pa
  const pAtm = (params.chargeAtm ?? DEFAULTS.chargeAtm) * 101325;
  // Net crank torque from gas pressure acting on power piston
  const torqueNm = (P - pAtm) * vols.dVtot_dTheta;
  return { ...vols, P, pKPa: P / 1000, torqueNm, Tr };
}

/**
 * Integrate one full 360-degree Schmidt P-V cycle.
 * Returns loop points, net indicated work W (J), Carnot efficiency, actual Stirling efficiency,
 * compression ratio, and mean indicated torque.
 */
export function analyzeCycle(params, steps = 180) {
  const Th = Math.max(150, params.Th ?? DEFAULTS.Th);
  const Tc = Math.max(150, params.Tc ?? DEFAULTS.Tc);
  const regenEff = Math.max(0, Math.min(1, params.regenEff ?? DEFAULTS.regenEff));
  const gas = GASES[params.gasId || 'air'] || GASES.air;

  const points = [];
  let pMin = Infinity, pMax = -Infinity;
  let vMin = Infinity, vMax = -Infinity;

  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const s = stateAtAngle(theta, params);
    points.push({ theta, Vcc: s.Vtot * 1e6, V: s.Vtot, P: s.P, pKPa: s.pKPa });
    if (s.P < pMin) pMin = s.P;
    if (s.P > pMax) pMax = s.P;
    if (s.Vtot < vMin) vMin = s.Vtot;
    if (s.Vtot > vMax) vMax = s.Vtot;
  }

  // Trapezoidal closed-loop work integral: W = \oint P dV
  let workJ = 0;
  for (let i = 0; i < steps; i++) {
    const pAvg = 0.5 * (points[i].P + points[i + 1].P);
    const dV = points[i + 1].V - points[i].V;
    workJ += pAvg * dV;
  }

  const rv = vMax / Math.max(1e-12, vMin);
  const tHot = Math.max(Th, Tc);
  const tCold = Math.min(Th, Tc);
  const carnotEff = tHot > 1 ? Math.max(0, 1 - tCold / tHot) : 0;

  // Classic Stirling regenerator efficiency formula:
  // eta = eta_C / (1 + ((1 - eps) / ((gamma - 1) * ln(rv))) * eta_C)
  let stirlingEff = 0;
  if (carnotEff > 1e-6 && rv > 1.001) {
    const denom = 1 + ((1 - regenEff) / ((gas.gamma - 1) * Math.log(rv))) * carnotEff;
    stirlingEff = carnotEff / denom;
  }

  const meanTorqueNm = workJ / (2 * Math.PI);
  const bVisc = params.bVisc ?? DEFAULTS.bVisc;
  const brakeLoad = Math.max(0, params.brakeLoad ?? DEFAULTS.brakeLoad);
  // Steady-state angular speed (signed, rad/s)
  let omegaSteady = 0;
  if (Math.abs(meanTorqueNm) > brakeLoad) {
    const netT = Math.sign(meanTorqueNm) * (Math.abs(meanTorqueNm) - brakeLoad);
    omegaSteady = netT / bVisc;
  }
  const rpmSteady = (omegaSteady * 60) / (2 * Math.PI);
  const powerW = Math.abs(meanTorqueNm * omegaSteady);

  return {
    points,
    workJ,
    meanTorqueNm,
    pMinKPa: pMin / 1000,
    pMaxKPa: pMax / 1000,
    vMinCc: vMin * 1e6,
    vMaxCc: vMax * 1e6,
    compressionRatio: rv,
    carnotEff,
    stirlingEff,
    omegaSteady,
    rpmSteady,
    powerW
  };
}

/**
 * Advance flywheel state { theta, omega } by dt (seconds) using RK4.
 */
export function stepFlywheel(simState, dt, params) {
  const J = params.J ?? DEFAULTS.J;
  const bVisc = params.bVisc ?? DEFAULTS.bVisc;
  const brakeLoad = Math.max(0, params.brakeLoad ?? DEFAULTS.brakeLoad);

  const deriv = (th, om) => {
    const s = stateAtAngle(th, params);
    const brake = Math.abs(om) > 0.05 ? Math.sign(om) * brakeLoad : 0;
    const alpha = (s.torqueNm - bVisc * om - brake) / J;
    return { dTh: om, dOm: alpha };
  };

  const k1 = deriv(simState.theta, simState.omega);
  const k2 = deriv(simState.theta + 0.5 * dt * k1.dTh, simState.omega + 0.5 * dt * k1.dOm);
  const k3 = deriv(simState.theta + 0.5 * dt * k2.dTh, simState.omega + 0.5 * dt * k2.dOm);
  const k4 = deriv(simState.theta + dt * k3.dTh, simState.omega + dt * k3.dOm);

  let nextTheta = simState.theta + (dt / 6) * (k1.dTh + 2 * k2.dTh + 2 * k3.dTh + k4.dTh);
  const nextOmega = simState.omega + (dt / 6) * (k1.dOm + 2 * k2.dOm + 2 * k3.dOm + k4.dOm);

  // Normalize angle to [0, 2*PI)
  const TWO_PI = Math.PI * 2;
  nextTheta = ((nextTheta % TWO_PI) + TWO_PI) % TWO_PI;

  return { theta: nextTheta, omega: nextOmega };
}
