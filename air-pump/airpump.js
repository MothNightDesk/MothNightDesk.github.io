/**
 * airpump.js — Exhibit No. 65: Boyle's Brass Air-Pump & Bell-Jar (Oxford 1659)
 * Pure ES-module pneumatic & vacuum-chamber physics engine:
 *  - Boyle-Mariotte discrete pump-stroke evacuation: P_{k+1} = P_k * V_jar / (V_jar + V_cyl)
 *  - Torricelli mercury manometer column (0..760 Torr / 0..101.3 kPa)
 *  - Four classic Royal Society bell-jar experiments:
 *      1. Guinea & Feather drop with pressure-proportional aerodynamic drag
 *      2. Ringing Brass Bell in Vacuo (acoustic transmission vs air density)
 *      3. Boyle's Law Isothermal Bladder expansion (P * V = const with elastic wall tension)
 *      4. Cold-Water Vacuum Boiling via Antoine vapor-pressure equation (19.8 Torr at 22°C)
 */

export const P_ATM_TORR = 760.0;
export const P_FLOOR_TORR = 0.8; // 17th-century oiled-leather piston seal limit
export const V_JAR_L = 8.0;
export const V_CYL_L = 1.45;
export const G_ACCEL = 9.81;

export const EXPERIMENTS = {
  drop: {
    id: 'drop',
    name: 'Guinea & Feather',
    subtitle: 'Free-fall drag vs vacuum',
    description: 'Drop a gold guinea coin and a white feather together: at 760 Torr air drag slows the feather; below 20 Torr both hit the brass plate in unison.',
  },
  bell: {
    id: 'bell',
    name: 'Bell in Vacuo',
    subtitle: 'Sound fades without air',
    description: 'A clockwork striker rings a brass bell inside the receiver. Evacuate the air and watch the hammer strike in eerie silence until you open the stopcock.',
  },
  bladder: {
    id: 'bladder',
    name: "Boyle's Bladder",
    subtitle: 'P·V = const expansion',
    description: 'A sealed bladder swells isothermally as surrounding bell-jar pressure falls, demonstrating Robert Boyle’s 1662 Spring of the Air law.',
  },
  boil: {
    id: 'boil',
    name: 'Cold-Water Boil',
    subtitle: 'Antoine vapor < 20 Torr',
    description: 'Room-temperature water (22 °C) erupts into a rolling boil as soon as bell-jar pressure falls below its 19.8 Torr saturation vapor pressure.',
  },
};

/**
 * Antoine equation for saturation vapor pressure of water in Torr for T in [0, 100] °C.
 * At 22 °C -> ~19.83 Torr; at 100 °C -> ~760 Torr.
 */
export function waterVaporPressureTorr(tempC = 22.0) {
  const A = 8.07131;
  const B = 1730.63;
  const C = 233.426;
  return Math.pow(10, A - B / (C + tempC));
}

/**
 * Relative acoustic transmission amplitude (0..1) inside the bell jar at pressure pTorr.
 */
export function acousticTransmission(pTorr) {
  const frac = Math.max(0, Math.min(1, (pTorr - P_FLOOR_TORR) / (P_ATM_TORR - P_FLOOR_TORR)));
  return Math.pow(frac, 0.72);
}

/**
 * Relative isothermal bladder radius multiplier (1.0 at 760 Torr -> ~2.05 in vacuum)
 * using Boyle's Law with mild elastic membrane tension P_el.
 */
export function bladderRadiusScale(pTorr) {
  const pEl = 105.0; // elastic membrane tension equivalent in Torr
  const volRatio = (P_ATM_TORR + pEl) / (Math.max(P_FLOOR_TORR, pTorr) + pEl);
  return Math.pow(volRatio, 1 / 3);
}

export class BoyleAirPump {
  constructor(opts = {}) {
    this.pressureTorr = opts.pressureTorr ?? P_ATM_TORR;
    this.experimentId = opts.experimentId ?? 'drop';
    this.strokeCount = 0;
    this.pumpPhase = 0; // crank angle for twin pistons
    this.autoPump = false;
    this.stopcockOpen = false;
    this.waterTempC = 22.0;

    // Experiment 1: Guinea & Feather vertical state (y in [0, 1] meters normalized to 0.42 m jar height)
    this.dropHeightM = 0.42;
    this.guineaY = 0;
    this.guineaV = 0;
    this.featherY = 0;
    this.featherV = 0;
    this.dropping = false;
    this.dropElapsed = 0;
    this.guineaLandTime = null;
    this.featherLandTime = null;

    // Experiment 2: Clockwork Bell striker phase
    this.bellTimer = 0;
    this.bellStrikeFlash = 0;
    this.bellRingRipples = [];

    // Experiment 4: Cold boiling bubbles
    this.bubbles = [];
    this.time = 0;
  }

  selectExperiment(id) {
    if (!EXPERIMENTS[id]) return;
    this.experimentId = id;
    if (id === 'drop') this.resetDrop();
  }

  /**
   * Perform one discrete Boyle-Mariotte brass pump stroke.
   */
  pumpStroke() {
    this.stopcockOpen = false;
    const ratio = V_JAR_L / (V_JAR_L + V_CYL_L);
    const nextP = P_FLOOR_TORR + (this.pressureTorr - P_FLOOR_TORR) * ratio;
    this.pressureTorr = Math.max(P_FLOOR_TORR, nextP);
    this.strokeCount += 1;
    this.pumpPhase += Math.PI;
    return this.pressureTorr;
  }

  openStopcock() {
    this.autoPump = false;
    this.stopcockOpen = true;
  }

  closeStopcock() {
    this.stopcockOpen = false;
  }

  resetDrop() {
    this.guineaY = 0;
    this.guineaV = 0;
    this.featherY = 0;
    this.featherV = 0;
    this.dropping = false;
    this.dropElapsed = 0;
    this.guineaLandTime = null;
    this.featherLandTime = null;
  }

  releaseDrop() {
    this.resetDrop();
    this.dropping = true;
  }

  get pressureKpa() {
    return (this.pressureTorr / P_ATM_TORR) * 101.325;
  }

  get vacuumPct() {
    return Math.max(0, Math.min(100, ((P_ATM_TORR - this.pressureTorr) / (P_ATM_TORR - P_FLOOR_TORR)) * 100));
  }

  get isBoiling() {
    return this.pressureTorr <= waterVaporPressureTorr(this.waterTempC);
  }

  get acousticGain() {
    return acousticTransmission(this.pressureTorr);
  }

  get bladderScale() {
    return bladderRadiusScale(this.pressureTorr);
  }

  step(dt) {
    const clampedDt = Math.max(0, Math.min(0.04, dt));
    this.time += clampedDt;
    const events = { stroke: false, bellStrike: false, guineaLand: false, featherLand: false };

    // 1. Stopcock air inrush back to 760 Torr
    if (this.stopcockOpen) {
      const rate = 2.8;
      this.pressureTorr += (P_ATM_TORR - this.pressureTorr) * Math.min(1, rate * clampedDt);
      if (P_ATM_TORR - this.pressureTorr < 0.3) {
        this.pressureTorr = P_ATM_TORR;
        this.stopcockOpen = false;
        this.strokeCount = 0;
      }
    }

    // 2. Continuous Auto-Pump cranking (~2.2 strokes/s)
    if (this.autoPump && !this.stopcockOpen) {
      const prevHalf = Math.floor(this.pumpPhase / Math.PI);
      this.pumpPhase += Math.PI * 2.2 * clampedDt;
      const curHalf = Math.floor(this.pumpPhase / Math.PI);
      if (curHalf > prevHalf) {
        const ratio = V_JAR_L / (V_JAR_L + V_CYL_L);
        this.pressureTorr = Math.max(P_FLOOR_TORR, P_FLOOR_TORR + (this.pressureTorr - P_FLOOR_TORR) * ratio);
        this.strokeCount += 1;
        events.stroke = true;
      }
    }

    // 3. Guinea & Feather Drop physics (air density rho proportional to pressureTorr)
    if (this.dropping) {
      this.dropElapsed += clampedDt;
      const rhoNorm = this.pressureTorr / P_ATM_TORR;

      // Gold guinea: tiny drag coefficient
      if (this.guineaY < this.dropHeightM) {
        const aG = G_ACCEL - 0.08 * rhoNorm * this.guineaV * this.guineaV;
        this.guineaV += Math.max(0, aG) * clampedDt;
        this.guineaY = Math.min(this.dropHeightM, this.guineaY + this.guineaV * clampedDt);
        if (this.guineaY >= this.dropHeightM && this.guineaLandTime === null) {
          this.guineaLandTime = this.dropElapsed;
          events.guineaLand = true;
        }
      }

      // White feather: large linear + quadratic air drag at 1 atm (terminal speed ~0.35 m/s)
      if (this.featherY < this.dropHeightM) {
        const drag = rhoNorm * (26.0 * this.featherV + 42.0 * this.featherV * this.featherV);
        const aF = G_ACCEL - drag;
        this.featherV = Math.max(0, this.featherV + aF * clampedDt);
        this.featherY = Math.min(this.dropHeightM, this.featherY + this.featherV * clampedDt);
        if (this.featherY >= this.dropHeightM && this.featherLandTime === null) {
          this.featherLandTime = this.dropElapsed;
          events.featherLand = true;
        }
      }

      if (this.guineaY >= this.dropHeightM && this.featherY >= this.dropHeightM) {
        this.dropping = false;
      }
    }

    // 4. Clockwork Bell striker (rings every 0.85 s)
    if (this.experimentId === 'bell') {
      this.bellTimer += clampedDt;
      if (this.bellTimer >= 0.85) {
        this.bellTimer -= 0.85;
        this.bellStrikeFlash = 1.0;
        events.bellStrike = true;
        this.bellRingRipples.push({ r: 10, a: this.acousticGain });
      }
      this.bellStrikeFlash = Math.max(0, this.bellStrikeFlash - 4.5 * clampedDt);
      for (let i = this.bellRingRipples.length - 1; i >= 0; i--) {
        this.bellRingRipples[i].r += 110 * clampedDt;
        this.bellRingRipples[i].a -= 1.2 * clampedDt;
        if (this.bellRingRipples[i].a <= 0.01 || this.bellRingRipples[i].r > 130) {
          this.bellRingRipples.splice(i, 1);
        }
      }
    }

    // 5. Cold-Water Vacuum Boiling bubbles + gentle evaporative cooling
    if (this.experimentId === 'boil') {
      if (this.isBoiling) {
        this.waterTempC = Math.max(12.0, this.waterTempC - 0.12 * clampedDt);
        if (this.bubbles.length < 32 && Math.random() < 18 * clampedDt) {
          this.bubbles.push({
            x: (Math.random() - 0.5) * 0.78,
            y: 1.0,
            r: 2.5 + Math.random() * 4.5,
            vy: 0.65 + Math.random() * 0.75,
          });
        }
      } else {
        this.waterTempC += (22.0 - this.waterTempC) * 0.25 * clampedDt;
      }
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        this.bubbles[i].y -= this.bubbles[i].vy * clampedDt;
        if (this.bubbles[i].y <= 0.05) this.bubbles.splice(i, 1);
      }
    }

    return events;
  }
}
