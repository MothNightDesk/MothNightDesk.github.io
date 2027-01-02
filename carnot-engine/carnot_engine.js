// Carnot Reversible Heat Engine & P-V / T-S Cycle Engine
// Paris (1824) — Sadi Carnot, Réflexions sur la puissance motrice du feu

export const R_GAS = 8.314462618; // J / (mol·K)

/**
 * Compute exact Carnot cycle states and thermodynamics for n=1 mol ideal gas.
 * @param {{TH:number, TC:number, rIso:number, gamma:number, V1?:number, n?:number}} p
 */
export function computeCarnotCycle(p) {
  const TH = Math.max(200, p.TH);
  const TC = Math.max(100, Math.min(TH - 10, p.TC));
  const rIso = Math.max(1.15, p.rIso);
  const gamma = p.gamma ?? (5 / 3);
  const n = p.n ?? 1.0;
  const V1 = p.V1 ?? 1.0; // arbitrary volume unit (m^3 * 1e-2 or L scaled)
  const Cv = R_GAS / (gamma - 1);

  const adiaFactor = Math.pow(TH / TC, 1 / (gamma - 1));
  const V2 = V1 * rIso;
  const V3 = V2 * adiaFactor;
  const V4 = V1 * adiaFactor;

  const P1 = (n * R_GAS * TH) / V1;
  const P2 = (n * R_GAS * TH) / V2;
  const P3 = (n * R_GAS * TC) / V3;
  const P4 = (n * R_GAS * TC) / V4;

  const dS = n * R_GAS * Math.log(rIso);
  const QH = TH * dS;
  const QC = TC * dS;
  const W12 = QH;
  const W23 = n * Cv * (TH - TC);
  const W34 = -QC;
  const W41 = -n * Cv * (TH - TC);
  const Wnet = W12 + W23 + W34 + W41;
  const eta = 1 - TC / TH;
  const clausius = QH / TH - QC / TC;

  const states = {
    A: { label: 'A', V: V1, P: P1, T: TH, S: 0 },
    B: { label: 'B', V: V2, P: P2, T: TH, S: dS },
    C: { label: 'C', V: V3, P: P3, T: TC, S: dS },
    D: { label: 'D', V: V4, P: P4, T: TC, S: 0 },
  };

  return {
    TH, TC, rIso, gamma, n, Cv,
    V1, V2, V3, V4, P1, P2, P3, P4,
    dS, QH, QC, W12, W23, W34, W41, Wnet, eta, clausius,
    states,
  };
}

/**
 * Sample (V, P, T, S, strokeIdx, strokeName, reservoir) at cycle phase phi in [0, 1).
 */
export function sampleStateAtPhase(cycle, phi) {
  const f = ((phi % 1) + 1) % 1;
  const { TH, TC, gamma, n, V1, V2, V3, V4, dS } = cycle;

  if (f < 0.25) {
    const u = f / 0.25;
    const V = V1 * Math.pow(V2 / V1, u);
    const T = TH;
    const P = (n * R_GAS * T) / V;
    const S = u * dS;
    return { V, P, T, S, stroke: 0, name: '1. Isothermal Expansion (T_H)', reservoir: 'hot' };
  } else if (f < 0.5) {
    const u = (f - 0.25) / 0.25;
    const V = V2 * Math.pow(V3 / V2, u);
    const T = TH * Math.pow(V2 / V, gamma - 1);
    const P = (n * R_GAS * T) / V;
    return { V, P, T, S: dS, stroke: 1, name: '2. Adiabatic Expansion (Q = 0)', reservoir: 'insulated' };
  } else if (f < 0.75) {
    const u = (f - 0.5) / 0.25;
    const V = V3 * Math.pow(V4 / V3, u);
    const T = TC;
    const P = (n * R_GAS * T) / V;
    const S = (1 - u) * dS;
    return { V, P, T, S, stroke: 2, name: '3. Isothermal Compression (T_C)', reservoir: 'cold' };
  } else {
    const u = (f - 0.75) / 0.25;
    const V = V4 * Math.pow(V1 / V4, u);
    const T = TC * Math.pow(V4 / V, gamma - 1);
    const P = (n * R_GAS * T) / V;
    return { V, P, T, S: 0, stroke: 3, name: '4. Adiabatic Compression (Q = 0)', reservoir: 'insulated' };
  }
}

/**
 * Sample all 4 strokes for plotting & numerical P dV verification.
 */
export function sampleCycleCurves(cycle, perStroke = 60) {
  const strokes = [[], [], [], []];
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i <= perStroke; i++) {
      const phi = (s + i / perStroke) * 0.25;
      const clampedPhi = (s === 3 && i === perStroke) ? 0 : phi;
      strokes[s].push(sampleStateAtPhase(cycle, clampedPhi));
    }
  }
  return strokes;
}

/**
 * Numerically integrate ∮ P dV around the sampled Carnot loop via trapezoidal rule.
 */
export function integratePVWork(cycle, perStroke = 200) {
  const strokes = sampleCycleCurves(cycle, perStroke);
  let total = 0;
  for (let s = 0; s < 4; s++) {
    const pts = strokes[s];
    for (let i = 0; i < pts.length - 1; i++) {
      total += 0.5 * (pts[i].P + pts[i + 1].P) * (pts[i + 1].V - pts[i].V);
    }
  }
  return total;
}
