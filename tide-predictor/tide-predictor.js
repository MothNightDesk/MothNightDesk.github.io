// Exhibit No. 45 — Tide Predictor
// Pure harmonic tide-prediction engine & Lord Kelvin (1872) pulley-and-wire kinematics.
// Zero DOM dependencies so it can be unit-verified directly in Node.

export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

/**
 * Six canonical Darwin astronomical tidal constituents.
 * Speeds are exact astronomical degrees per mean solar hour.
 */
export const CONSTITUENTS = [
  {
    id: 'M2',
    name: 'Principal Lunar',
    symbol: 'M₂',
    speedDegPerHr: 28.9841042,
    periodHr: 360 / 28.9841042, // 12.4206012 h
    color: '#e5b869',
    row: 0, // upper pulley
  },
  {
    id: 'S2',
    name: 'Principal Solar',
    symbol: 'S₂',
    speedDegPerHr: 30.0,
    periodHr: 12.0,
    color: '#f28b50',
    row: 1, // lower pulley
  },
  {
    id: 'N2',
    name: 'Lunar Elliptic',
    symbol: 'N₂',
    speedDegPerHr: 28.4397295,
    periodHr: 360 / 28.4397295, // 12.6583482 h
    color: '#c9a0dc',
    row: 0,
  },
  {
    id: 'K1',
    name: 'Luni-Solar Diurnal',
    symbol: 'K₁',
    speedDegPerHr: 15.0410686,
    periodHr: 360 / 15.0410686, // 23.9344696 h
    color: '#6ec4c8',
    row: 1,
  },
  {
    id: 'O1',
    name: 'Principal Lunar Diurnal',
    symbol: 'O₁',
    speedDegPerHr: 13.9430356,
    periodHr: 360 / 13.9430356, // 25.8193417 h
    color: '#7da7e8',
    row: 0,
  },
  {
    id: 'M4',
    name: 'Shallow-Water Overtide',
    symbol: 'M₄',
    speedDegPerHr: 57.9682084,
    periodHr: 360 / 57.9682084, // 6.2103006 h
    color: '#d9738c',
    row: 1,
  },
];

export const STATIONS = [
  {
    id: 'cape-kiri',
    name: 'Cape Kiri Strait',
    subtitle: 'Mixed Semidiurnal · 38°14′N 141°30′E',
    msl: 2.15,
    maxScale: 4.6,
    amplitudes: { M2: 1.18, S2: 0.46, N2: 0.22, K1: 0.38, O1: 0.29, M4: 0.06 },
    phasesDeg:  { M2: 18,   S2: 42,   N2: 352,  K1: 112,  O1: 86,   M4: 210  },
  },
  {
    id: 'fundy',
    name: 'Bay of Fundy (Spring)',
    subtitle: 'Extreme Semidiurnal Resonance · 45°16′N 64°47′W',
    msl: 6.80,
    maxScale: 14.5,
    amplitudes: { M2: 5.35, S2: 0.88, N2: 1.12, K1: 0.16, O1: 0.12, M4: 0.08 },
    phasesDeg:  { M2: 340,  S2: 12,   N2: 318,  K1: 135,  O1: 115,  M4: 48   },
  },
  {
    id: 'southampton',
    name: 'Southampton Water',
    subtitle: 'Double High-Water M₄ Stand · 50°53′N 01°24′W',
    msl: 2.60,
    maxScale: 5.2,
    amplitudes: { M2: 1.36, S2: 0.40, N2: 0.27, K1: 0.09, O1: 0.05, M4: 0.26 },
    phasesDeg:  { M2: 325,  S2: 15,   N2: 300,  K1: 110,  O1: 350,  M4: 20   },
  },
  {
    id: 'seto',
    name: 'Seto Inland Sea',
    subtitle: 'Diurnal Inequality · 34°22′N 133°49′E',
    msl: 1.95,
    maxScale: 4.4,
    amplitudes: { M2: 0.92, S2: 0.34, N2: 0.18, K1: 0.46, O1: 0.35, M4: 0.05 },
    phasesDeg:  { M2: 312,  S2: 346,  N2: 288,  K1: 205,  O1: 178,  M4: 95   },
  },
  {
    id: 'tonkin',
    name: 'Gulf of Tonkin',
    subtitle: 'Pure Diurnal Single-Tide · 20°42′N 106°48′E',
    msl: 1.85,
    maxScale: 4.0,
    amplitudes: { M2: 0.14, S2: 0.06, N2: 0.03, K1: 0.78, O1: 0.84, M4: 0.02 },
    phasesDeg:  { M2: 75,   S2: 110,  N2: 52,   K1: 92,   O1: 64,   M4: 180  },
  },
  {
    id: 'equinoctial',
    name: 'Equinoctial King Tide',
    subtitle: 'Syzygy Perigean Alignment · All Phases Zeroed',
    msl: 3.40,
    maxScale: 7.8,
    amplitudes: { M2: 1.85, S2: 0.74, N2: 0.42, K1: 0.52, O1: 0.38, M4: 0.14 },
    phasesDeg:  { M2: 0,    S2: 0,    N2: 0,    K1: 0,    O1: 0,    M4: 0    },
  },
];

export const PAPER_FINISHES = [
  {
    id: 'admiralty',
    name: 'Admiralty Cream',
    paperBg: '#f3ebd8',
    paperEdge: '#d8caa9',
    gridMajor: 'rgba(92, 68, 42, 0.28)',
    gridMinor: 'rgba(92, 68, 42, 0.11)',
    mslLine: 'rgba(148, 88, 38, 0.62)',
    inkColor: '#1d4c6b',
    inkGlow: 'rgba(29, 76, 107, 0.18)',
    textDark: '#3f2f1e',
    brassLight: '#f0cf88',
    brassMid: '#b98b44',
    brassDark: '#5b3f18',
  },
  {
    id: 'cyanotype',
    name: 'Prussian Blueprint',
    paperBg: '#10283d',
    paperEdge: '#0a1a29',
    gridMajor: 'rgba(154, 212, 240, 0.26)',
    gridMinor: 'rgba(154, 212, 240, 0.10)',
    mslLine: 'rgba(240, 198, 116, 0.62)',
    inkColor: '#e8f7ff',
    inkGlow: 'rgba(130, 218, 255, 0.28)',
    textDark: '#cbe6f5',
    brassLight: '#f2d38d',
    brassMid: '#bd8f48',
    brassDark: '#5a3d16',
  },
  {
    id: 'sepia',
    name: 'Observatory Sepia',
    paperBg: '#e9d8bc',
    paperEdge: '#c5ad86',
    gridMajor: 'rgba(84, 52, 28, 0.28)',
    gridMinor: 'rgba(84, 52, 28, 0.12)',
    mslLine: 'rgba(146, 52, 42, 0.60)',
    inkColor: '#5c241b',
    inkGlow: 'rgba(128, 44, 30, 0.18)',
    textDark: '#3c2414',
    brassLight: '#edd08c',
    brassMid: '#b2813b',
    brassDark: '#503412',
  },
  {
    id: 'midnight',
    name: 'Night-Watch Slate',
    paperBg: '#141a22',
    paperEdge: '#0c1016',
    gridMajor: 'rgba(218, 184, 118, 0.22)',
    gridMinor: 'rgba(218, 184, 118, 0.08)',
    mslLine: 'rgba(110, 196, 200, 0.58)',
    inkColor: '#f0c878',
    inkGlow: 'rgba(240, 200, 120, 0.26)',
    textDark: '#e4d5b7',
    brassLight: '#f3d48c',
    brassMid: '#b88840',
    brassDark: '#4f3512',
  },
];

/**
 * Create a mutable predictor state for a chosen station.
 */
export function createPredictorState(stationId = 'cape-kiri') {
  const station = STATIONS.find((s) => s.id === stationId) || STATIONS[0];
  return {
    stationId: station.id,
    msl: station.msl,
    maxScale: station.maxScale,
    amplitudes: { ...station.amplitudes },
    phasesDeg: { ...station.phasesDeg },
    enabled: { M2: true, S2: true, N2: true, K1: true, O1: true, M4: true },
    timeHours: 0,
  };
}

/**
 * Evaluate exact tide height (m), rate dh/dt (m/h), and individual constituent states at timeHours.
 */
export function evaluateTide(state, timeHours = state.timeHours) {
  let sum = 0;
  let rate = 0;
  const terms = [];

  for (const c of CONSTITUENTS) {
    const active = state.enabled ? state.enabled[c.id] !== false : true;
    const amp = active ? (state.amplitudes[c.id] ?? 0) : 0;
    const phaseDeg = state.phasesDeg[c.id] ?? 0;
    const omegaRad = c.speedDegPerHr * DEG_TO_RAD;
    const angleRad = omegaRad * timeHours - phaseDeg * DEG_TO_RAD;
    const y = amp * Math.cos(angleRad);
    const dy = -amp * omegaRad * Math.sin(angleRad);

    sum += y;
    rate += dy;

    terms.push({
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      color: c.color,
      row: c.row,
      active,
      amplitude: amp,
      phaseDeg,
      angleRad,
      displacement: y,
      rate: dy,
    });
  }

  return {
    timeHours,
    height: state.msl + sum,
    anomaly: sum,
    rate,
    terms,
  };
}

/**
 * Compute Lord Kelvin (1872) pulley-and-wire mechanical geometry.
 * Each constituent drives a vertical Scotch-yoke pulley.
 * Upper-row pulleys (row 0) move UP for +y (increasing wire loop by +2y);
 * Lower-row pulleys (row 1) move DOWN for +y (increasing wire loop by +2y).
 * Thus a single inextensible wire anchored at the left pulls the weighted pen carriage
 * on the right by an exact linear sum: penAnomaly = sum(y_k).
 */
export function computeKelvinKinematics(state, timeHours = state.timeHours) {
  const evalResult = evaluateTide(state, timeHours);
  let wireDelta = 0;

  const pulleys = evalResult.terms.map((term, index) => {
    // Upper pulleys (row 0): +displacement lifts pulley upward (-screenY), lengthening wire by +2*y
    // Lower pulleys (row 1): +displacement pushes pulley downward (+screenY), lengthening wire by +2*y
    const mechanicalSign = term.row === 0 ? -1 : 1;
    const signedOffsetMeters = mechanicalSign * term.displacement;
    wireDelta += 2 * term.displacement;
    return {
      ...term,
      index,
      mechanicalSign,
      signedOffsetMeters,
    };
  });

  // Inextensible wire invariant: pen displacement = wireDelta / 2 === exact harmonic anomaly
  const penAnomaly = wireDelta / 2;
  const penHeight = state.msl + penAnomaly;

  return {
    timeHours,
    pulleys,
    wireDelta,
    penAnomaly,
    penHeight,
    exactHeight: evalResult.height,
    rate: evalResult.rate,
  };
}

/**
 * Compute lunar-solar spring/neap alignment index in [-1, +1].
 * +1 = Spring tide (M2 and S2 in phase), -1 = Neap tide (M2 and S2 in quadrature).
 */
export function computeSpringNeap(state, timeHours = state.timeHours) {
  const m2 = CONSTITUENTS[0];
  const s2 = CONSTITUENTS[1];
  const angM2 = (m2.speedDegPerHr * timeHours - (state.phasesDeg.M2 ?? 0)) * DEG_TO_RAD;
  const angS2 = (s2.speedDegPerHr * timeHours - (state.phasesDeg.S2 ?? 0)) * DEG_TO_RAD;
  const alignment = Math.cos(angS2 - angM2);
  let label = 'Mid-Tide';
  if (alignment >= 0.65) label = 'Spring Tide';
  else if (alignment <= -0.65) label = 'Neap Tide';
  else if (alignment > 0) label = 'Waxing to Spring';
  else label = 'Waning to Neap';
  return { alignment, label };
}

/**
 * Find High Water (HW) and Low Water (LW) extrema in [startHours, startHours + spanHours].
 * Uses coarse 0.15h scan followed by bisection on dh/dt = 0 to achieve < 1e-6 h precision.
 */
export function findTideExtrema(state, startHours, spanHours = 26) {
  const step = 0.15;
  const extrema = [];
  let tPrev = startHours;
  let rPrev = evaluateTide(state, tPrev).rate;

  for (let t = startHours + step; t <= startHours + spanHours + 1e-9; t += step) {
    const tCur = Math.min(t, startHours + spanHours);
    const rCur = evaluateTide(state, tCur).rate;

    if ((rPrev > 0 && rCur <= 0) || (rPrev < 0 && rCur >= 0)) {
      const type = rPrev > 0 ? 'HW' : 'LW';
      // Bisection refinement on dh/dt = 0
      let lo = tPrev;
      let hi = tCur;
      let rLo = rPrev;
      for (let iter = 0; iter < 28; iter++) {
        const mid = 0.5 * (lo + hi);
        const rMid = evaluateTide(state, mid).rate;
        if ((rLo > 0 && rMid > 0) || (rLo < 0 && rMid < 0)) {
          lo = mid;
          rLo = rMid;
        } else {
          hi = mid;
        }
      }
      const tExact = 0.5 * (lo + hi);
      const ev = evaluateTide(state, tExact);
      extrema.push({
        type,
        timeHours: tExact,
        height: ev.height,
        rate: ev.rate,
      });
    }

    tPrev = tCur;
    rPrev = rCur;
  }

  return extrema;
}

/**
 * Format hours since epoch as Day + HH:MM (e.g., "D1 14:25").
 */
export function formatTideClock(timeHours) {
  const totalMinutes = Math.round(timeHours * 60);
  const day = Math.floor(totalMinutes / 1440) + 1;
  let rem = totalMinutes % 1440;
  if (rem < 0) rem += 1440;
  const hh = Math.floor(rem / 60);
  const mm = rem % 60;
  return {
    day,
    hh,
    mm,
    hm: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    full: `Day ${day} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
  };
}
