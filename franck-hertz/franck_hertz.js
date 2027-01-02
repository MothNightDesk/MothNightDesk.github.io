// Franck–Hertz Mercury & Neon Quantum Tube (Berlin, 1914)
// Quantized inelastic electron-atom collisions, luminous glow bands & I(Va) sawtooth curve

export const HC_EV_NM = 1239.841984; // h*c in eV·nm

export const GASES = {
  Hg: {
    id: 'Hg',
    name: 'Mercury Vapor (Hg)',
    E1: 4.886,          // eV (6^1S_0 -> 6^3P_1 resonance transition, 253.7 nm UV)
    contactV: 1.60,     // V (cathode-grid contact potential)
    maxVa: 36.0,        // V
    defaultVa: 23.5,    // V (4 luminous bands)
    defaultTempC: 178,  // °C
    glowHex: '#8b7dff', // soft violet-blue fluorescence representation of 253.7 nm UV
    glowCore: '#d8d2ff',
    photonNote: '253.7 nm UV resonance'
  },
  Ne: {
    id: 'Ne',
    name: 'Neon Gas (Ne)',
    E1: 18.70,          // eV (2p -> 3p excitation; visible orange-red 3p -> 3s cascade)
    contactV: 1.20,     // V
    maxVa: 80.0,        // V
    defaultVa: 62.0,    // V (3 vivid orange bands)
    defaultTempC: 25,   // room-temp gas fill
    glowHex: '#ff6a33', // vivid neon orange-red glow
    glowCore: '#ffd6a8',
    photonNote: '585–640 nm visible cascade'
  }
};

export const TRIALS = [
  {
    id: 'hg-four-bands',
    name: 'Mercury · 4 Quantum Bands',
    short: '1 · Hg 23.5 V',
    gas: 'Hg',
    Va: 23.5,
    Vr: 1.5,
    tempC: 178,
    note: 'At 23.5 V in 178 °C mercury vapor, electrons undergo 4 discrete 4.89 eV inelastic collisions, lighting 4 spaced glow bands.'
  },
  {
    id: 'hg-first-dip',
    name: 'First 4.9 eV Trough',
    short: '2 · First Dip',
    gas: 'Hg',
    Va: 7.4,
    Vr: 1.8,
    tempC: 182,
    note: 'Just past the first 4.89 eV excitation threshold, electrons lose nearly all kinetic energy and are turned back by Vr.'
  },
  {
    id: 'ne-visible',
    name: 'Neon · Visible Orange Bands',
    short: '3 · Neon 62 V',
    gas: 'Ne',
    Va: 62.0,
    Vr: 2.0,
    tempC: 25,
    note: 'Neon’s 18.7 eV excitation cascades down via 585–640 nm transitions, making 3 glowing tangerine bands visible to the naked eye.'
  },
  {
    id: 'hg-cold',
    name: 'Cold Tube (140 °C)',
    short: '4 · Cold 140°C',
    gas: 'Hg',
    Va: 23.5,
    Vr: 1.5,
    tempC: 140,
    note: 'Lower oven temperature reduces Hg vapor density and lengthens the mean free path, weakening the quantum current dips.'
  }
];

/**
 * Resonance photon wavelength lambda = h*c / E1 (in nm).
 */
export function photonWavelengthNm(E1) {
  return HC_EV_NM / Math.max(0.1, E1);
}

/**
 * Vapor-density collision coupling strength in [0.18, 1.0].
 * For Hg, strongly dependent on oven temperature (140-210 °C); for Ne, constant ~0.88.
 */
export function collisionCoupling(gasId, tempC) {
  if (gasId === 'Ne') return 0.88;
  // Smooth sigmoid-like vapor pressure activation between 135 °C and 195 °C
  const x = (tempC - 135) / 60;
  return Math.max(0.15, Math.min(1.0, 0.15 + 0.85 * (1 / (1 + Math.exp(-(x - 0.35) * 6)))));
}

/**
 * Normalized spatial positions x_j in (0, 1] along cathode-to-grid region
 * where electrons reach integer multiples j * E1 of kinetic energy and emit photons.
 */
export function excitationBands(gasId, Va) {
  const g = GASES[gasId] || GASES.Hg;
  const Veff = Va - g.contactV;
  if (Veff < g.E1) return [];
  const count = Math.floor(Veff / g.E1);
  const bands = [];
  for (let j = 1; j <= count; j++) {
    bands.push({
      order: j,
      xNorm: (j * g.E1) / Veff,
      energyEv: j * g.E1
    });
  }
  return bands;
}

/**
 * Smooth, physically authentic Franck–Hertz anode current I(Va) in nanoamperes (nA).
 * Peaks occur cleanly at V_eff = n * E1 (so ΔV_peak = E1), troughs just past each threshold
 * as slow post-collision electrons fail to surmount the retarding potential Vr.
 */
export function anodeCurrent({ gasId, Va, Vr = 1.5, tempC = 178 }) {
  const g = GASES[gasId] || GASES.Hg;
  const Veff = Va - g.contactV;
  if (Veff <= 0.05) return 0;

  const E1 = g.E1;
  const coupling = collisionCoupling(gasId, tempC);

  // Rising Child-Langmuir-like space-charge envelope (nA)
  const normV = Veff / E1;
  const envelope = 16 * Math.pow(normV, 1.32) * (1 / (1 + 0.08 * Vr));

  // Retarding barrier cutoff near V_eff < Vr
  const barrierPass = 1 / (1 + Math.exp(-3.5 * (Veff - Vr * 0.85)));

  // Periodic quantized inelastic troughs centered at V_eff = (k + 0.24) * E1
  // leaving clean maxima right at V_eff = k * E1 (for k = 1, 2, 3, ...)
  const sigma = 0.115 * E1;
  const dipDepth = Math.min(0.84, coupling * (0.42 + 0.16 * Math.min(3.0, Vr)));

  let transmission = 1.0;
  const maxOrder = Math.ceil(g.maxVa / E1) + 1;
  for (let k = 1; k <= maxOrder; k++) {
    const center = (k + 0.24) * E1;
    const d = (Veff - center) / sigma;
    // Crisp onset at k*E1, gentler recovery toward (k+1)*E1
    const asym = Veff > center ? 0.78 : 1.65;
    const dip = dipDepth * Math.exp(-0.5 * d * d * asym * asym);
    transmission *= (1 - dip);
  }

  return Math.max(0, envelope * barrierPass * transmission);
}

/**
 * Sample the full I(Va) sweep and locate local current peaks for ΔV verification.
 */
export function sweepCurve({ gasId, Vr = 1.5, tempC = 178, steps = 400 }) {
  const g = GASES[gasId] || GASES.Hg;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const Va = (i / steps) * g.maxVa;
    pts.push({ Va, I: anodeCurrent({ gasId, Va, Vr, tempC }) });
  }
  const peaks = [];
  for (let i = 2; i < pts.length - 2; i++) {
    if (pts[i].I > pts[i - 1].I && pts[i].I >= pts[i + 1].I && pts[i].I > 2.0) {
      // Check it's a genuine peak (not tiny noise)
      if (pts[i].I > pts[i - 2].I && pts[i].I > pts[i + 2].I) {
        peaks.push(pts[i]);
      }
    }
  }
  return { pts, peaks };
}
