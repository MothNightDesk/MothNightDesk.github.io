/**
 * governor.js — Exhibit No. 62: Watt Centrifugal Flyball Governor & Steam Indicator (1788)
 * Pure ES-module thermodynamics & closed-loop control physics:
 *  - Second-order centrifugal flyball arm ODE (cos(theta_eq) = g / (omega^2 * L))
 *  - Proportional throttle-valve linkage with toggleable Governor Feedback (ON / Disconnected)
 *  - Heavy spoked flywheel angular momentum balance against variable Mill Load torque
 *  - Exact Watt-Southern P-V Indicator Diagram cycle (admission, polytropic expansion, exhaust, cushioning)
 *  - Numerical Green/trapezoidal integration of Mean Effective Pressure (MEP) & Indicated Horsepower (IHP)
 */

export const G_ACCEL = 9.81;
export const ARM_LENGTH = 0.28; // meters
export const THETA_MIN = (14 * Math.PI) / 180;
export const THETA_MAX = (64 * Math.PI) / 180;

export const PRESETS = {
  steady: {
    id: 'steady',
    name: 'Soho Mill Steady',
    subtitle: '90 psi · 45% load · balanced',
    boilerPsi: 90,
    loadPct: 45,
    cutoff: 0.36,
    gain: 1.0,
    governorOn: true,
  },
  surge: {
    id: 'surge',
    name: 'Timber Saw Surge',
    subtitle: '115 psi · 82% heavy load',
    boilerPsi: 115,
    loadPct: 82,
    cutoff: 0.44,
    gain: 1.15,
    governorOn: true,
  },
  hunting: {
    id: 'hunting',
    name: 'Proportional Hunting',
    subtitle: 'High gain · classic oscillation',
    boilerPsi: 105,
    loadPct: 38,
    cutoff: 0.35,
    gain: 2.25,
    governorOn: true,
  },
  runaway: {
    id: 'runaway',
    name: 'Unregulated Steam',
    subtitle: 'Governor disconnected · open valve',
    boilerPsi: 95,
    loadPct: 22,
    cutoff: 0.42,
    gain: 1.0,
    governorOn: false,
  },
};

/**
 * Compute theoretical centrifugal equilibrium angle (radians) for a given governor angular speed omega (rad/s).
 */
export function equilibriumAngle(omega, armLength = ARM_LENGTH) {
  if (omega <= 0.1) return THETA_MIN;
  const c = G_ACCEL / (omega * omega * armLength);
  if (c >= Math.cos(THETA_MIN)) return THETA_MIN;
  if (c <= Math.cos(THETA_MAX)) return THETA_MAX;
  return Math.acos(c);
}

/**
 * Compute instantaneous cylinder steam pressure (psi gauge) as a function of
 * crank angle phi in [0, 2*PI), admission pressure P_adm (psi), cutoff fraction (0.2..0.75),
 * and condenser back-pressure P_exh (psi).
 * Returns { vNorm (0..1), pPsi, phase }
 */
export function indicatorPoint(phi, pAdmPsi, cutoff = 0.36, pExhPsi = 4.0) {
  let a = phi % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  // Piston normalized stroke volume vNorm in [0, 1] (0 = TDC, 1 = BDC)
  const vNorm = 0.5 * (1 - Math.cos(a));
  const vClear = 0.08; // 8% cylinder clearance volume
  const nPoly = 1.24;  // steam polytropic exponent

  const pAdm = Math.max(pExhPsi + 1.5, pAdmPsi);
  let pPsi = pExhPsi;
  let phase = 'exhaust';

  if (a <= Math.PI) {
    // Power stroke: 0 -> PI (vNorm: 0 -> 1)
    if (vNorm <= cutoff) {
      // Smooth slight wire-drawing pressure droop near cutoff
      const droop = 1 - 0.04 * (vNorm / Math.max(0.05, cutoff));
      pPsi = pAdm * droop;
      phase = 'admission';
    } else {
      // Polytropic expansion from cutoff to BDC
      const ratio = (vClear + cutoff) / (vClear + vNorm);
      pPsi = Math.max(pExhPsi, pAdm * 0.96 * Math.pow(ratio, nPoly));
      // Exhaust lead release near BDC (vNorm > 0.93)
      if (vNorm > 0.93) {
        const t = (vNorm - 0.93) / 0.07;
        pPsi = pPsi * (1 - t * 0.55) + pExhPsi * (t * 0.55);
      }
      phase = 'expansion';
    }
  } else {
    // Return / Exhaust stroke: PI -> 2*PI (vNorm: 1 -> 0)
    if (vNorm > 0.14) {
      pPsi = pExhPsi + 1.2 * Math.sin(a - Math.PI);
      phase = 'exhaust';
    } else {
      // Exhaust valve closes early -> steam cushioning compression near TDC
      const ratio = (vClear + 0.14) / (vClear + vNorm);
      pPsi = Math.min(pAdm * 0.85, pExhPsi * Math.pow(ratio, 1.28));
      phase = 'compression';
    }
  }

  return { vNorm, pPsi, phase };
}

/**
 * Sample full P-V indicator loop and integrate Mean Effective Pressure (MEP in psi).
 */
export function computeIndicatorCycle(pAdmPsi, cutoff = 0.36, pExhPsi = 4.0, steps = 120) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const phi = (i / steps) * Math.PI * 2;
    pts.push(indicatorPoint(phi, pAdmPsi, cutoff, pExhPsi));
  }
  // Signed area integral: MEP = integral(P dV) over full cycle (0..1 forward, 1..0 return)
  let area = 0;
  for (let i = 0; i < steps; i++) {
    const pAvg = 0.5 * (pts[i].pPsi + pts[i + 1].pPsi);
    const dV = pts[i + 1].vNorm - pts[i].vNorm;
    area += pAvg * dV;
  }
  return { pts, mepPsi: Math.max(0, area) };
}

export class WattGovernorEngine {
  constructor(opts = {}) {
    this.boilerPsi = opts.boilerPsi ?? PRESETS.steady.boilerPsi;
    this.loadPct = opts.loadPct ?? PRESETS.steady.loadPct;
    this.cutoff = opts.cutoff ?? PRESETS.steady.cutoff;
    this.gain = opts.gain ?? PRESETS.steady.gain;
    this.governorOn = opts.governorOn ?? PRESETS.steady.governorOn;

    // Engine flywheel state
    this.rpm = opts.rpm ?? 72; // target nominal ~72 RPM
    this.crankAngle = 0;
    this.govSpinAngle = 0;

    // Flyball arm angle & angular velocity
    this.theta = (36 * Math.PI) / 180;
    this.thetaDot = 0;

    // Throttle opening (0.06 .. 1.0)
    this.throttle = 0.55;
    this.manualThrottle = 0.78; // used when governor is disconnected

    // History for speed strip chart & steam puffs
    this.time = 0;
    this.rpmHistory = [];
    this.lastPuffHalf = -1;
    this.exhaustPuff = 0;
  }

  applyPreset(id) {
    const p = PRESETS[id];
    if (!p) return;
    this.boilerPsi = p.boilerPsi;
    this.loadPct = p.loadPct;
    this.cutoff = p.cutoff;
    this.gain = p.gain;
    this.governorOn = p.governorOn;
  }

  applyLoadImpulse(deltaPct = 35) {
    this.loadPct = Math.max(5, Math.min(95, this.loadPct + deltaPct));
  }

  get governorOmega() {
    // Bevel gears spin governor spindle at 1.18x engine flywheel angular speed
    return ((this.rpm * Math.PI * 2) / 60) * 1.18;
  }

  get sleeveLift() {
    // Normalized sleeve elevation 0 (resting) .. 1 (max flyball spread)
    const cMin = Math.cos(THETA_MIN);
    const cMax = Math.cos(THETA_MAX);
    const lift = (cMin - Math.cos(this.theta)) / (cMin - cMax);
    return Math.max(0, Math.min(1, lift));
  }

  get admissionPsi() {
    return 6.0 + (this.boilerPsi - 6.0) * this.throttle;
  }

  get mepPsi() {
    return computeIndicatorCycle(this.admissionPsi, this.cutoff, 4.0, 72).mepPsi;
  }

  get indicatedHp() {
    // Classic Watt double-acting cylinder: 2 * P * L * A * N / 33000
    // Scaled for a 24-inch bore, 36-inch stroke Soho rotative beam engine (~20–95 IHP)
    return (this.mepPsi * this.rpm) / 88.0;
  }

  step(dt) {
    const clampedDt = Math.max(0, Math.min(0.04, dt));
    this.time += clampedDt;

    // 1. Flyball arm centrifugal ODE
    const omegaGov = this.governorOmega;
    const damping = this.gain > 1.55 ? 1.15 : 5.4; // crisp dashpot damping normally; classic hunting at high gain
    const accel =
      omegaGov * omegaGov * Math.sin(this.theta) * Math.cos(this.theta) -
      (G_ACCEL / ARM_LENGTH) * Math.sin(this.theta) -
      damping * this.thetaDot;

    this.thetaDot += accel * clampedDt;
    this.theta += this.thetaDot * clampedDt;

    if (this.theta < THETA_MIN) {
      this.theta = THETA_MIN;
      if (this.thetaDot < 0) this.thetaDot *= -0.15;
    } else if (this.theta > THETA_MAX) {
      this.theta = THETA_MAX;
      if (this.thetaDot > 0) this.thetaDot *= -0.15;
    }

    // 2. Proportional throttle valve linkage
    if (this.governorOn) {
      // Nominal operating lift ~0.48 -> throttle ~0.55; rising sleeve closes butterfly valve
      const targetThrottle = 0.56 - (this.sleeveLift - 0.46) * 1.15 * this.gain;
      const clamped = Math.max(0.06, Math.min(1.0, targetThrottle));
      // Slight steam-chest lag (creates authentic hunting if gain is very high)
      const lagRate = this.gain > 1.55 ? 2.1 : 10.5;
      this.throttle += (clamped - this.throttle) * Math.min(1, lagRate * clampedDt);
    } else {
      this.throttle += (this.manualThrottle - this.throttle) * Math.min(1, 5.0 * clampedDt);
    }

    // 3. Flywheel rotational inertia balance (Indicated Torque - Mill Load - Viscous Friction)
    const mep = this.mepPsi;
    const driveTorque = mep * 1.48;
    const loadTorque = 10.0 + this.loadPct * 0.44 + this.rpm * 0.16;
    const inertia = 1.95;
    const dRpm = ((driveTorque - loadTorque) / inertia) * clampedDt * 2.2;
    this.rpm = Math.max(12, Math.min(165, this.rpm + dRpm));

    // 4. Advance crank & governor rotation
    const omegaEng = (this.rpm * Math.PI * 2) / 60;
    this.crankAngle = (this.crankAngle + omegaEng * clampedDt) % (Math.PI * 2);
    this.govSpinAngle = (this.govSpinAngle + omegaGov * clampedDt) % (Math.PI * 2);

    // Track double-acting exhaust chuff events (twice per revolution: at PI and 2*PI)
    const halfIdx = this.crankAngle < Math.PI ? 0 : 1;
    let chuff = false;
    if (halfIdx !== this.lastPuffHalf) {
      this.lastPuffHalf = halfIdx;
      this.exhaustPuff = 1.0;
      chuff = true;
    } else {
      this.exhaustPuff = Math.max(0, this.exhaustPuff - 3.6 * clampedDt);
    }

    // Record RPM history every ~0.08s
    if (this.rpmHistory.length === 0 || this.time - this.rpmHistory[this.rpmHistory.length - 1].t >= 0.08) {
      this.rpmHistory.push({ t: this.time, rpm: this.rpm, throttle: this.throttle });
      if (this.rpmHistory.length > 90) this.rpmHistory.shift();
    }

    return chuff;
  }
}
