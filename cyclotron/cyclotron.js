/**
 * Cyclotron Dee Particle Accelerator (Berkeley, 1931)
 * Pure physics module — isochronous cyclotron resonance, spiral orbits, extraction energy & relativistic phase slip.
 */

export const E_CHARGE = 1.602176634e-19;   // C
export const AMU_KG = 1.6605390666e-27;    // kg
export const C_LIGHT = 2.99792458e8;       // m/s

export const IONS = {
  proton:   { id: 'proton',   name: 'Proton (¹H⁺)',    qZ: 1, massAmu: 1.0072765, color: '#5ce1e6' },
  deuteron: { id: 'deuteron', name: 'Deuteron (²H⁺)',  qZ: 1, massAmu: 2.0135532, color: '#f2c15a' },
  alpha:    { id: 'alpha',    name: 'Alpha (⁴He²⁺)',   qZ: 2, massAmu: 4.0015062, color: '#ff8a65' }
};

export const TRIALS = [
  {
    id: 'berkeley-proton',
    name: 'Berkeley Proton',
    ion: 'proton',
    fieldT: 1.20,
    deeVoltageKv: 45,
    deeRadiusM: 0.35,
    relativistic: false,
    note: 'Lawrence & Livingston (1931): protons stay in exact phase with the 18.3 MHz RF Dees up to extraction.'
  },
  {
    id: 'deuteron-beam',
    name: 'Deuteron (1.5 T)',
    ion: 'deuteron',
    fieldT: 1.50,
    deeVoltageKv: 55,
    deeRadiusM: 0.42,
    relativistic: false,
    note: 'Twice the proton mass halves the RF frequency (11.4 MHz) while delivering 19.0 MeV deuterons.'
  },
  {
    id: 'alpha-beam',
    name: 'Alpha ⁴He²⁺',
    ion: 'alpha',
    fieldT: 1.40,
    deeVoltageKv: 50,
    deeRadiusM: 0.40,
    relativistic: false,
    note: 'Doubly charged alphas gain 2·eV_RF per gap crossing and reach 30.1 MeV at R = 0.40 m.'
  },
  {
    id: 'relativistic-slip',
    name: 'Relativistic Slip',
    ion: 'proton',
    fieldT: 1.80,
    deeVoltageKv: 65,
    deeRadiusM: 0.58,
    relativistic: true,
    note: 'Above ~15 MeV, relativistic mass increase γm slows the proton behind the fixed RF, halting acceleration!'
  }
];

export function cyclotronFreqMhz(ionId = 'proton', fieldT = 1.2) {
  const ion = IONS[ionId] || IONS.proton;
  const q = ion.qZ * E_CHARGE;
  const m = ion.massAmu * AMU_KG;
  return ((q * fieldT) / (2 * Math.PI * m)) * 1e-6;
}

/**
 * Classical extraction kinetic energy (MeV) at Dee radius R_max: K = q^2 B^2 R^2 / (2 m).
 */
export function extractionEnergyMev(ionId = 'proton', fieldT = 1.2, deeRadiusM = 0.35) {
  const ion = IONS[ionId] || IONS.proton;
  const q = ion.qZ * E_CHARGE;
  const m = ion.massAmu * AMU_KG;
  const kJ = (q * q * fieldT * fieldT * deeRadiusM * deeRadiusM) / (2 * m);
  return kJ / (E_CHARGE * 1e6);
}

/**
 * Simulate half-turn by half-turn spiral acceleration across the Dee gap.
 * Returns array of semicircles { halfTurn, radiusM, energyMev, phaseDeg, gamma } + summary.
 */
export function simulateSpiral(ionId = 'proton', fieldT = 1.2, deeVoltageKv = 45, deeRadiusM = 0.35, relativistic = false, maxHalfTurns = 180) {
  const ion = IONS[ionId] || IONS.proton;
  const q = ion.qZ * E_CHARGE;
  const m = ion.massAmu * AMU_KG;
  const mc2Mev = (m * C_LIGHT * C_LIGHT) / (E_CHARGE * 1e6);
  const vRfMev = (ion.qZ * deeVoltageKv) * 1e-3;

  let energyMev = 0.02; // initial ion source injection energy
  let phaseRad = 0.0;
  const steps = [];
  let extracted = false;
  let stalled = false;

  for (let k = 1; k <= maxHalfTurns; k++) {
    const kick = vRfMev * Math.cos(phaseRad);
    if (relativistic && kick <= 0) {
      stalled = true;
      break;
    }
    energyMev = Math.max(0.01, energyMev + kick);
    const gamma = 1 + energyMev / mc2Mev;
    // Relativistic momentum p = sqrt(K(K + 2mc^2))/c; classical p = sqrt(2mK)
    const kJ = energyMev * E_CHARGE * 1e6;
    const p = relativistic
      ? Math.sqrt(kJ * (kJ + 2 * m * C_LIGHT * C_LIGHT)) / C_LIGHT
      : Math.sqrt(2 * m * kJ);
    const r = p / (q * fieldT);

    steps.push({
      halfTurn: k,
      radiusM: r,
      energyMev,
      phaseDeg: (phaseRad * 180) / Math.PI,
      gamma
    });

    if (r >= deeRadiusM) {
      extracted = true;
      break;
    }
    if (relativistic) {
      // Half-turn period increases by factor gamma -> phase slip = pi * (gamma - 1)
      phaseRad += Math.PI * (gamma - 1);
    }
  }

  const last = steps[steps.length - 1] || { radiusM: 0, energyMev: 0, phaseDeg: 0, gamma: 1, halfTurn: 0 };
  return {
    ion,
    freqMhz: cyclotronFreqMhz(ionId, fieldT),
    classicalMaxMev: extractionEnergyMev(ionId, fieldT, deeRadiusM),
    steps,
    finalEnergyMev: last.energyMev,
    finalRadiusM: last.radiusM,
    finalPhaseDeg: last.phaseDeg,
    finalGamma: last.gamma,
    halfTurns: last.halfTurn,
    extracted,
    stalled
  };
}
