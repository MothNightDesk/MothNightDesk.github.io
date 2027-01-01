// Phonautograph (1857) — Édouard-Léon Scott de Martinville
// Pure physics & acoustic etching engine: exponential horn cutoff,
// damped parchment diaphragm response, helical lead-screw cylinder kinematics,
// dual-trace soot etching (acoustic signal + 256 Hz tuning-fork time-base),
// and optical playback reconstruction.

export const SPEED_OF_SOUND = 343.0; // m/s at 20 °C

export const ACOUSTIC_SOURCES = [
  {
    id: 'clair_de_lune',
    name: 'Au Clair de la Lune (1860)',
    subtitle: 'Paris soot-cylinder folk phrase · G3–A3–B3',
    baseFreq: 196.0, // G3
    description: 'The iconic 1860 Paris vocal phrase etched by Scott de Martinville onto lampblack paper.',
    harmonics: [1.0, 0.58, 0.34, 0.22, 0.12, 0.06],
    melody: [
      { dur: 0.48, ratio: 1.0 },     // G3
      { dur: 0.48, ratio: 1.0 },     // G3
      { dur: 0.48, ratio: 1.0 },     // G3
      { dur: 0.48, ratio: 1.1225 },  // A3
      { dur: 0.92, ratio: 1.2599 },  // B3
      { dur: 0.92, ratio: 1.1225 },  // A3
      { dur: 0.48, ratio: 1.0 },     // G3
      { dur: 0.48, ratio: 1.2599 },  // B3
      { dur: 0.48, ratio: 1.1225 },  // A3
      { dur: 0.48, ratio: 1.1225 },  // A3
      { dur: 1.20, ratio: 1.0 }      // G3
    ],
    vibratoHz: 5.2,
    vibratoDepth: 0.012
  },
  {
    id: 'tuning_fork',
    name: '256 Hz Koenig Fork',
    subtitle: 'Pure scientific C4 sinusoidal standard',
    baseFreq: 256.0,
    description: 'Rudolph Koenig’s Paris acoustic standard — a near-pure sine wave for calibrating cylinder speed.',
    harmonics: [1.0, 0.04, 0.015],
    melody: [{ dur: 4.0, ratio: 1.0 }],
    vibratoHz: 0,
    vibratoDepth: 0
  },
  {
    id: 'beat_forks',
    name: 'Dual-Fork Beats (256 & 262 Hz)',
    subtitle: '6.0 Hz acoustic interference envelope',
    baseFreq: 256.0,
    beatFreq: 262.0,
    description: 'Two slightly detuned brass tuning forks producing a visible 6 Hz waxing-and-waning amplitude beat.',
    harmonics: [1.0, 0.05],
    melody: [{ dur: 4.0, ratio: 1.0 }],
    vibratoHz: 0,
    vibratoDepth: 0
  },
  {
    id: 'violin_a4',
    name: 'Bowed Violin (A4 · 440 Hz)',
    subtitle: 'Helmholtz slip-stick sawtooth overtones',
    baseFreq: 440.0,
    description: 'Rich odd and even overtones from a rosined horsehair bow exciting a spruce belly.',
    harmonics: [1.0, 0.72, 0.48, 0.36, 0.25, 0.18, 0.11],
    melody: [
      { dur: 1.4, ratio: 1.0 },
      { dur: 0.8, ratio: 1.1225 },
      { dur: 1.6, ratio: 1.2599 },
      { dur: 1.2, ratio: 0.8909 }
    ],
    vibratoHz: 5.8,
    vibratoDepth: 0.014
  },
  {
    id: 'cape_foghorn',
    name: 'Cape Kiri Diaphone',
    subtitle: 'Low brass reed horn · 110 Hz + fifth',
    baseFreq: 110.0,
    description: 'Deep compressed-air lighthouse diaphone echoing across the midnight headland.',
    harmonics: [1.0, 0.65, 0.55, 0.30, 0.22, 0.14],
    melody: [
      { dur: 2.2, ratio: 1.0 },
      { dur: 0.7, ratio: 0.75 }, // classic diaphone drop
      { dur: 1.3, ratio: 0.0 }   // sea hush pause
    ],
    vibratoHz: 1.8,
    vibratoDepth: 0.008
  },
  {
    id: 'moth_bell',
    name: 'Night-Desk Glass Bell',
    subtitle: 'Inharmonic struck chime · 330 Hz',
    baseFreq: 330.0,
    description: 'Struck crystal bell with shimmering inharmonic partials (1.0, 2.76, 5.40) decaying in soot.',
    harmonics: [1.0, 0.42, 0.24, 0.12],
    inharmonicRatios: [1.0, 2.756, 5.404, 8.93],
    melody: [
      { dur: 1.8, ratio: 1.0, strike: true },
      { dur: 1.8, ratio: 1.1892, strike: true },
      { dur: 2.2, ratio: 1.4983, strike: true }
    ],
    vibratoHz: 0,
    vibratoDepth: 0
  }
];

export const FINISHES = {
  paris: {
    id: 'paris',
    name: 'Paris 1857',
    bgTop: '#16110d',
    bgBot: '#0c0907',
    paper: '#171412',
    sootDark: '#0c0a09',
    sootMid: '#1c1815',
    sootHighlight: '#2b2520',
    etchStroke: '#f4e7c8',
    etchGlow: 'rgba(244, 231, 200, 0.38)',
    forkStroke: '#d4a65a',
    brassLight: '#f3d896',
    brassMid: '#b88a3e',
    brassDark: '#5b4118',
    woodLight: '#5a3822',
    woodDark: '#2a180d',
    ink: '#f0e2c4',
    muted: '#a49072',
    accent: '#e0a952'
  },
  conservatoire: {
    id: 'conservatoire',
    name: 'Conservatoire',
    bgTop: '#12151a',
    bgBot: '#090b0f',
    paper: '#14171d',
    sootDark: '#090b0e',
    sootMid: '#181c23',
    sootHighlight: '#262d38',
    etchStroke: '#e6eff7',
    etchGlow: 'rgba(195, 224, 255, 0.35)',
    forkStroke: '#8eb8dc',
    brassLight: '#e3e8ee',
    brassMid: '#94a0ad',
    brassDark: '#47505c',
    woodLight: '#2e333b',
    woodDark: '#16191e',
    ink: '#e5ecf4',
    muted: '#8c99a8',
    accent: '#8dc1e8'
  },
  patent: {
    id: 'patent',
    name: 'Patent Plate',
    bgTop: '#0d2238',
    bgBot: '#071525',
    paper: '#0b1e33',
    sootDark: '#071728',
    sootMid: '#0f2842',
    sootHighlight: '#183a5e',
    etchStroke: '#f2f7fc',
    etchGlow: 'rgba(180, 222, 255, 0.38)',
    forkStroke: '#8ad0f5',
    brassLight: '#d8ecfc',
    brassMid: '#7cb1d9',
    brassDark: '#335d82',
    woodLight: '#1c4063',
    woodDark: '#0d233a',
    ink: '#eaf3fc',
    muted: '#8bb3d4',
    accent: '#84cef7'
  }
};

/**
 * Exponential acoustic horn cutoff frequency:
 * A(x) = A0 * exp(m * x), flare constant m = ln(A_mouth / A_throat) / L
 * Cutoff frequency f_c = m * c / (4 * pi)
 */
export function hornCutoffHz(throatRadiusM = 0.018, mouthRadiusM = 0.145, lengthM = 0.52) {
  const areaRatio = (mouthRadiusM * mouthRadiusM) / (throatRadiusM * throatRadiusM);
  const flareM = Math.log(areaRatio) / lengthM;
  return (flareM * SPEED_OF_SOUND) / (4 * Math.PI);
}

/**
 * Horn acoustic transmission gain (magnitude) at frequency f (Hz).
 * Above cutoff f_c, radiation resistance R_rad ~ sqrt(1 - (f_c/f)^2).
 * Below cutoff, evanescent attenuation rolls off smoothly.
 */
export function hornGain(freqHz, cutoffHz) {
  if (freqHz <= 0) return 0;
  const r = freqHz / cutoffHz;
  if (r >= 1) {
    // High-pass radiation efficiency + modest mouth directivity gain
    return 0.35 + 0.65 * Math.sqrt(1 - 1 / (r * r));
  }
  return 0.35 * Math.pow(r, 1.8);
}

/**
 * Damped parchment diaphragm frequency response |H(f)|:
 * Normalized second-order mechanical oscillator with natural frequency f0 and Q.
 */
export function diaphragmResponse(freqHz, resonanceHz = 420, Q = 2.4) {
  if (freqHz <= 0) return 0;
  const u = freqHz / resonanceHz;
  const denom = Math.sqrt((1 - u * u) ** 2 + (u / Q) ** 2);
  return 1 / Math.max(0.12, denom);
}

/**
 * Helical lead-screw cylinder kinematics:
 * @param {number} rpm - cylinder rotational speed (rev/min)
 * @param {number} radiusMm - drum radius (mm)
 * @param {number} leadPitchMm - axial advance per revolution (mm/rev)
 * @param {number} freqHz - signal frequency (Hz)
 */
export function cylinderKinematics(rpm, radiusMm = 52, leadPitchMm = 3.2, freqHz = 256) {
  const revPerSec = rpm / 60;
  const omegaRadS = 2 * Math.PI * revPerSec;
  const circumferenceMm = 2 * Math.PI * radiusMm;
  const surfaceSpeedMmS = circumferenceMm * revPerSec;
  const axialSpeedMmS = leadPitchMm * revPerSec;
  const sootWavelengthMm = freqHz > 0 ? surfaceSpeedMmS / freqHz : Infinity;
  return {
    revPerSec,
    omegaRadS,
    circumferenceMm,
    surfaceSpeedMmS,
    axialSpeedMmS,
    sootWavelengthMm
  };
}

/**
 * Evaluate the active melody note ratio and envelope at time t (seconds)
 */
export function sampleMelodyNote(source, t) {
  const melody = source.melody || [{ dur: 4.0, ratio: 1.0 }];
  let totalDur = 0;
  for (const n of melody) totalDur += n.dur;
  const localT = ((t % totalDur) + totalDur) % totalDur;

  let acc = 0;
  for (let i = 0; i < melody.length; i++) {
    const note = melody[i];
    if (localT < acc + note.dur || i === melody.length - 1) {
      const noteT = localT - acc;
      const frac = noteT / Math.max(0.01, note.dur);
      let env = 1.0;
      if (note.ratio === 0) {
        env = 0.0;
      } else if (note.strike) {
        env = Math.min(1, noteT / 0.012) * Math.exp(-noteT * 2.1);
      } else {
        const atk = Math.min(1, noteT / 0.045);
        const rel = frac > 0.86 ? Math.max(0.15, (1 - frac) / 0.14) : 1.0;
        env = atk * rel;
      }
      return { ratio: note.ratio, env, noteT };
    }
    acc += note.dur;
  }
  return { ratio: 1.0, env: 1.0, noteT: 0 };
}

/**
 * Compute instantaneous acoustic pressure & stylus displacement at time t (s)
 */
export function evaluateAcousticSignal(source, t, options = {}) {
  const {
    pitchScale = 1.0,
    hornCutoff = 115,
    diaphragmHz = 420,
    diaphragmQ = 2.4,
    stylusGain = 1.0,
    noiseFloor = 0.015
  } = options;

  const { ratio, env } = sampleMelodyNote(source, t);
  const f0 = source.baseFreq * ratio * pitchScale;

  if (f0 <= 0 || env <= 0.001) {
    // subtle soot grain / room air
    const grain = Math.sin(t * 713.3) * Math.cos(t * 1493.7) * noiseFloor;
    return { pressure: grain, stylus: grain * stylusGain, instFreq: 0, env: 0 };
  }

  const vib = source.vibratoHz
    ? 1 + source.vibratoDepth * Math.sin(2 * Math.PI * source.vibratoHz * t)
    : 1;
  const freq = f0 * vib;

  let pressure = 0;
  let stylus = 0;
  const harmonics = source.harmonics || [1.0];
  const inharm = source.inharmonicRatios || null;

  let norm = 0;
  for (let k = 0; k < harmonics.length; k++) {
    const amp = harmonics[k];
    const mult = inharm ? inharm[k] : k + 1;
    const fk = freq * mult;
    const wave = Math.sin(2 * Math.PI * fk * t + k * 0.42);
    pressure += amp * wave;

    const hGain = hornGain(fk, hornCutoff);
    const dGain = diaphragmResponse(fk, diaphragmHz, diaphragmQ);
    stylus += amp * wave * hGain * Math.min(2.2, dGain);
    norm += amp;
  }

  // Optional dual-fork beat component
  if (source.beatFreq) {
    const fBeat = source.beatFreq * pitchScale;
    const beatWave = Math.sin(2 * Math.PI * fBeat * t);
    pressure += beatWave;
    const hGain = hornGain(fBeat, hornCutoff);
    const dGain = diaphragmResponse(fBeat, diaphragmHz, diaphragmQ);
    stylus += beatWave * hGain * Math.min(2.2, dGain);
    norm += 1.0;
  }

  norm = Math.max(1.0, norm * 0.72);
  pressure = (pressure / norm) * env;
  stylus = (stylus / norm) * env * stylusGain;

  return { pressure, stylus, instFreq: freq, env };
}

/**
 * Evaluate the simultaneous 256 Hz tuning-fork reference trace
 */
export function evaluateForkTrace(t, forkHz = 256.0) {
  return Math.sin(2 * Math.PI * forkHz * t);
}

/**
 * Stateful Phonautograph Engine managing the rotating soot cylinder,
 * helical lead-screw carriage, etched groove buffer, and telemetry.
 */
export class PhonautographEngine {
  constructor(config = {}) {
    this.sourceId = config.sourceId || 'clair_de_lune';
    this.rpm = config.rpm ?? 54;               // drum rotation speed (30–90 RPM)
    this.radiusMm = config.radiusMm ?? 52;     // cylinder radius
    this.lengthMm = config.lengthMm ?? 190;    // usable drum length
    this.leadPitchMm = config.leadPitchMm ?? 4.2; // helical pitch mm/rev
    this.diaphragmTension = config.diaphragmTension ?? 0.52; // 0..1 -> 260..680 Hz
    this.pitchScale = config.pitchScale ?? 1.0;
    this.stylusGain = config.stylusGain ?? 1.0;
    this.forkEnabled = config.forkEnabled ?? true;
    this.forkHz = config.forkHz ?? 256.0;
    this.hornCutoff = hornCutoffHz(0.018, 0.145, 0.52);

    this.running = true;
    this.recording = true;
    this.time = 0;
    this.angle = 0;         // radians
    this.axialPosMm = 14;   // carriage position along lead screw (14..176 mm)
    this.currentStylus = 0;
    this.currentFork = 0;
    this.currentFreq = 196;
    this.peakAmplitude = 0;

    // Etched phonautogram ring buffer (high-density visual trace)
    this.maxSamples = 1400;
    this.samples = [];      // { t, theta, axialMm, y, forkY, freq }
    this.sampleAccum = 0;
    this.sampleDt = 1 / 240; // 240 Hz visual etching rate (aliasing-safe via sub-stepping)
  }

  getSource() {
    return ACOUSTIC_SOURCES.find((s) => s.id === this.sourceId) || ACOUSTIC_SOURCES[0];
  }

  getDiaphragmHz() {
    return 260 + this.diaphragmTension * 420;
  }

  getKinematics() {
    return cylinderKinematics(this.rpm, this.radiusMm, this.leadPitchMm, this.currentFreq || this.getSource().baseFreq);
  }

  resetCylinder() {
    this.samples = [];
    this.axialPosMm = 14;
    this.angle = 0;
    this.time = 0;
    this.peakAmplitude = 0;
  }

  step(dt) {
    if (!this.running) return;
    const clampedDt = Math.min(dt, 0.05);
    const kin = cylinderKinematics(this.rpm, this.radiusMm, this.leadPitchMm, 256);
    const source = this.getSource();
    const diaphragmHz = this.getDiaphragmHz();

    const subSteps = Math.max(2, Math.ceil(clampedDt / this.sampleDt));
    const subDt = clampedDt / subSteps;

    for (let i = 0; i < subSteps; i++) {
      this.time += subDt;
      this.angle = (this.angle + kin.omegaRadS * subDt) % (Math.PI * 2);

      // Advance carriage along helical lead-screw; wrap cleanly to fresh sheet at end
      if (this.recording) {
        this.axialPosMm += kin.axialSpeedMmS * subDt;
        if (this.axialPosMm > this.lengthMm - 14) {
          this.axialPosMm = 14;
          this.samples = [];
        }
      }

      // Visual time-compression factor so 110-440 Hz waves etch crisp, readable soot undulations
      // while physical telemetry reports exact acoustic Hz & mm wavelengths.
      const visualTime = this.time * 0.085;
      const res = evaluateAcousticSignal(source, this.time, {
        pitchScale: this.pitchScale,
        hornCutoff: this.hornCutoff,
        diaphragmHz,
        diaphragmQ: 2.3,
        stylusGain: this.stylusGain
      });
      // For the etched trace visual waveform, evaluate at scaled phase so individual cycles are distinct on soot
      const visRes = evaluateAcousticSignal(source, visualTime, {
        pitchScale: this.pitchScale,
        hornCutoff: this.hornCutoff,
        diaphragmHz,
        diaphragmQ: 2.3,
        stylusGain: this.stylusGain
      });
      const forkY = evaluateForkTrace(visualTime, this.forkHz);

      this.currentStylus = visRes.stylus;
      this.currentFork = forkY;
      this.currentFreq = res.instFreq;
      this.peakAmplitude = Math.max(this.peakAmplitude * 0.996, Math.abs(visRes.stylus));

      if (this.recording) {
        this.samples.push({
          t: this.time,
          theta: this.angle,
          axialMm: this.axialPosMm,
          y: visRes.stylus,
          forkY,
          freq: res.instFreq
        });
        if (this.samples.length > this.maxSamples) {
          this.samples.shift();
        }
      }
    }
  }
}
