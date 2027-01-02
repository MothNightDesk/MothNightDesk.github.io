/**
 * Josephson Superconducting Tunnel Junction & DC SQUID (Cambridge, 1962)
 * Pure physics module — flux quantum Phi_0 = h/(2e), Josephson constant K_J = 2e/h,
 * DC SQUID interference I_max(Phi) = 2 I_c |cos(pi Phi / Phi_0)|, and RCSJ I-V curve.
 */

export const H_PLANCK = 6.62607015e-34;       // J·s
export const E_CHARGE = 1.602176634e-19;      // C
export const PHI_0_WB = H_PLANCK / (2 * E_CHARGE);          // 2.067833848e-15 Wb
export const K_J_GHZ_PER_MV = (2 * E_CHARGE / H_PLANCK) * 1e-12; // 483.5978484 GHz/mV

export const TRIALS = [
  {
    id: 'zero-flux',
    name: 'Zero Flux (Φ = 0)',
    fluxPhi0: 0.0,
    biasUa: 65,
    icUa: 50,
    rOhm: 4.0,
    note: 'At integer flux quanta (Φ = nΦ₀), both Josephson junctions interfere constructively: I_max = 2 I_c = 100 µA (V = 0!).'
  },
  {
    id: 'half-flux-null',
    name: 'Half-Flux Null (0.5 Φ₀)',
    fluxPhi0: 0.50,
    biasUa: 65,
    icUa: 50,
    rOhm: 4.0,
    note: 'At Φ = 0.5 Φ₀, destructive Cooper-pair interference collapses I_max → 0, switching the SQUID into a finite voltage state!'
  },
  {
    id: 'ac-josephson',
    name: 'AC Josephson (1 mV)',
    fluxPhi0: 0.25,
    biasUa: 260,
    icUa: 50,
    rOhm: 4.0,
    note: 'Above I_max, a DC voltage V drives Cooper pairs to oscillate at exact quantum frequency f_J = (2e/h)V = 483.6 GHz/mV.'
  },
  {
    id: 'high-flux-beat',
    name: '3.0 Φ₀ Fraunhofer Beat',
    fluxPhi0: 3.00,
    biasUa: 80,
    icUa: 50,
    rOhm: 4.0,
    note: 'Higher flux reveals the slower single-junction Fraunhofer sinc envelope modulating the rapid SQUID oscillations.'
  }
];

function sinc(x) {
  if (Math.abs(x) < 1e-8) return 1.0;
  return Math.sin(x) / x;
}

/**
 * DC SQUID critical supercurrent I_max (uA) at external flux fluxPhi0 (in units of Phi_0).
 * Includes gentle single-junction Fraunhofer envelope (junction area = 1/12 of loop area).
 */
export function squidCriticalCurrentUa(fluxPhi0, icUa = 50) {
  const cosTerm = Math.abs(Math.cos(Math.PI * fluxPhi0));
  const env = Math.abs(sinc((Math.PI * fluxPhi0) / 12.0));
  return 2 * icUa * cosTerm * env;
}

/**
 * Overdamped RCSJ time-averaged DC voltage (mV) for bias current biasUa (uA),
 * critical current imaxUa (uA), and normal shunt resistance rOhm (Ohms).
 */
export function rcsjVoltageMv(biasUa, imaxUa, rOhm = 4.0) {
  const absI = Math.abs(biasUa);
  if (absI <= imaxUa) return 0.0;
  const vUv = Math.sign(biasUa) * rOhm * Math.sqrt(absI * absI - imaxUa * imaxUa);
  return vUv * 1e-3; // convert uV -> mV
}

/**
 * AC Josephson oscillation frequency in GHz for DC voltage vMv (mV).
 */
export function acJosephsonFreqGhz(vMv) {
  return K_J_GHZ_PER_MV * Math.abs(vMv);
}

/**
 * Sample SQUID modulation curve I_max(Phi/Phi_0) over [-span, +span].
 */
export function sampleFluxCurve(icUa = 50, span = 3.5, nPts = 211) {
  const pts = [];
  for (let i = 0; i < nPts; i++) {
    const f = -span + (2 * span * i) / (nPts - 1);
    pts.push({ fluxPhi0: Number(f.toFixed(4)), iMaxUa: squidCriticalCurrentUa(f, icUa) });
  }
  return pts;
}

export function evaluateState(fluxPhi0, biasUa, icUa = 50, rOhm = 4.0) {
  const iMaxUa = squidCriticalCurrentUa(fluxPhi0, icUa);
  const vMv = rcsjVoltageMv(biasUa, iMaxUa, rOhm);
  const freqGhz = acJosephsonFreqGhz(vMv);
  const superconducting = Math.abs(biasUa) <= iMaxUa;
  return {
    fluxPhi0,
    fluxWb: fluxPhi0 * PHI_0_WB,
    biasUa,
    icUa,
    rOhm,
    iMaxUa,
    vMv,
    freqGhz,
    superconducting
  };
}
