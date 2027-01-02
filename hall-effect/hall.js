/**
 * Hall Effect Semiconductor & Metal Probe (Johns Hopkins, 1879)
 * Pure physics module — Hall voltage V_H = R_H * I * B / t, carrier sign, drift velocity.
 */

export const E_CHARGE = 1.602176634e-19; // C

export const MATERIALS = {
  n_si: {
    id: 'n_si',
    name: 'n-Type Silicon',
    carrierSign: -1,
    carrierLabel: 'Electrons (e⁻)',
    densityM3: 2.0e21,
    mobility: 0.135, // m^2 / (V·s)
    color: '#5ce1e6'
  },
  p_si: {
    id: 'p_si',
    name: 'p-Type Silicon',
    carrierSign: +1,
    carrierLabel: 'Holes (h⁺)',
    densityM3: 2.0e21,
    mobility: 0.048,
    color: '#ff8a65'
  },
  au: {
    id: 'au',
    name: 'Gold Foil (1879)',
    carrierSign: -1,
    carrierLabel: 'Electrons (e⁻)',
    densityM3: 5.90e28,
    mobility: 0.0043,
    color: '#f2c15a'
  },
  zn: {
    id: 'zn',
    name: 'Zinc (Anomalous +)',
    carrierSign: +1,
    carrierLabel: 'Hole-dominated',
    densityM3: 1.89e29,
    mobility: 0.0018,
    color: '#b0c4de'
  }
};

export const TRIALS = [
  {
    id: 'n-silicon',
    name: 'n-Type Silicon (−)',
    material: 'n_si',
    currentMa: 20,
    fieldT: 0.80,
    thicknessMm: 0.50,
    note: 'Negative electrons deflect downward under B_z > 0, producing a strong negative Hall voltage V_H.'
  },
  {
    id: 'p-silicon',
    name: 'p-Type Silicon (+)',
    material: 'p_si',
    currentMa: 20,
    fieldT: 0.80,
    thicknessMm: 0.50,
    note: 'Positive holes drift opposite to electrons — Lorentz force pushes them to the SAME edge, flipping V_H positive!'
  },
  {
    id: 'hall-1879-gold',
    name: 'Hall 1879 Gold Leaf',
    material: 'au',
    currentMa: 200,
    fieldT: 1.20,
    thicknessMm: 0.01,
    note: 'Edwin Hall’s 1879 gold leaf: huge metallic electron density yields microvolt-scale V_H.'
  },
  {
    id: 'reverse-b',
    name: 'Reversed Field (−B)',
    material: 'n_si',
    currentMa: 20,
    fieldT: -0.80,
    thicknessMm: 0.50,
    note: 'Flipping the electromagnet polarity reverses the Lorentz force and inverts the sign of V_H exactly.'
  }
];

/**
 * Hall coefficient R_H = sign / (n * e) in m^3 / C.
 */
export function hallCoefficient(materialId = 'n_si') {
  const m = MATERIALS[materialId] || MATERIALS.n_si;
  return m.carrierSign / (m.densityM3 * E_CHARGE);
}

/**
 * Full Hall bar evaluation.
 * Standard bar width w = 10 mm = 0.01 m.
 */
export function evaluateHall(materialId = 'n_si', currentMa = 20, fieldT = 0.8, thicknessMm = 0.5, widthMm = 10.0) {
  const m = MATERIALS[materialId] || MATERIALS.n_si;
  const I = Number(currentMa) * 1e-3;     // A
  const B = Number(fieldT);               // T
  const t = Math.max(0.005, Number(thicknessMm)) * 1e-3; // m
  const w = Math.max(1, Number(widthMm)) * 1e-3;         // m

  const Rh = hallCoefficient(materialId); // m^3 / C
  // V_H = R_H * I * B / t  (in Volts)
  const vHallV = (Rh * I * B) / t;
  const eHallVm = vHallV / w;
  const vDriftMs = I / (m.densityM3 * E_CHARGE * w * t);
  const hallAngleDeg = (Math.atan(m.mobility * Math.abs(B)) * 180) / Math.PI;

  return {
    material: m,
    currentMa,
    fieldT: B,
    thicknessMm,
    Rh,
    vHallV,
    vHallMv: vHallV * 1e3,
    vHallUv: vHallV * 1e6,
    eHallVm,
    vDriftMs,
    hallAngleDeg
  };
}
