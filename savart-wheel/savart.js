// Félix Savart's Acoustic Toothed Wheel (Paris, 1830)
// Four coaxial brass wheels (48, 60, 72, 96 teeth — exact 4:5:6:8 Just Major Triad)

export const WHEELS = [
  { id: 0, teeth: 48, label: '48T', ratioLabel: '4 (Root)', color: '#e0b768' },
  { id: 1, teeth: 60, label: '60T', ratioLabel: '5 (Maj 3rd)', color: '#d89b52' },
  { id: 2, teeth: 72, label: '72T', ratioLabel: '6 (Fifth)', color: '#66d9e8' },
  { id: 3, teeth: 96, label: '96T', ratioLabel: '8 (Octave)', color: '#c7a4ff' }
];

export const PRESETS = {
  just_c: {
    id: 'just_c',
    name: 'Just C4 (264 Hz)',
    targetRpm: 330,
    cardA: 0,
    cardB: -1,
    note: '330 RPM on 48T = 264.0 Hz (exact Scientific C4).'
  },
  pure_fifth: {
    id: 'pure_fifth',
    name: 'Pure Fifth (3:2)',
    targetRpm: 330,
    cardA: 0,
    cardB: 2,
    note: 'Dual cards on 48T (264 Hz) + 72T (396 Hz) — beatless 3:2 fifth.'
  },
  major_third: {
    id: 'major_third',
    name: 'Just Major 3rd (5:4)',
    targetRpm: 330,
    cardA: 0,
    cardB: 1,
    note: 'Dual cards on 48T (264 Hz) + 60T (330 Hz) — pure 5:4 ratio.'
  },
  concert_a: {
    id: 'concert_a',
    name: 'Concert A4 (440 Hz)',
    targetRpm: 550,
    cardA: 0,
    cardB: 3,
    note: '550 RPM on 48T (440 Hz) + 96T (880 Hz) — pure 2:1 octave.'
  },
  threshold: {
    id: 'threshold',
    name: 'Pitch Threshold (20 Hz)',
    targetRpm: 25,
    cardA: 0,
    cardB: -1,
    note: 'Savart’s 1830 fusion limit — discrete brass clicks merge into tone.'
  }
};

export function frequencyHz(teeth, rpm) {
  return Math.max(0, (teeth * Math.max(0, rpm)) / 60);
}

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function freqToNote(hz) {
  if (hz < 12) return { name: '—', octave: 0, cents: 0, midi: 0 };
  const midiFloat = 69 + 12 * Math.log2(hz / 440);
  const midi = Math.round(midiFloat);
  const cents = Math.round((midiFloat - midi) * 100);
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { name, octave, cents, midi, label: `${name}${octave}` };
}

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) { const t = x % y; x = y; y = t; }
  return x || 1;
}

export function intervalInfo(t1, t2) {
  if (!t1 || !t2) return { ratio: '—', name: 'Single Wheel' };
  const lo = Math.min(t1, t2);
  const hi = Math.max(t1, t2);
  const g = gcd(lo, hi);
  const n = hi / g;
  const d = lo / g;
  const key = `${n}:${d}`;
  const names = {
    '1:1': 'Unison',
    '5:4': 'Just Major Third',
    '6:5': 'Just Minor Third',
    '4:3': 'Just Perfect Fourth',
    '3:2': 'Just Perfect Fifth',
    '8:5': 'Just Minor Sixth',
    '2:1': 'Pure Octave'
  };
  return { ratio: key, name: names[key] || `Ratio ${key}` };
}

// Brass-card impulse-train + damped reed resonance waveform sample in [-1, 1]
export function sampleCardWave(phaseRad, brightness = 0.7) {
  // Normalized phase in [0, 1)
  const p = ((phaseRad / (Math.PI * 2)) % 1 + 1) % 1;
  // Sharp tooth-strike impulse followed by damped harmonic ring
  const env = Math.exp(-p * (5.5 - brightness * 2.5));
  const ring = Math.sin(p * Math.PI * 2) * 0.65 + Math.sin(p * Math.PI * 4) * 0.28 + Math.sin(p * Math.PI * 6) * 0.14;
  return Math.max(-1, Math.min(1, env * (0.35 + ring)));
}

export class SavartBench {
  constructor(presetId = 'pure_fifth') {
    this.arborAngle = 0; // radians
    this.flywheelAngle = 0;
    this.rpm = 330;
    this.targetRpm = 330;
    this.governorOn = true;
    this.cardA = 0; // 0..3 or -1 (lifted)
    this.cardB = 2; // 0..3 or -1 (lifted)
    this.cardDeflectA = 0;
    this.cardDeflectB = 0;
    this.totalStrikes = 0;
    this.loadPreset(presetId);
  }

  loadPreset(presetId) {
    const p = PRESETS[presetId] || PRESETS.pure_fifth;
    this.presetId = p.id;
    this.preset = p;
    this.targetRpm = p.targetRpm;
    this.rpm = p.targetRpm;
    this.cardA = p.cardA;
    this.cardB = p.cardB;
    this.governorOn = true;
  }

  setTargetRpm(val) {
    this.targetRpm = Math.max(0, Math.min(900, val));
  }

  crankImpulse(deltaRpm) {
    this.rpm = Math.max(0, Math.min(900, this.rpm + deltaRpm));
  }

  step(dt) {
    const cardDrag = (this.cardA >= 0 ? 1 : 0) + (this.cardB >= 0 ? 1 : 0);
    if (this.governorOn) {
      // Smooth belt-drive torque governor toward targetRpm
      const err = this.targetRpm - this.rpm;
      this.rpm += err * Math.min(1, dt * 4.2);
    } else {
      // Free coasting with bearing + card-reed friction
      const drag = 0.22 + cardDrag * 0.14;
      this.rpm = Math.max(0, this.rpm * Math.exp(-drag * dt));
    }

    const radPerSec = (this.rpm / 60) * Math.PI * 2;
    const dTheta = radPerSec * dt;
    this.arborAngle += dTheta;
    this.flywheelAngle += dTheta / 6.0; // 6:1 belt ratio

    // Compute tooth-strike deflection pulses for visual vibration
    if (this.cardA >= 0 && this.rpm > 0.5) {
      const tA = WHEELS[this.cardA].teeth;
      const toothPhase = ((this.arborAngle * tA) / (Math.PI * 2)) % 1;
      this.cardDeflectA = Math.exp(-toothPhase * 4.5);
      this.totalStrikes += (dTheta / (Math.PI * 2)) * tA;
    } else {
      this.cardDeflectA *= Math.exp(-dt * 12);
    }

    if (this.cardB >= 0 && this.rpm > 0.5) {
      const tB = WHEELS[this.cardB].teeth;
      const toothPhase = ((this.arborAngle * tB) / (Math.PI * 2)) % 1;
      this.cardDeflectB = Math.exp(-toothPhase * 4.5);
    } else {
      this.cardDeflectB *= Math.exp(-dt * 12);
    }
  }

  getTelemetry() {
    const fA = this.cardA >= 0 ? frequencyHz(WHEELS[this.cardA].teeth, this.rpm) : 0;
    const fB = this.cardB >= 0 ? frequencyHz(WHEELS[this.cardB].teeth, this.rpm) : 0;
    const noteA = freqToNote(fA);
    const noteB = freqToNote(fB);
    const interval = (this.cardA >= 0 && this.cardB >= 0)
      ? intervalInfo(WHEELS[this.cardA].teeth, WHEELS[this.cardB].teeth)
      : { ratio: '—', name: this.cardA >= 0 ? 'Solo Wheel' : 'Cards Lifted' };
    return {
      rpm: this.rpm,
      fA,
      fB,
      noteA,
      noteB,
      interval,
      totalStrikes: Math.floor(this.totalStrikes)
    };
  }
}
