/**
 * Zeeman Effect Magnetic-Field Spectral Splitter (Leiden, 1896)
 * Pure physics module — Normal & Anomalous Landé g_J Zeeman splitting,
 * transverse/longitudinal selection rules, and polarizer transmission.
 */

export const MU_BOHR = 9.2740100783e-24;  // J/T
export const H_PLANCK = 6.62607015e-34;   // J·s
export const LARMOR_GHZ_PER_T = (MU_BOHR / H_PLANCK) * 1e-9; // 13.9962449 GHz/T

export function landeG(L, S, J) {
  if (J === 0) return 0;
  return 1 + (J * (J + 1) + S * (S + 1) - L * (L + 1)) / (2 * J * (J + 1));
}

export const TRANSITIONS = {
  cd_normal: {
    id: 'cd_normal',
    name: 'Cd 643.8 nm (Normal)',
    lambdaNm: 643.85,
    color: '#ff5252',
    upper: { label: '¹D₂', L: 2, S: 0, J: 2 },
    lower: { label: '¹P₁', L: 1, S: 0, J: 1 }
  },
  na_d1: {
    id: 'na_d1',
    name: 'Na D₁ 589.6 nm (Quartet)',
    lambdaNm: 589.59,
    color: '#ffbe3d',
    upper: { label: '²P₁/₂', L: 1, S: 0.5, J: 0.5 },
    lower: { label: '²S₁/₂', L: 0, S: 0.5, J: 0.5 }
  },
  na_d2: {
    id: 'na_d2',
    name: 'Na D₂ 589.0 nm (Sextet)',
    lambdaNm: 589.00,
    color: '#ffcf52',
    upper: { label: '²P₃/₂', L: 1, S: 0.5, J: 1.5 },
    lower: { label: '²S₁/₂', L: 0, S: 0.5, J: 0.5 }
  }
};

export const TRIALS = [
  {
    id: 'cd-triplet',
    name: 'Cd Normal Triplet',
    transition: 'cd_normal',
    fieldT: 1.20,
    view: 'transverse',
    polarizerDeg: 45,
    note: 'Leiden 1896: S = 0 singlet-to-singlet yields Lorentz’s classic 3-line triplet (π center, σ± wings).'
  },
  {
    id: 'cd-longitudinal',
    name: 'Longitudinal Doublet',
    transition: 'cd_normal',
    fieldT: 1.20,
    view: 'longitudinal',
    polarizerDeg: 45,
    note: 'Viewing parallel to B through the bored magnet pole extinguishes the π center, leaving σ+ and σ−.'
  },
  {
    id: 'na-d1-quartet',
    name: 'Na D₁ Quartet',
    transition: 'na_d1',
    fieldT: 1.40,
    view: 'transverse',
    polarizerDeg: 45,
    note: 'Electron spin gives g(²S₁/₂)=2 and g(²P₁/₂)=2/3, splitting Sodium D₁ into an anomalous 4-line quartet!'
  },
  {
    id: 'na-d2-sextet',
    name: 'Na D₂ Sextet',
    transition: 'na_d2',
    fieldT: 1.40,
    view: 'transverse',
    polarizerDeg: 45,
    note: 'Sodium D₂ (²P₃/₂ → ²S₁/₂) splits into 6 distinct lines (±1/3 π, ±1 & ±5/3 σ±) — proof of spin g_s = 2.'
  }
];

/**
 * Compute all allowed electric-dipole Zeeman components (Δm = 0, ±1) for a transition.
 * Returns deduplicated spectral lines grouped by (shiftLarmor, pol) with relative intensities.
 */
export function computeZeemanLines(transitionId = 'cd_normal', fieldT = 1.2, view = 'transverse', polarizerDeg = 45) {
  const tr = TRANSITIONS[transitionId] || TRANSITIONS.cd_normal;
  const gU = landeG(tr.upper.L, tr.upper.S, tr.upper.J);
  const gL = landeG(tr.lower.L, tr.lower.S, tr.lower.J);

  const mVals = (J) => {
    const arr = [];
    for (let m = -J; m <= J + 1e-6; m += 1) arr.push(Number(m.toFixed(2)));
    return arr;
  };

  const upperMs = mVals(tr.upper.J);
  const lowerMs = mVals(tr.lower.J);
  const raw = [];

  for (const mU of upperMs) {
    for (const mL of lowerMs) {
      const dm = Math.round(mU - mL);
      if (Math.abs(dm) > 1) continue;
      const shiftUnits = mU * gU - mL * gL; // in units of Larmor shift (mu_B * B / h)
      const pol = dm === 0 ? 'pi' : dm > 0 ? 'sigma+' : 'sigma-';
      raw.push({ mU, mL, dm, shiftUnits, pol });
    }
  }

  // Group identical (shiftUnits, pol) lines (important for Normal Zeeman where gU = gL = 1)
  const grouped = new Map();
  for (const r of raw) {
    const key = `${r.shiftUnits.toFixed(4)}_${r.pol}`;
    if (!grouped.has(key)) {
      grouped.set(key, { shiftUnits: r.shiftUnits, pol: r.pol, count: 0 });
    }
    grouped.get(key).count += 1;
  }

  const polRad = (polarizerDeg * Math.PI) / 180;
  const cos2 = Math.cos(polRad) * Math.cos(polRad);
  const sin2 = Math.sin(polRad) * Math.sin(polRad);

  const lines = [];
  for (const g of grouped.values()) {
    let visWeight = 1.0;
    if (view === 'longitudinal') {
      // Viewing along B: pi (dipole oscillating along B) radiates ZERO along B; sigma+- circularly polarized
      visWeight = g.pol === 'pi' ? 0.0 : 1.0;
    } else {
      // Viewing perpendicular to B: pi linearly polarized || B (cos^2), sigma linearly polarized perp B (sin^2)
      visWeight = g.pol === 'pi' ? cos2 : sin2;
    }
    const shiftGhz = g.shiftUnits * LARMOR_GHZ_PER_T * fieldT;
    lines.push({
      shiftUnits: Number(g.shiftUnits.toFixed(4)),
      shiftGhz,
      pol: g.pol,
      intensity: visWeight * (0.65 + 0.35 * Math.min(2, g.count) / 2)
    });
  }

  lines.sort((a, b) => a.shiftUnits - b.shiftUnits);
  const visibleCount = lines.filter((l) => l.intensity > 0.02).length;
  return { tr, gU, gL, lines, visibleCount, larmorGhz: LARMOR_GHZ_PER_T * fieldT };
}

/**
 * Sample high-resolution spectrum I(deltaGhz) over [-spanGhz, +spanGhz].
 */
export function sampleSpectrum(transitionId, fieldT, view, polarizerDeg, spanGhz = 52, nPts = 221) {
  const z = computeZeemanLines(transitionId, fieldT, view, polarizerDeg);
  const sigmaGhz = 1.15; // Fabry-Perot instrumental linewidth
  const pts = [];
  let maxI = 1e-6;
  for (let i = 0; i < nPts; i++) {
    const df = -spanGhz + (2 * spanGhz * i) / (nPts - 1);
    let val = 0.015;
    for (const ln of z.lines) {
      if (ln.intensity <= 0.001) continue;
      val += ln.intensity * Math.exp(-0.5 * Math.pow((df - ln.shiftGhz) / sigmaGhz, 2));
    }
    if (val > maxI) maxI = val;
    pts.push({ dfGhz: Number(df.toFixed(2)), intensity: val });
  }
  for (const p of pts) p.intensity /= maxI;
  return { pts, z };
}
