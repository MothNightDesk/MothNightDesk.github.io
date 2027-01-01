// Exhibit No. 51 — Seismograph (Cape Kiri Observatory Milne-Shaw Horizontal Pendulum)
// Pure physics & smoked-drum seismogram engine (browser + Node ESM compatible)

export const SEISMO_PALETTES = {
  lampblack: {
    id: 'lampblack',
    name: 'Lampblack & Ivory',
    drumBg: '#0b0c0e',
    drumSoot: '#131519',
    drumRim: '#c99b4d',
    drumRimDark: '#6b4d1f',
    trace: '#f4ead2',
    traceGlow: 'rgba(246, 224, 174, 0.34)',
    grid: 'rgba(220, 198, 152, 0.10)',
    tick: 'rgba(242, 190, 107, 0.52)',
    pMarker: '#78d5ff',
    sMarker: '#ff8a5b',
    surfMarker: '#f2be6b',
    trainMarker: '#a4e887',
    pier: '#1b1f27',
    brass: '#d8ad5c',
    copper: '#c46c44',
    accent: '#f2be6b',
  },
  sepia: {
    id: 'sepia',
    name: 'Sepia Wax & Brass',
    drumBg: '#19120d',
    drumSoot: '#241a13',
    drumRim: '#d2a256',
    drumRimDark: '#704d1f',
    trace: '#f8e6c1',
    traceGlow: 'rgba(244, 198, 118, 0.32)',
    grid: 'rgba(235, 195, 132, 0.11)',
    tick: 'rgba(235, 180, 95, 0.55)',
    pMarker: '#8bd8d2',
    sMarker: '#f27d52',
    surfMarker: '#f3c36e',
    trainMarker: '#c8df88',
    pier: '#251c16',
    brass: '#dfa957',
    copper: '#bf683d',
    accent: '#ebb25c',
  },
  blueprint: {
    id: 'blueprint',
    name: 'Prussian Blueprint',
    drumBg: '#091a2e',
    drumSoot: '#0e2642',
    drumRim: '#a9c6df',
    drumRimDark: '#3f6282',
    trace: '#edf6ff',
    traceGlow: 'rgba(154, 212, 255, 0.38)',
    grid: 'rgba(166, 214, 255, 0.14)',
    tick: 'rgba(170, 220, 255, 0.55)',
    pMarker: '#7ff0ff',
    sMarker: '#ffb07c',
    surfMarker: '#ffe082',
    trainMarker: '#a4f5a6',
    pier: '#102236',
    brass: '#c4d8ea',
    copper: '#8eb4d4',
    accent: '#8cd3ff',
  },
};

export const SEISMO_PRESETS = {
  midnight: {
    id: 'midnight',
    name: 'Calm Midnight Microseisms',
    subtitle: 'Cape Kiri Observatory Cellar · 00:40 JST',
    T0: 8.0,
    zeta: 0.55,
    gain: 45,
    drumSpeed: 30,
    seaState: 0.32,
    autoEvent: null,
  },
  train: {
    id: 'train',
    name: '01:15 Kiri Line Night Mail',
    subtitle: 'Coastal Viaduct Crossing · 1.2 km East',
    T0: 6.0,
    zeta: 0.42,
    gain: 55,
    drumSpeed: 40,
    seaState: 0.28,
    autoEvent: 'train',
  },
  gale: {
    id: 'gale',
    name: 'Pacific Gale Swell',
    subtitle: 'Headland Surf Breakers · 4.2 m Swell',
    T0: 10.0,
    zeta: 0.62,
    gain: 50,
    drumSpeed: 30,
    seaState: 0.88,
    autoEvent: 'surf',
  },
  kuril: {
    id: 'kuril',
    name: 'M6.2 Kuril Trench Teleseism',
    subtitle: 'Epicenter 480 km NE · P, S & Surface Coda',
    T0: 12.0,
    zeta: 0.58,
    gain: 62,
    drumSpeed: 35,
    seaState: 0.26,
    autoEvent: 'quake',
  },
};

// Real seismic wave velocities (km/s) & Omori distance constant
export const VP_KM_S = 6.2;
export const VS_KM_S = 3.55;
export const OMORI_K = (VP_KM_S * VS_KM_S) / (VP_KM_S - VS_KM_S); // ~8.305 km/s

/**
 * Compute true S-P arrival lag in seconds for an epicentral distance in km.
 */
export function computeSPLagSeconds(distanceKm) {
  return distanceKm * (1 / VS_KM_S - 1 / VP_KM_S);
}

/**
 * Compute epicentral distance in km from observed S-P lag in seconds (Omori's formula).
 */
export function estimateDistanceFromSPLag(spLagSec) {
  return spLagSec * OMORI_K;
}

/**
 * Compute natural angular frequency omega0 (rad/s) from natural period T0 (s).
 */
export function omegaFromPeriod(T0) {
  return (2 * Math.PI) / Math.max(1.0, T0);
}

/**
 * Compute damped natural frequency and logarithmic decrement for diagnostic readouts.
 */
export function pendulumDiagnostics(T0, zeta) {
  const omega0 = omegaFromPeriod(T0);
  const underdamped = zeta < 1.0;
  const omegaD = underdamped ? omega0 * Math.sqrt(Math.max(0, 1 - zeta * zeta)) : 0;
  const Td = underdamped && omegaD > 0 ? (2 * Math.PI) / omegaD : Infinity;
  const logDec = underdamped ? (2 * Math.PI * zeta) / Math.sqrt(Math.max(1e-6, 1 - zeta * zeta)) : Infinity;
  const dampingRatio1Cycle = underdamped ? Math.exp(-logDec) : 0;
  return { omega0, omegaD, Td, logDec, dampingRatio1Cycle, underdamped };
}

/**
 * Single 4th-order Runge-Kutta step for the driven damped horizontal pendulum:
 *   x'' + 2 * zeta * omega0 * x' + omega0^2 * x = -a_g(t)
 */
export function rk4PendulumStep(x, v, dt, T0, zeta, accelFn, t) {
  const w0 = omegaFromPeriod(T0);
  const w02 = w0 * w0;
  const c = 2 * zeta * w0;

  const dv = (xi, vi, ti) => -c * vi - w02 * xi - accelFn(ti);

  const k1x = v;
  const k1v = dv(x, v, t);

  const k2x = v + 0.5 * dt * k1v;
  const k2v = dv(x + 0.5 * dt * k1x, v + 0.5 * dt * k1v, t + 0.5 * dt);

  const k3x = v + 0.5 * dt * k2v;
  const k3v = dv(x + 0.5 * dt * k2x, v + 0.5 * dt * k2v, t + 0.5 * dt);

  const k4x = v + dt * k3v;
  const k4v = dv(x + dt * k3x, v + dt * k3v, t + dt);

  return {
    x: x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    v: v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v),
  };
}

/**
 * Create a new seismograph simulation state.
 */
export function createSeismoState(presetId = 'midnight') {
  const preset = SEISMO_PRESETS[presetId] || SEISMO_PRESETS.midnight;
  return {
    t: 0,
    x: 0, // relative boom displacement (mm)
    v: 0, // relative boom velocity (mm/s)
    ag: 0, // instantaneous ground acceleration (mm/s^2)
    T0: preset.T0,
    zeta: preset.zeta,
    gain: preset.gain,
    drumSpeed: preset.drumSpeed, // mm/min (controls sweep speed)
    seaState: preset.seaState,
    palette: 'lampblack',
    paused: false,
    events: [], // active seismic sources: quake, train, surf, tap
    // Helical smoked-paper drum recording
    numTracks: 8,
    activeTrack: 0,
    drumProgress: 0, // 0..1 across current revolution
    drumRevSeconds: 32, // seconds per full drum sweep at 30 mm/min
    tracks: Array.from({ length: 8 }, () => []), // each point: { u, y, tag }
    annotations: [], // { track, u, label, colorKey }
    peakGroundMmS2: 0,
    lastQuakeInfo: null,
    nextAutoSurf: 6.5,
  };
}

/**
 * Trigger a distant oceanic earthquake (P-wave, S-wave, Surface/Love-Rayleigh coda).
 * Uses compressed visual travel time (1:6 scale) while preserving true Omori distance math.
 */
export function triggerQuake(state, { magnitude = 6.2, distanceKm = 480, label = 'Kuril Trench' } = {}) {
  const trueSpLag = computeSPLagSeconds(distanceKm);
  // Visual P-to-S delay compressed so the whole teleseism unfolds gracefully across ~30s
  const visualSpLag = Math.max(3.2, Math.min(11.5, trueSpLag / 6.0));
  const visualSurfLag = visualSpLag * 1.65;
  const ampScale = Math.pow(10, (magnitude - 5.4) * 0.42) * Math.min(1.6, 360 / Math.max(120, distanceKm));

  const ev = {
    type: 'quake',
    label: `M${magnitude.toFixed(1)} ${label}`,
    magnitude,
    distanceKm,
    trueSpLag,
    tStart: state.t + 0.4,
    tP: state.t + 0.4,
    tS: state.t + 0.4 + visualSpLag,
    tSurf: state.t + 0.4 + visualSurfLag,
    duration: visualSurfLag + 18.0,
    amp: 2.8 * ampScale,
    markedP: false,
    markedS: false,
    markedSurf: false,
  };
  state.events.push(ev);
  state.lastQuakeInfo = {
    label: ev.label,
    magnitude,
    distanceKm,
    trueSpLag,
    estimatedKm: estimateDistanceFromSPLag(trueSpLag),
  };
  return ev;
}

/**
 * Trigger the 01:15 Kiri Line Night Mail steam train crossing the coastal viaduct.
 */
export function triggerTrain(state) {
  const ev = {
    type: 'train',
    label: '01:15 Kiri Line Mail',
    tStart: state.t + 0.2,
    duration: 15.0,
    amp: 3.1,
    marked: false,
  };
  state.events.push(ev);
  return ev;
}

/**
 * Trigger a heavy Pacific surf breaker slamming the Cape Kiri cliff pier.
 */
export function triggerSurfBreaker(state, strength = 1.0) {
  const ev = {
    type: 'surf',
    label: 'Headland Breaker',
    tStart: state.t,
    duration: 5.5,
    amp: 2.2 * strength,
    phase: Math.random() * Math.PI * 2,
  };
  state.events.push(ev);
  return ev;
}

/**
 * Trigger a sharp manual calibration tap on the slate pier.
 */
export function triggerPierTap(state, strength = 1.0) {
  const ev = {
    type: 'tap',
    label: 'Pier Calibration Tap',
    tStart: state.t,
    duration: 0.45,
    amp: 11.5 * strength,
    marked: false,
  };
  state.events.push(ev);
  return ev;
}

/**
 * Evaluate total horizontal ground acceleration a_g(t) in mm/s^2 from continuous
 * Pacific microseisms + all active discrete seismic events.
 */
export function evaluateGroundAccel(state, t) {
  // 1. Continuous Pacific ocean-swell double-frequency microseisms (T ~ 6.4s & 7.9s)
  const sea = state.seaState;
  let ag =
    sea * 0.42 * Math.sin(2 * Math.PI * t / 6.4 + 0.3) +
    sea * 0.31 * Math.sin(2 * Math.PI * t / 7.9 + 1.7) +
    sea * 0.16 * Math.sin(2 * Math.PI * t / 3.1 + 0.8) +
    sea * 0.09 * Math.sin(2 * Math.PI * t / 1.45 + 2.4);

  // 2. Active discrete events
  for (let i = 0; i < state.events.length; i++) {
    const ev = state.events[i];
    if (t < ev.tStart || t > ev.tStart + ev.duration) continue;

    if (ev.type === 'tap') {
      const dt = t - ev.tStart;
      // Crisp damped half-sine impulse
      ag += ev.amp * Math.exp(-dt * 14.0) * Math.sin(Math.PI * Math.min(1, dt / 0.11));
    } else if (ev.type === 'surf') {
      const dt = t - ev.tStart;
      const env = Math.sin(Math.min(1, dt / 0.7) * Math.PI * 0.5) * Math.exp(-dt * 0.72);
      ag += ev.amp * env * (0.72 * Math.sin(2 * Math.PI * 0.62 * dt + ev.phase) + 0.28 * Math.sin(2 * Math.PI * 1.45 * dt));
    } else if (ev.type === 'train') {
      const dt = t - ev.tStart;
      const mid = ev.duration * 0.46;
      const sigma = ev.duration * 0.22;
      const env = Math.exp(-0.5 * Math.pow((dt - mid) / sigma, 2));
      // Rail-joint cadence + locomotive chug harmonics
      const chug = 0.55 + 0.45 * Math.sin(2 * Math.PI * 1.9 * dt);
      ag +=
        ev.amp *
        env *
        chug *
        (0.45 * Math.sin(2 * Math.PI * 4.7 * dt) +
          0.35 * Math.sin(2 * Math.PI * 7.3 * dt + 1.1) +
          0.2 * Math.sin(2 * Math.PI * 2.1 * dt + 0.5));
    } else if (ev.type === 'quake') {
      // P-wave (compressional, higher frequency, smaller amplitude)
      if (t >= ev.tP) {
        const dp = t - ev.tP;
        const envP = Math.min(1, dp / 0.45) * Math.exp(-dp * 0.34);
        ag +=
          ev.amp *
          0.55 *
          envP *
          (0.62 * Math.sin(2 * Math.PI * 2.8 * dp) + 0.38 * Math.sin(2 * Math.PI * 4.4 * dp + 0.9));
      }
      // S-wave (shear, stronger horizontal motion, mid frequency)
      if (t >= ev.tS) {
        const ds = t - ev.tS;
        const envS = Math.min(1, ds / 0.6) * Math.exp(-ds * 0.2);
        ag +=
          ev.amp *
          1.35 *
          envS *
          (0.65 * Math.sin(2 * Math.PI * 1.35 * ds + 0.4) + 0.35 * Math.sin(2 * Math.PI * 2.15 * ds + 1.6));
      }
      // Surface / Rayleigh-Love long-period rolling coda
      if (t >= ev.tSurf) {
        const dl = t - ev.tSurf;
        const envL = Math.min(1, dl / 1.4) * Math.exp(-dl * 0.14);
        ag +=
          ev.amp *
          1.05 *
          envL *
          (0.74 * Math.sin(2 * Math.PI * 0.52 * dl + 0.2) + 0.26 * Math.sin(2 * Math.PI * 0.88 * dl + 1.2));
      }
    }
  }

  return ag;
}

/**
 * Advance the seismograph physics and smoked-paper drum by dt seconds.
 */
export function stepSeismograph(state, dt) {
  if (state.paused || dt <= 0) return;
  const clampedDt = Math.min(dt, 0.08);

  // Occasional autonomous surf breaker during high sea states
  if (state.seaState >= 0.65 && state.t >= state.nextAutoSurf) {
    triggerSurfBreaker(state, 0.65 + state.seaState * 0.55);
    state.nextAutoSurf = state.t + 5.5 + Math.random() * 6.0;
  }

  const subSteps = 4;
  const h = clampedDt / subSteps;
  const accelFn = (ti) => evaluateGroundAccel(state, ti);

  for (let s = 0; s < subSteps; s++) {
    const next = rk4PendulumStep(state.x, state.v, h, state.T0, state.zeta, accelFn, state.t);
    state.x = next.x;
    state.v = next.v;
    state.t += h;
  }

  state.ag = evaluateGroundAccel(state, state.t);
  const absAg = Math.abs(state.ag);
  if (absAg > state.peakGroundMmS2) {
    state.peakGroundMmS2 = absAg;
  } else {
    state.peakGroundMmS2 *= Math.pow(0.92, clampedDt);
  }

  // Advance drum progress (drumSpeed 30 mm/min => 32s per revolution)
  const revSeconds = 32 * (30 / Math.max(10, state.drumSpeed));
  state.drumRevSeconds = revSeconds;
  const prevProgress = state.drumProgress;
  state.drumProgress += clampedDt / revSeconds;

  // Wrap around to next helical track on the smoked drum
  if (state.drumProgress >= 1.0) {
    state.drumProgress -= 1.0;
    state.activeTrack = (state.activeTrack + 1) % state.numTracks;
    state.tracks[state.activeTrack] = [];
    // Remove old annotations on the newly overwritten track
    state.annotations = state.annotations.filter((a) => a.track !== state.activeTrack);
  }

  // Mark arrival phases on the smoked paper
  for (let i = 0; i < state.events.length; i++) {
    const ev = state.events[i];
    if (ev.type === 'quake') {
      if (!ev.markedP && state.t >= ev.tP) {
        ev.markedP = true;
        state.annotations.push({ track: state.activeTrack, u: state.drumProgress, label: 'P', colorKey: 'pMarker' });
      }
      if (!ev.markedS && state.t >= ev.tS) {
        ev.markedS = true;
        state.annotations.push({ track: state.activeTrack, u: state.drumProgress, label: 'S', colorKey: 'sMarker' });
      }
      if (!ev.markedSurf && state.t >= ev.tSurf) {
        ev.markedSurf = true;
        state.annotations.push({ track: state.activeTrack, u: state.drumProgress, label: 'L', colorKey: 'surfMarker' });
      }
    } else if (ev.type === 'train' && !ev.marked && state.t >= ev.tStart + 1.0) {
      ev.marked = true;
      state.annotations.push({ track: state.activeTrack, u: state.drumProgress, label: '01:15', colorKey: 'trainMarker' });
    } else if (ev.type === 'tap' && !ev.marked && state.t >= ev.tStart) {
      ev.marked = true;
      state.annotations.push({ track: state.activeTrack, u: state.drumProgress, label: 'TAP', colorKey: 'surfMarker' });
    }
  }

  // Prune finished events
  state.events = state.events.filter((ev) => state.t <= ev.tStart + ev.duration + 0.5);

  // Convert pendulum displacement x (mm) -> stylus deflection (normalized -1..1 per track)
  const stylusNorm = Math.max(-1.65, Math.min(1.65, (state.x * state.gain) / 14.5));

  // Record point onto active smoked-paper track (also add subtle 10-second electromagnetic time pip)
  const track = state.tracks[state.activeTrack];
  const lastU = track.length > 0 ? track[track.length - 1].u : -1;
  if (state.drumProgress - lastU >= 0.0018 || state.drumProgress < prevProgress) {
    const isPip = Math.floor(state.t / 10) !== Math.floor((state.t - clampedDt) / 10);
    track.push({ u: state.drumProgress, y: stylusNorm, pip: isPip });
  }
}

/**
 * Wipe the smoked drum clean with fresh lampblack soot.
 */
export function reSmokeDrum(state) {
  state.tracks = Array.from({ length: state.numTracks }, () => []);
  state.annotations = [];
  state.activeTrack = 0;
  state.drumProgress = 0;
}

/**
 * Pre-roll the drum so the observatory opens with rich live microseisms already etched.
 */
export function preRollDrum(state, seconds = 44) {
  const dt = 0.05;
  const steps = Math.floor(seconds / dt);
  for (let i = 0; i < steps; i++) {
    stepSeismograph(state, dt);
  }
}
