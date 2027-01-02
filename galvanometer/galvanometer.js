// Mirror Galvanometer & Atlantic Telegraph — Physics & Cable Code Engine
// Exhibit No. 58 · William Thomson (Lord Kelvin), Valentia Island 1858

export const MORSE_TABLE = {
  A: '.-',    B: '-...',  C: '-.-.',  D: '-..',   E: '.',
  F: '..-.',  G: '--.',   H: '....',  I: '..',    J: '.---',
  K: '-.-',   L: '.-..',  M: '--',    N: '-.',    O: '---',
  P: '.--.',  Q: '--.-',  R: '.-.',   S: '...',   T: '-',
  U: '..-',   V: '...-',  W: '.--',   X: '-..-',  Y: '-.--',
  Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.', '-': '-....-'
};

export const REVERSE_MORSE = Object.fromEntries(
  Object.entries(MORSE_TABLE).map(([ch, code]) => [code, ch])
);

export const CABLE_PRESETS = {
  bench: {
    id: 'bench',
    name: 'Bench Test (0 km)',
    lengthKm: 0,
    tauSec: 0.015,
    attenuation: 1.0,
    noiseAmp: 0.004,
    note: 'Direct copper lead — negligible capacitance, crisp step response.'
  },
  irish: {
    id: 'irish',
    name: 'Irish Sea (110 km)',
    lengthKm: 110,
    tauSec: 0.09,
    attenuation: 0.92,
    noiseAmp: 0.012,
    note: 'Holyhead to Howth — mild RC rounding, rapid hand keying.'
  },
  atlantic1858: {
    id: 'atlantic1858',
    name: 'Atlantic 1858 (3,200 km)',
    lengthKm: 3200,
    tauSec: 0.34,
    attenuation: 0.78,
    noiseAmp: 0.028,
    note: 'Valentia Island to Trinity Bay — Kelvin RC Law of Squares dispersion.'
  },
  capekiri: {
    id: 'capekiri',
    name: 'Cape Kiri Deep (4,800 km)',
    lengthKm: 4800,
    tauSec: 0.56,
    attenuation: 0.68,
    noiseAmp: 0.042,
    note: 'Deep Pacific trench gutta-percha line — heavy dispersion & earth currents.'
  }
};

export const DISPATCH_PRESETS = [
  {
    id: 'victoria',
    label: '1858 First Dispatch',
    text: 'GLORY TO GOD IN THE HIGHEST'
  },
  {
    id: 'united',
    label: 'Valentia Inaugural',
    text: 'EUROPE AND AMERICA ARE UNITED'
  },
  {
    id: 'capekiri',
    label: 'Cape Kiri Weather',
    text: 'CAPE KIRI BAROMETER STEADY'
  },
  {
    id: 'kelvin',
    label: 'Kelvin Calibration',
    text: 'MIRROR ZERO CHECK OK'
  }
];

/**
 * Encode text into a timed sequence of telegraph pulses.
 * @param {string} text
 * @param {'cable'|'single'} mode - 'cable' uses +1 for dot, -1 for dash (equal width);
 *                                  'single' uses +1 for 1 unit (dot) and +1 for 3 units (dash).
 * @param {number} unitSec - duration of one telegraph dot unit in seconds
 * @returns {{ events: Array<{t0:number, t1:number, polarity:number, symbol:string, char:string}>, totalDur: number }}
 */
export function encodeMessage(text, mode = 'cable', unitSec = 0.28) {
  const clean = String(text || '').toUpperCase().replace(/[^A-Z0-9 .,?/-]/g, ' ').trim();
  const events = [];
  let t = 0.15;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === ' ') {
      if (events.length > 0 && !events[events.length - 1].spaceAfter) {
        events[events.length - 1].spaceAfter = true;
      }
      t += unitSec * 3.0;
      continue;
    }
    const code = MORSE_TABLE[ch];
    if (!code) continue;

    for (let j = 0; j < code.length; j++) {
      const sym = code[j];
      if (mode === 'cable') {
        const dur = unitSec * 1.15;
        events.push({
          t0: t,
          t1: t + dur,
          polarity: sym === '.' ? 1 : -1,
          symbol: sym,
          char: j === code.length - 1 ? ch : ''
        });
        t += dur + unitSec * 0.85;
      } else {
        const dur = sym === '.' ? unitSec : unitSec * 3.0;
        events.push({
          t0: t,
          t1: t + dur,
          polarity: 1,
          symbol: sym,
          char: j === code.length - 1 ? ch : ''
        });
        t += dur + unitSec * 1.0;
      }
    }
    t += unitSec * 2.1;
  }

  return { events, totalDur: t + unitSec * 2.0 };
}

/**
 * Create a new Mirror Galvanometer + Submarine Cable simulation state.
 */
export function createGalvanometerState(opts = {}) {
  return {
    // 5-stage distributed RC submarine cable ladder
    rcNodes: [0, 0, 0, 0, 0],
    // Mirror torsional mechanics (radians, scaled so 1.0 ≈ 32 divisions on ivory scale)
    theta: 0,
    omega: 0,
    // Tunable parameters
    cableId: opts.cableId || 'atlantic1858',
    tauSec: opts.tauSec ?? CABLE_PRESETS.atlantic1858.tauSec,
    attenuation: opts.attenuation ?? CABLE_PRESETS.atlantic1858.attenuation,
    noiseAmp: opts.noiseAmp ?? CABLE_PRESETS.atlantic1858.noiseAmp,
    naturalFreq: opts.naturalFreq ?? 7.8,      // rad/s (~1.24 Hz)
    dampingRatio: opts.dampingRatio ?? 0.58,   // underdamped silk suspension
    sensitivity: opts.sensitivity ?? 1.0,      // magnetic shunt multiplier (0.4 - 1.8)
    earthCurrents: opts.earthCurrents ?? true, // subtle geomagnetic drift
    mode: opts.mode || 'cable',                // 'cable' (±V) or 'single' (+V)
    // Live signals
    time: 0,
    inputVoltage: 0,     // -1, 0, +1 at transmitter key
    cableCurrent: 0,     // arrival current at receiver coil
    scaleDiv: 0,         // -40 to +40 divisions on ivory scale
    spotVelocity: 0,
    // Siphon recorder tape history
    tape: [],            // array of { t, div, input, marker }
    maxTapeSamples: 720,
    // Auto-transmitter queue
    txActive: false,
    txStartTime: 0,
    txEvents: [],
    txTotalDur: 0,
    txText: '',
    txEventIdx: 0,
    decodedText: ''
  };
}

/**
 * Compute deterministic smooth earth-current drift (geomagnetic storm micro-currents).
 */
export function earthCurrentDrift(t, amp) {
  return amp * (
    0.55 * Math.sin(t * 0.43 + 0.7) +
    0.30 * Math.sin(t * 1.17 + 2.1) +
    0.15 * Math.sin(t * 2.83 + 0.2)
  );
}

/**
 * Advance the submarine cable RC ladder and Kelvin mirror galvanometer by dt seconds.
 * Uses internal sub-stepping for unconditional numerical stability.
 */
export function stepGalvanometer(state, dt, manualKey = 0) {
  const clampedDt = Math.min(Math.max(dt, 0), 0.08);
  const subSteps = 8;
  const h = clampedDt / subSteps;

  let lastMarker = '';

  for (let s = 0; s < subSteps; s++) {
    state.time += h;

    // Determine transmitter voltage (-1, 0, +1)
    let vIn = manualKey;
    if (state.txActive && manualKey === 0) {
      const elapsed = state.time - state.txStartTime;
      if (elapsed >= state.txTotalDur) {
        state.txActive = false;
        vIn = 0;
      } else {
        // Find active event
        let activeEv = null;
        for (let i = state.txEventIdx; i < state.txEvents.length; i++) {
          const ev = state.txEvents[i];
          if (elapsed >= ev.t0 && elapsed <= ev.t1) {
            activeEv = ev;
            break;
          }
          if (elapsed > ev.t1) {
            if (ev.char && !ev._emitted) {
              ev._emitted = true;
              state.decodedText += ev.char + (ev.spaceAfter ? ' ' : '');
              lastMarker = ev.char;
            }
            state.txEventIdx = i + 1;
          }
        }
        vIn = activeEv ? activeEv.polarity : 0;
      }
    }
    state.inputVoltage = vIn;

    // 5-stage distributed RC cable line (models Kelvin's Law of Squares dispersion)
    const stageTau = Math.max(0.004, state.tauSec / state.rcNodes.length);
    const alpha = Math.min(1, h / stageTau);
    let prev = vIn * state.attenuation;
    for (let k = 0; k < state.rcNodes.length; k++) {
      state.rcNodes[k] += alpha * (prev - state.rcNodes[k]);
      prev = state.rcNodes[k];
    }

    const drift = state.earthCurrents ? earthCurrentDrift(state.time, state.noiseAmp) : 0;
    const iCoil = state.rcNodes[state.rcNodes.length - 1] + drift;
    state.cableCurrent = iCoil;

    // Second-order torsional mirror dynamics:
    // theta'' + 2 * zeta * w0 * theta' + w0^2 * theta = w0^2 * sensitivity * iCoil
    const w0 = state.naturalFreq;
    const zeta = state.dampingRatio;
    const torque = (w0 * w0) * (state.sensitivity * iCoil);
    const accel = torque - 2 * zeta * w0 * state.omega - (w0 * w0) * state.theta;

    // Semi-implicit Euler
    state.omega += accel * h;
    state.theta += state.omega * h;

    // Soft mechanical end-stops at ±1.35 rad-equiv (±42 scale divisions)
    if (state.theta > 1.35) {
      state.theta = 1.35;
      if (state.omega > 0) state.omega *= -0.2;
    } else if (state.theta < -1.35) {
      state.theta = -1.35;
      if (state.omega < 0) state.omega *= -0.2;
    }
  }

  // Optical lever: mirror deflection maps to ±40 divisions on the curved ivory scale
  // (2 * theta reflected beam amplification)
  state.scaleDiv = Math.max(-42, Math.min(42, state.theta * 34.0));
  state.spotVelocity = state.omega * 34.0;

  // Record siphon-recorder ink strip sample
  state.tape.push({
    t: state.time,
    div: state.scaleDiv,
    input: state.inputVoltage,
    marker: lastMarker
  });
  if (state.tape.length > state.maxTapeSamples) {
    state.tape.shift();
  }

  return state;
}

/**
 * Start transmitting a message through the submarine cable.
 */
export function startTransmission(state, text, unitSec = 0.28) {
  const { events, totalDur } = encodeMessage(text, state.mode, unitSec);
  state.txActive = true;
  state.txStartTime = state.time;
  state.txEvents = events.map(e => ({ ...e, _emitted: false }));
  state.txTotalDur = totalDur;
  state.txText = String(text || '').toUpperCase();
  state.txEventIdx = 0;
  state.decodedText = '';
  return state;
}

/**
 * Compute theoretical Kelvin arrival delay estimate (seconds) for display.
 */
export function arrivalDelaySec(tauSec) {
  // 5-stage RC cascade inflection / 50% rise occurs near ~0.92 * tauSec
  return tauSec * 0.92;
}
