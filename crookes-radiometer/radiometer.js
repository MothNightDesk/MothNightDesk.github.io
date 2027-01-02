// radiometer.js — Exact Crookes Radiometer & Thermal Transpiration Engine (London, 1873)
// Models Maxwell-Reynolds thermal creep torque across Knudsen vacuum regimes (0.01 Pa - 500 Pa),
// radiative/conductive vane temperature differential, Lebedev radiation-pressure micro-torque,
// reverse radiative cooling (ice-water test), and RK4 rotor integration.

export const RADIOMETER_PRESETS = {
  optimal: {
    id: 'optimal',
    name: 'Optimal 4 Pa',
    subtitle: 'Peak Knudsen transition vacuum (~4 Pa) under warm brass bench lamp',
    pressurePa: 4.0,
    irradiance: 780,
    cooling: false,
  },
  hardVacuum: {
    id: 'hardVacuum',
    name: 'Hard Vacuum',
    subtitle: '0.01 Pa ultra-low gas density: thermal creep vanishes, disproving naive light pressure',
    pressurePa: 0.01,
    irradiance: 950,
    cooling: false,
  },
  highPressure: {
    id: 'highPressure',
    name: '180 Pa Stall',
    subtitle: 'Dense gas collapses mean free path & viscous drag halts the mica vanes',
    pressurePa: 180,
    irradiance: 850,
    cooling: false,
  },
  iceReverse: {
    id: 'iceReverse',
    name: 'Ice-Water Reverse',
    subtitle: 'Chilled glass bulb: blackened faces radiate faster (ΔT < 0), spinning backwards!',
    pressurePa: 4.0,
    irradiance: 60,
    cooling: true,
  },
};

export const RAD_CONST = {
  vaneSideM: 0.016,     // 16 mm square mica vane
  armRadiusM: 0.022,    // 22 mm lever arm to vane center
  rotorInertia: 1.4e-7, // kg·m^2 (4 light mica vanes + aluminum cross)
  alphaBlack: 0.94,     // lampblack absorptivity / emissivity
  alphaSilver: 0.12,    // polished silver absorptivity / emissivity
  pOptPa: 4.0,          // optimal thermal transpiration pressure (Pa)
  pViscPa: 18.0,        // viscous drag saturation scale (Pa)
  kCreep: 5.4e-8,       // N·m / K peak thermal creep coupling at P = pOpt
  kRad: 2.2e-11,        // N·m / (W/m^2) pure Lebedev radiation pressure (negative direction!)
  cPivot: 1.8e-9,       // N·m·s/rad jewelled needlepoint pivot drag
  cGas: 1.4e-7,         // N·m·s/rad high-pressure gas viscous drag
  tauThermal: 1.15,     // s thermal equilibration time constant
  mfpConst: 6.6e-3,     // Pa·m for air at 295 K
};

/**
 * Mean free path (mm) and Knudsen number Kn = lambda / vaneSide at pressure P (Pa).
 */
export function knudsenMetrics(pressurePa) {
  const p = Math.max(1e-4, pressurePa);
  const mfpM = RAD_CONST.mfpConst / p;
  const kn = mfpM / RAD_CONST.vaneSideM;
  let regime = 'Transition (Peak Creep)';
  if (kn > 2.5) regime = 'Free-Molecular (Hard Vacuum)';
  else if (kn < 0.015) regime = 'Continuum (Viscous Stall)';
  return { mfpMm: mfpM * 1e3, kn, regime };
}

/**
 * Equilibrium temperature difference ΔT = T_black - T_silver (K).
 * Positive under lamp illumination; negative during rapid bulb cooling (higher emissivity on black face).
 */
export function equilibriumDeltaT(irradiance, pressurePa, cooling = false) {
  const p = Math.max(1e-4, pressurePa);
  // Gas conduction increases with pressure and saturates at continuum
  const hGas = 14.0 * (p / (p + 12.0));
  const hRad = 11.5;
  const dAlpha = RAD_CONST.alphaBlack - RAD_CONST.alphaSilver;
  const lampDT = (dAlpha * irradiance) / (hRad + hGas);
  if (cooling) {
    // Black face radiates heat away faster to chilled glass wall -> T_black < T_silver
    const coolDT = -((dAlpha * 520) / (hRad + hGas * 0.65));
    return lampDT + coolDT;
  }
  return lampDT;
}

/**
 * Maxwell-Reynolds thermal transpiration torque (N·m) and pure radiation pressure torque (N·m).
 * Positive torque pushes black faces backward (classic Crookes forward spin).
 */
export function computeTorques(pressurePa, deltaT, irradiance, omega) {
  const p = Math.max(1e-4, pressurePa);
  const ratio = p / RAD_CONST.pOptPa;
  const pressureFactor = (2 * ratio) / (1 + ratio * ratio); // peaks at 1.0 when P == pOptPa

  const tauCreep = RAD_CONST.kCreep * deltaT * pressureFactor;
  // Pure radiation pressure pushes shiny silvered face harder -> negative (reverse) micro-torque
  const tauRad = -RAD_CONST.kRad * irradiance;
  const dragCoeff = RAD_CONST.cPivot + RAD_CONST.cGas * (p / (p + RAD_CONST.pViscPa));
  const tauDrag = -dragCoeff * omega;
  const tauNet = tauCreep + tauRad + tauDrag;

  return {
    tauCreep,
    tauRad,
    tauDrag,
    tauNet,
    pressureFactor,
    dragCoeff,
  };
}

/**
 * Steady-state angular speed (rad/s and RPM) for given parameters.
 */
export function steadyStateSpin(pressurePa, irradiance, cooling = false) {
  const dtEq = equilibriumDeltaT(irradiance, pressurePa, cooling);
  const { tauCreep, tauRad, dragCoeff } = computeTorques(pressurePa, dtEq, irradiance, 0);
  const omega = (tauCreep + tauRad) / dragCoeff;
  return {
    deltaT: dtEq,
    omega,
    rpm: (omega * 60) / (2 * Math.PI),
    tauCreep,
    tauRad,
  };
}

/**
 * Advance radiometer state (angle, omega, deltaT) by dt seconds using RK4.
 */
export function stepRadiometer(st, params, dt) {
  const { pressurePa, irradiance, cooling } = params;
  const dtEq = equilibriumDeltaT(irradiance, pressurePa, cooling);

  const deriv = (th, w, dT) => {
    const { tauNet } = computeTorques(pressurePa, dT, irradiance, w);
    return {
      dth: w,
      dw: tauNet / RAD_CONST.rotorInertia,
      ddT: (dtEq - dT) / RAD_CONST.tauThermal,
    };
  };

  const k1 = deriv(st.angle, st.omega, st.deltaT);
  const k2 = deriv(st.angle + 0.5 * dt * k1.dth, st.omega + 0.5 * dt * k1.dw, st.deltaT + 0.5 * dt * k1.ddT);
  const k3 = deriv(st.angle + 0.5 * dt * k2.dth, st.omega + 0.5 * dt * k2.dw, st.deltaT + 0.5 * dt * k2.ddT);
  const k4 = deriv(st.angle + dt * k3.dth, st.omega + dt * k3.dw, st.deltaT + dt * k3.ddT);

  const angle = st.angle + (dt / 6) * (k1.dth + 2 * k2.dth + 2 * k3.dth + k4.dth);
  const omega = st.omega + (dt / 6) * (k1.dw + 2 * k2.dw + 2 * k3.dw + k4.dw);
  const deltaT = st.deltaT + (dt / 6) * (k1.ddT + 2 * k2.ddT + 2 * k3.ddT + k4.ddT);
  const torques = computeTorques(pressurePa, deltaT, irradiance, omega);

  return {
    angle,
    omega,
    rpm: (omega * 60) / (2 * Math.PI),
    deltaT,
    ...torques,
    ...knudsenMetrics(pressurePa),
  };
}
