// Harmonium — Victorian Brass-Stop Free-Reed Pump Organ Engine
// Pure ES module: free-reed tuning (Equal & Quarter-Comma Meantone),
// bellows wind-chest ODE, pressure-dependent reed pitch sag,
// stop registration acoustics, and 6 Cape Kiri chorale rolls.

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// 25 keys: C3 (MIDI 48) through C5 (MIDI 72)
export const MIN_MIDI = 48;
export const MAX_MIDI = 72;

// Quarter-comma meantone offsets in cents relative to 12-TET (anchored at A4 = 440 Hz)
// Fifth = 5^(1/4) ≈ 696.5784 cents (narrowed by 1/4 syntonic comma = 5.3765 cents)
const MEANTONE_FIFTH_CENTS = 1200 * Math.log2(Math.pow(5, 0.25)); // 696.5784284662087
// Circle-of-fifths steps from A (pitch class 9):
// C:-3, C#:+4, D:-1, D#:-6 (Eb), E:+1, F:-4, F#:+3, G:-2, G#:+5, A:0, A#:-5 (Bb), B:+2
const FIFTHS_FROM_A = {
  0: -3, // C
  1: 4,  // C#
  2: -1, // D
  3: -6, // Eb
  4: 1,  // E
  5: -4, // F
  6: 3,  // F#
  7: -2, // G
  8: 5,  // G#
  9: 0,  // A
  10: -5, // Bb
  11: 2, // B
};

export const STOPS = [
  {
    id: 'bourdon16',
    name: "Bourdon 16'",
    short: "16'",
    pitchMult: 0.5,
    detuneCents: 0,
    airDraw: 0.044,
    gain: 0.34,
    cutoffHz: 950,
    brightness: 0.45,
    wave: 'bourdon',
    desc: 'Warm sub-octave mahogany bass reed',
  },
  {
    id: 'diapason8',
    name: "Diapason 8'",
    short: "8'",
    pitchMult: 1.0,
    detuneCents: 0,
    airDraw: 0.036,
    gain: 0.38,
    cutoffHz: 1850,
    brightness: 0.72,
    wave: 'diapason',
    desc: 'Principal brass parlor free-reed',
  },
  {
    id: 'flute4',
    name: "Flute 4'",
    short: "4'",
    pitchMult: 2.0,
    detuneCents: 0,
    airDraw: 0.028,
    gain: 0.24,
    cutoffHz: 2900,
    brightness: 0.85,
    wave: 'flute',
    desc: 'Clear upper-octave singing reed',
  },
  {
    id: 'celeste8',
    name: "Voix Céleste",
    short: "8'~",
    pitchMult: 1.0,
    detuneCents: 7.5,
    airDraw: 0.032,
    gain: 0.28,
    cutoffHz: 1650,
    brightness: 0.65,
    wave: 'celeste',
    desc: 'Gently detuned +7.5¢ beating rank',
  },
];

export const FINISHES = {
  walnut: {
    id: 'walnut',
    name: 'Fumed Walnut & Brass',
    woodDark: '#261810',
    woodMid: '#432a1b',
    woodLight: '#634028',
    woodGrain: 'rgba(20, 10, 5, 0.28)',
    panelBg: '#1c120c',
    brassLight: '#f3d48c',
    brassMid: '#c99b49',
    brassDark: '#7a561e',
    felt: '#7d1e24',
    porcelain: '#f5efe0',
    accent: '#e5b869',
  },
  rosewood: {
    id: 'rosewood',
    name: 'Rosewood & Gilt',
    woodDark: '#2b1216',
    woodMid: '#4c2026',
    woodLight: '#6e3239',
    woodGrain: 'rgba(24, 6, 9, 0.30)',
    panelBg: '#1f0e11',
    brassLight: '#f9dfa0',
    brassMid: '#d4a24c',
    brassDark: '#825b1c',
    felt: '#274d3b',
    porcelain: '#faf3e5',
    accent: '#f0c474',
  },
  driftwood: {
    id: 'driftwood',
    name: 'Cape Kiri Driftwood',
    woodDark: '#232629',
    woodMid: '#3a3f44',
    woodLight: '#555c63',
    woodGrain: 'rgba(15, 18, 22, 0.28)',
    panelBg: '#191c1f',
    brassLight: '#e7d6a7',
    brassMid: '#b59d65',
    brassDark: '#6e5c35',
    felt: '#2a465c',
    porcelain: '#f0ede4',
    accent: '#d6be86',
  },
  ebony: {
    id: 'ebony',
    name: 'Ebonized Chapel',
    woodDark: '#121318',
    woodMid: '#1f222a',
    woodLight: '#333845',
    woodGrain: 'rgba(6, 7, 10, 0.36)',
    panelBg: '#0d0e13',
    brassLight: '#eed28b',
    brassMid: '#c29848',
    brassDark: '#73541c',
    felt: '#6b1d28',
    porcelain: '#f4efe2',
    accent: '#e3b764',
  },
};

// 6 Cape Kiri Chorale & Nocturne Rolls
// Each event: { beat, dur, notes: [midi, ...] }
export const ROLLS = [
  {
    id: 'vespers',
    name: 'Cape Kiri Vespers',
    keySig: 'D minor',
    bpm: 64,
    totalBeats: 32,
    stops: ['bourdon16', 'diapason8', 'celeste8'],
    tremulant: true,
    swell: 0.62,
    events: [
      { beat: 0, dur: 4, notes: [50, 57, 62, 65] },
      { beat: 4, dur: 4, notes: [48, 55, 60, 64] },
      { beat: 8, dur: 4, notes: [58, 62, 65, 69] },
      { beat: 12, dur: 4, notes: [57, 61, 64, 69] },
      { beat: 16, dur: 4, notes: [50, 57, 62, 65] },
      { beat: 20, dur: 4, notes: [55, 58, 62, 67] },
      { beat: 24, dur: 4, notes: [57, 61, 64, 67] },
      { beat: 28, dur: 4, notes: [50, 57, 62, 66] }, // Picardy third
    ],
  },
  {
    id: 'lantern_prelude',
    name: 'Winter Lantern Prelude',
    keySig: 'F major',
    bpm: 72,
    totalBeats: 32,
    stops: ['diapason8', 'flute4', 'celeste8'],
    tremulant: false,
    swell: 0.70,
    events: [
      { beat: 0, dur: 4, notes: [53, 57, 60, 65] },
      { beat: 4, dur: 2, notes: [53, 58, 62, 65] },
      { beat: 6, dur: 2, notes: [53, 57, 60, 64] },
      { beat: 8, dur: 4, notes: [50, 57, 62, 65] },
      { beat: 12, dur: 4, notes: [48, 55, 60, 64] },
      { beat: 16, dur: 4, notes: [58, 62, 65, 70] },
      { beat: 20, dur: 4, notes: [57, 60, 65, 69] },
      { beat: 24, dur: 4, notes: [55, 60, 64, 67] },
      { beat: 28, dur: 4, notes: [53, 57, 60, 65] },
    ],
  },
  {
    id: 'fog_pavane',
    name: 'Harbor Fog Pavane',
    keySig: 'A minor',
    bpm: 60,
    totalBeats: 32,
    stops: ['bourdon16', 'diapason8'],
    tremulant: true,
    swell: 0.52,
    events: [
      { beat: 0, dur: 4, notes: [57, 60, 64, 69] },
      { beat: 4, dur: 4, notes: [55, 59, 62, 67] },
      { beat: 8, dur: 4, notes: [53, 57, 60, 65] },
      { beat: 12, dur: 4, notes: [52, 56, 59, 64] },
      { beat: 16, dur: 4, notes: [50, 57, 60, 65] },
      { beat: 20, dur: 4, notes: [48, 55, 60, 64] },
      { beat: 24, dur: 4, notes: [52, 56, 59, 64] },
      { beat: 28, dur: 4, notes: [57, 60, 64, 69] },
    ],
  },
  {
    id: 'brass_hymn',
    name: 'Brass & Cedar Hymn',
    keySig: 'C major',
    bpm: 68,
    totalBeats: 32,
    stops: ['bourdon16', 'diapason8', 'flute4'],
    tremulant: false,
    swell: 0.80,
    events: [
      { beat: 0, dur: 4, notes: [48, 55, 60, 64] },
      { beat: 4, dur: 4, notes: [53, 57, 60, 65] },
      { beat: 8, dur: 4, notes: [55, 59, 62, 67] },
      { beat: 12, dur: 4, notes: [48, 55, 60, 64] },
      { beat: 16, dur: 4, notes: [57, 60, 64, 69] },
      { beat: 20, dur: 4, notes: [50, 57, 62, 65] },
      { beat: 24, dur: 4, notes: [55, 59, 62, 67] },
      { beat: 28, dur: 4, notes: [48, 55, 60, 72] },
    ],
  },
  {
    id: 'midnight_ricercar',
    name: 'Midnight Tides Ricercar',
    keySig: 'G minor',
    bpm: 78,
    totalBeats: 32,
    stops: ['diapason8', 'flute4'],
    tremulant: false,
    swell: 0.68,
    events: [
      { beat: 0, dur: 2, notes: [55, 62] },
      { beat: 2, dur: 2, notes: [55, 62, 67] },
      { beat: 4, dur: 2, notes: [58, 62, 65] },
      { beat: 6, dur: 2, notes: [57, 60, 66] },
      { beat: 8, dur: 4, notes: [55, 58, 62, 67] },
      { beat: 12, dur: 4, notes: [53, 57, 60, 65] },
      { beat: 16, dur: 4, notes: [51, 55, 58, 63] },
      { beat: 20, dur: 4, notes: [50, 54, 57, 62] },
      { beat: 24, dur: 4, notes: [48, 55, 60, 63] },
      { beat: 28, dur: 4, notes: [55, 59, 62, 67] },
    ],
  },
  {
    id: 'newyear_chorale',
    name: 'New Year Bells Chorale',
    keySig: 'D major',
    bpm: 70,
    totalBeats: 32,
    stops: ['bourdon16', 'diapason8', 'flute4', 'celeste8'],
    tremulant: true,
    swell: 0.85,
    events: [
      { beat: 0, dur: 4, notes: [50, 57, 62, 66] },
      { beat: 4, dur: 4, notes: [55, 59, 62, 67] },
      { beat: 8, dur: 4, notes: [57, 61, 64, 69] },
      { beat: 12, dur: 4, notes: [50, 57, 62, 66] },
      { beat: 16, dur: 4, notes: [59, 62, 66, 71] },
      { beat: 20, dur: 4, notes: [55, 59, 62, 67] },
      { beat: 24, dur: 4, notes: [57, 61, 64, 69] },
      { beat: 28, dur: 4, notes: [50, 57, 62, 66, 70 - 4] }, // D5=74 out of range; keep 66
    ],
  },
];

// Clean up any duplicate note in newyear_chorale
ROLLS[5].events[7].notes = [50, 57, 62, 66, 69];

export function midiToNoteName(midi) {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function isBlackKey(midi) {
  const pc = ((midi % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

/**
 * Compute frequency (Hz) for a MIDI note in either 'equal' (12-TET)
 * or 'meantone' (quarter-comma meantone, pure 5:4 major thirds, A4 = 440 Hz).
 */
export function midiToFreq(midi, temperament = 'equal', a4Hz = 440) {
  if (temperament !== 'meantone') {
    return a4Hz * Math.pow(2, (midi - 69) / 12);
  }
  const pc = ((midi % 12) + 12) % 12;
  const fifths = FIFTHS_FROM_A[pc];
  // Compute pitch-class cents relative to A within [-600, 600) or [0, 1200)
  // First compute exact meantone cents from A4 for pitch class in octave of A4 (MIDI 69)
  const rawCentsFromA = fifths * MEANTONE_FIFTH_CENTS;
  // Wrap to match standard semitone offset from A (pc - 9)
  const tetSemisFromA = pc - 9; // -9..+2
  const tetCentsFromA = tetSemisFromA * 100;
  // Find integer octaves k so rawCentsFromA + 1200*k is closest to tetCentsFromA
  const k = Math.round((tetCentsFromA - rawCentsFromA) / 1200);
  const pcCentsFromA = rawCentsFromA + 1200 * k;

  // Octave difference between this MIDI note and (69 + tetSemisFromA)
  const refMidi = 69 + tetSemisFromA;
  const octaveDiff = (midi - refMidi) / 12;
  const totalCentsFromA4 = pcCentsFromA + octaveDiff * 1200;
  return a4Hz * Math.pow(2, totalCentsFromA4 / 1200);
}

/**
 * Pressure-dependent free-reed pitch sag in cents.
 * Below operating pressure (0.35), brass free reeds flatten slightly;
 * at nominal pressure (0.55–0.85), pitch is stable (0 cents);
 * at very high pressure (>0.92), slight sharpening (+2 cents).
 */
export function computeReedPitchSagCents(pressure) {
  const p = Math.max(0, Math.min(1, pressure));
  if (p < 0.35) {
    const deficit = (0.35 - p) / 0.35;
    return -14.0 * deficit * deficit;
  }
  if (p > 0.90) {
    return 2.0 * ((p - 0.90) / 0.10);
  }
  return 0;
}

/**
 * Convert normalized wind pressure [0, 1] to organ-builder's water column (cm H2O).
 * Typical French harmonium operates at 4–14 cm H2O.
 */
export function pressureToCmH2O(pressure) {
  return Math.max(0, Math.min(1, pressure)) * 16.0;
}

/**
 * Step the bellows wind-chest ODE forward by dt seconds.
 * @param {object} state { pressure, leftTreadle, rightTreadle, tremPhase }
 * @param {object} input { dt, pumpFlow, activeNoteCount, activeStopIds, autoPump, tremulant }
 * @returns {object} updated { pressure, airDrawRate, effectivePressure, tremPhase }
 */
export function stepBellows(state, input) {
  const dt = Math.max(0, Math.min(0.1, input.dt || 0));
  const activeStopIds = input.activeStopIds || [];
  const noteCount = Math.max(0, input.activeNoteCount || 0);

  let stopDrawSum = 0;
  for (const s of STOPS) {
    if (activeStopIds.includes(s.id)) stopDrawSum += s.airDraw;
  }

  // Base leather-valve leakage + active reed draw
  const kLeak = 0.085;
  const airDrawRate = kLeak + noteCount * stopDrawSum;

  // Auto-pump governor maintains ~0.72 nominal wind pressure smoothly
  let pumpFlow = Math.max(0, input.pumpFlow || 0);
  if (input.autoPump) {
    const targetP = 0.72;
    const error = targetP - state.pressure;
    const steadyFeed = targetP * airDrawRate;
    pumpFlow = Math.max(pumpFlow, Math.max(0, steadyFeed + error * 2.2));
  }

  // Exact exponential/Euler step for dP/dt = pumpFlow - airDrawRate * P
  let nextP = state.pressure + (pumpFlow - airDrawRate * state.pressure) * dt;
  nextP = Math.max(0, Math.min(1.0, nextP));

  // Tremulant mechanical beater at 5.4 Hz
  const tremFreq = 5.4;
  const nextTremPhase = ((state.tremPhase || 0) + dt * tremFreq * Math.PI * 2) % (Math.PI * 2);
  const tremMod = input.tremulant ? 1 + 0.065 * Math.sin(nextTremPhase) : 1.0;
  const effectivePressure = Math.max(0, Math.min(1.0, nextP * tremMod));

  return {
    pressure: nextP,
    airDrawRate,
    effectivePressure,
    tremPhase: nextTremPhase,
  };
}

/**
 * Compute reed speaking amplitude [0, 1] from effective wind pressure and knee swell.
 * Reeds require a tiny threshold pressure (~0.05) before speaking.
 */
export function computeReedGain(effectivePressure, swell = 0.7) {
  const p = Math.max(0, Math.min(1, effectivePressure));
  if (p <= 0.04) return 0;
  const speaking = Math.pow((p - 0.04) / 0.96, 0.78);
  const swellFactor = 0.35 + 0.65 * Math.max(0, Math.min(1, swell));
  return Math.min(1, speaking * swellFactor);
}

/**
 * Query active MIDI notes from a chorale roll at a given beat position.
 */
export function getRollActiveNotes(roll, beatPos) {
  if (!roll || !roll.events) return [];
  const b = ((beatPos % roll.totalBeats) + roll.totalBeats) % roll.totalBeats;
  const out = new Set();
  for (const ev of roll.events) {
    if (b >= ev.beat && b < ev.beat + ev.dur) {
      for (const n of ev.notes) out.add(n);
    }
  }
  return Array.from(out).sort((a, b2) => a - b2);
}

/**
 * Build keyboard geometry metadata for C3..C5 (15 white keys, 10 black keys).
 */
export function buildKeyboardLayout() {
  const keys = [];
  let whiteIdx = 0;
  for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
    const black = isBlackKey(midi);
    if (!black) {
      keys.push({
        midi,
        name: midiToNoteName(midi),
        isBlack: false,
        whiteIndex: whiteIdx,
      });
      whiteIdx++;
    } else {
      // Positioned between previous white key (whiteIdx - 1) and next white key (whiteIdx)
      keys.push({
        midi,
        name: midiToNoteName(midi),
        isBlack: true,
        whiteIndex: whiteIdx - 1,
      });
    }
  }
  return { keys, whiteCount: whiteIdx };
}
