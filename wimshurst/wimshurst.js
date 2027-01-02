/**
 * wimshurst.js — Exhibit No. 61: Wimshurst Electrostatic Influence Machine (1883)
 * Pure ES-module electrostatic physics engine:
 *  - Two counter-rotating glass/ebonite disks with 24 brass sectors each
 *  - Crossed neutralizing rods (±45°) with self-exciting sector induction
 *  - Horizontal collecting combs (0° & 180°) feeding twin Leyden jars
 *  - Sphere-gap Paschen-like breakdown voltage V_b(d, humidity)
 *  - Midpoint-displacement branched spark plasma channel generator
 */

export const NUM_SECTORS = 24;
export const SECTOR_STEP = (Math.PI * 2) / NUM_SECTORS;

// In canvas coordinates (Y down, 0 = right, +angle = clockwise):
// Front disk rotates clockwise (+omega); front neutralizing rod at -135° (top-left) & +45° (bottom-right)
// Rear disk rotates counter-clockwise (-omega); rear neutralizing rod at -45° (top-right) & +135° (bottom-left)
// Each charged sector passes the opposite neutralizing brush BEFORE reaching its collector comb,
// so BOTH disks deliver the SAME polarity to 0° (Right) and the opposite polarity to 180° (Left).
export const FRONT_NEUT_ANGLES = [(-3 * Math.PI) / 4, Math.PI / 4];
export const REAR_NEUT_ANGLES = [-Math.PI / 4, (3 * Math.PI) / 4];
export const COLLECTOR_ANGLES = [0, Math.PI]; // 0 = Right, PI = Left

export const PRESETS = {
  leyden: {
    id: 'leyden',
    name: 'Leyden Thunderclap',
    subtitle: 'Twin jars · 24 mm gap · 32% RH',
    gapMm: 24,
    leydenConnected: true,
    humidityPct: 32,
    rpm: 72,
  },
  brush: {
    id: 'brush',
    name: 'Rapid Violet Brush',
    subtitle: 'Jars off · 10 mm gap · fast filaments',
    gapMm: 10,
    leydenConnected: false,
    humidityPct: 28,
    rpm: 92,
  },
  maxgap: {
    id: 'maxgap',
    name: 'Maximum 95 kV Arc',
    subtitle: 'Dry air · 40 mm gap · high energy',
    gapMm: 40,
    leydenConnected: true,
    humidityPct: 22,
    rpm: 105,
  },
  fog: {
    id: 'fog',
    name: 'Cape Kiri Fog',
    subtitle: '76% RH · corona leakage demo',
    gapMm: 18,
    leydenConnected: true,
    humidityPct: 76,
    rpm: 64,
  },
};

export function normalizeAngle(a) {
  let r = a % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r;
}

export function angularDistance(a, b) {
  let d = normalizeAngle(a - b);
  if (d > Math.PI) d -= Math.PI * 2;
  return Math.abs(d);
}

/**
 * Compute sphere-gap breakdown voltage in kilovolts (kV) for 25 mm brass spheres
 * at standard atmospheric pressure (101.3 kPa), incorporating non-uniform field
 * saturation at wider gaps and relative humidity reduction.
 *   d in [2, 45] mm
 *   humidityPct in [15, 90] %
 */
export function breakdownVoltageKv(gapMm, humidityPct = 35) {
  const d = Math.max(2, Math.min(45, gapMm));
  // Empirical IEC 60052-inspired curve for 25 mm spheres in dry air:
  // 2 mm -> ~7.5 kV, 10 mm -> ~31 kV, 24 mm -> ~64 kV, 40 mm -> ~92 kV
  const baseDryKv = 2.6 + 3.05 * d - 0.0205 * d * d;
  // High humidity lowers surface & air breakdown threshold slightly
  const rh = Math.max(15, Math.min(90, humidityPct));
  const humFactor = 1.0 - Math.max(0, rh - 45) * 0.0022;
  return Math.max(4.0, baseDryKv * humFactor);
}

/**
 * Effective capacitance of the collector system in picofarads (pF).
 */
export function effectiveCapacitancePf(leydenConnected) {
  // Twin Leyden jars in series across the two electrodes (~180 pF net) vs stray (~14 pF)
  return leydenConnected ? 180.0 : 14.0;
}

/**
 * Generate a deterministic-or-seeded jagged Lichtenberg spark path between (x1,y1) and (x2,y2).
 */
export function generateSparkPath(x1, y1, x2, y2, seed = 1, jitterScale = 0.22, branchesCount = 2) {
  let s = (seed >>> 0) || 1234567;
  const rand = () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };

  function subdivide(ax, ay, bx, by, depth, disp) {
    if (depth === 0) return [{ x: ax, y: ay }, { x: bx, y: by }];
    const mx = (ax + bx) * 0.5;
    const my = (ay + by) * 0.5;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const offset = (rand() - 0.5) * 2 * disp;
    const px = mx + nx * offset;
    const py = my + ny * offset;
    const left = subdivide(ax, ay, px, py, depth - 1, disp * 0.54);
    const right = subdivide(px, py, bx, by, depth - 1, disp * 0.54);
    return left.slice(0, -1).concat(right);
  }

  const dist = Math.hypot(x2 - x1, y2 - y1);
  const main = subdivide(x1, y1, x2, y2, 4, dist * jitterScale);
  const branches = [];
  for (let b = 0; b < branchesCount; b++) {
    const idx = Math.floor(main.length * (0.22 + 0.55 * rand()));
    const origin = main[Math.max(1, Math.min(main.length - 2, idx))];
    const baseAngle = Math.atan2(y2 - y1, x2 - x1);
    const branchAngle = baseAngle + (rand() < 0.5 ? -1 : 1) * (0.35 + rand() * 0.65);
    const branchLen = dist * (0.16 + rand() * 0.24);
    const ex = origin.x + Math.cos(branchAngle) * branchLen;
    const ey = origin.y + Math.sin(branchAngle) * branchLen;
    branches.push(subdivide(origin.x, origin.y, ex, ey, 3, branchLen * 0.28));
  }
  return { main, branches };
}

export class WimshurstMachine {
  constructor(opts = {}) {
    this.frontAngle = 0;
    this.rearAngle = 0;
    this.rpm = opts.rpm ?? PRESETS.leyden.rpm;
    this.manualBoostRpm = 0;
    this.gapMm = opts.gapMm ?? PRESETS.leyden.gapMm;
    this.leydenConnected = opts.leydenConnected ?? PRESETS.leyden.leydenConnected;
    this.humidityPct = opts.humidityPct ?? PRESETS.leyden.humidityPct;

    // Sector charges in arbitrary normalized units (-1.0 .. +1.0)
    this.frontQ = new Float64Array(NUM_SECTORS);
    this.rearQ = new Float64Array(NUM_SECTORS);

    // Prime conductor & Leyden jar stored charge in microcoulombs (uC)
    // Voltage V (kV) = Q (uC) / C (nF) = (Q_uC * 1000) / C_pF
    this.chargeUc = 0;
    this.polarity = 1; // +1 means right electrode positive, -1 inverted
    this.sparkCount = 0;
    this.lastSparkEnergyMj = 0;
    this.lastSparkKv = 0;
    this.activeSpark = null; // { ttl, maxTtl, kv, energyMj, seed, fatness }
    this.coronaIntensity = 0;
    this.time = 0;
    this.sparkHistory = []; // recent spark log

    this.seedInitialAsymmetry(1);
  }

  seedInitialAsymmetry(sign = 1) {
    this.polarity = sign >= 0 ? 1 : -1;
    // Authentic Wimshurst self-excitation: top half of front & bottom half of rear carry +sign
    // so both disks arrive at 0° (Right) with +sign and at 180° (Left) with -sign.
    for (let i = 0; i < NUM_SECTORS; i++) {
      const a = i * SECTOR_STEP;
      this.frontQ[i] = 0.25 * this.polarity * (-Math.sin(a));
      this.rearQ[i] = 0.25 * this.polarity * (Math.sin(a));
    }
  }

  applyPreset(id) {
    const p = PRESETS[id];
    if (!p) return;
    this.gapMm = p.gapMm;
    this.leydenConnected = p.leydenConnected;
    this.humidityPct = p.humidityPct;
    this.rpm = p.rpm;
  }

  setGapMm(mm) {
    this.gapMm = Math.max(2, Math.min(45, mm));
  }

  setHumidityPct(rh) {
    this.humidityPct = Math.max(15, Math.min(90, rh));
  }

  setRpm(rpm) {
    this.rpm = Math.max(0, Math.min(140, rpm));
  }

  setLeydenConnected(on) {
    const prevV = this.voltageKv;
    this.leydenConnected = Boolean(on);
    // Conserve approximate voltage (capped by stored charge transfer) when switching jars
    const newC = effectiveCapacitancePf(this.leydenConnected);
    this.chargeUc = (prevV * newC) / 1000.0;
  }

  invertPolarity() {
    this.polarity *= -1;
    this.chargeUc *= -1;
    for (let i = 0; i < NUM_SECTORS; i++) {
      this.frontQ[i] *= -1;
      this.rearQ[i] *= -1;
    }
  }

  groundDischarge() {
    this.chargeUc = 0;
    this.coronaIntensity = 0;
    this.activeSpark = null;
  }

  addManualCrank(deltaRpm) {
    this.manualBoostRpm = Math.min(140, this.manualBoostRpm + Math.abs(deltaRpm));
  }

  get effectiveRpm() {
    return Math.min(150, this.rpm + this.manualBoostRpm);
  }

  get capacitancePf() {
    return effectiveCapacitancePf(this.leydenConnected);
  }

  get voltageKv() {
    // V(kV) = Q(uC) * 1000 / C(pF)
    return (this.chargeUc * 1000.0) / this.capacitancePf;
  }

  get absVoltageKv() {
    return Math.abs(this.voltageKv);
  }

  get breakdownKv() {
    return breakdownVoltageKv(this.gapMm, this.humidityPct);
  }

  get storedEnergyMj() {
    // E = 0.5 * C * V^2; with C in pF (1e-12 F) and V in kV (1e3 V):
    // E(J) = 0.5 * C_pF * 1e-12 * V_kV^2 * 1e6 = 0.5 * C_pF * V_kV^2 * 1e-6
    // E(mJ) = 0.5 * C_pF * V_kV^2 * 1e-3
    const v = this.absVoltageKv;
    return 0.5 * this.capacitancePf * v * v * 1e-3;
  }

  /**
   * Step the electrostatic simulation by dt seconds.
   * Returns a spark event object if a dielectric breakdown occurred on this step, else null.
   */
  step(dt) {
    const clampedDt = Math.max(0, Math.min(0.05, dt));
    this.time += clampedDt;

    // Decay manual crank boost smoothly
    if (this.manualBoostRpm > 0) {
      this.manualBoostRpm = Math.max(0, this.manualBoostRpm - 55 * clampedDt);
    }

    // Decay active spark glow
    if (this.activeSpark) {
      this.activeSpark.ttl -= clampedDt;
      if (this.activeSpark.ttl <= 0) {
        this.activeSpark = null;
      }
    }

    const omega = (this.effectiveRpm * Math.PI * 2) / 60.0; // rad/s
    this.frontAngle = normalizeAngle(this.frontAngle + omega * clampedDt);
    this.rearAngle = normalizeAngle(this.rearAngle - omega * clampedDt);

    const brushWindow = SECTOR_STEP * 0.45;
    const rhNorm = (this.humidityPct - 15) / 75; // 0 (dry) .. 1 (very damp)
    const sectorLeak = (0.04 + 0.42 * rhNorm * rhNorm) * clampedDt;

    // 1. Neutralizing rod induction (self-exciting Wimshurst bootstrapping)
    let harvestedCharge = 0;

    for (let i = 0; i < NUM_SECTORS; i++) {
      const fAng = normalizeAngle(this.frontAngle + i * SECTOR_STEP);
      const rAng = normalizeAngle(this.rearAngle + i * SECTOR_STEP);

      // Gentle ambient leakage on glass disks
      this.frontQ[i] *= Math.max(0, 1 - sectorLeak);
      this.rearQ[i] *= Math.max(0, 1 - sectorLeak);

      // Find nearest opposite-disk sector facing this front sector
      const oppRearIdx = Math.round(normalizeAngle(fAng - this.rearAngle) / SECTOR_STEP) % NUM_SECTORS;
      const oppFrontIdx = Math.round(normalizeAngle(rAng - this.frontAngle) / SECTOR_STEP) % NUM_SECTORS;

      // Front neutralizing rod at -135° & +45° (brass-to-brass instant induction)
      if (
        angularDistance(fAng, FRONT_NEUT_ANGLES[0]) < brushWindow ||
        angularDistance(fAng, FRONT_NEUT_ANGLES[1]) < brushWindow
      ) {
        const opp = this.rearQ[oppRearIdx];
        const target = Math.max(-1, Math.min(1, -opp * 1.45));
        this.frontQ[i] += (target - this.frontQ[i]) * Math.min(1, 45 * clampedDt);
      }

      // Rear neutralizing rod at -45° & +135° (brass-to-brass instant induction)
      if (
        angularDistance(rAng, REAR_NEUT_ANGLES[0]) < brushWindow ||
        angularDistance(rAng, REAR_NEUT_ANGLES[1]) < brushWindow
      ) {
        const opp = this.frontQ[oppFrontIdx];
        const target = Math.max(-1, Math.min(1, -opp * 1.45));
        this.rearQ[i] += (target - this.rearQ[i]) * Math.min(1, 45 * clampedDt);
      }

      // Collecting combs at 0° (Right) and 180° (Left)
      if (angularDistance(fAng, COLLECTOR_ANGLES[0]) < brushWindow) {
        const take = this.frontQ[i] * Math.min(1, 24 * clampedDt);
        harvestedCharge += take;
        this.frontQ[i] -= take * 0.78;
      } else if (angularDistance(fAng, COLLECTOR_ANGLES[1]) < brushWindow) {
        const take = this.frontQ[i] * Math.min(1, 24 * clampedDt);
        harvestedCharge -= take;
        this.frontQ[i] -= take * 0.78;
      }

      if (angularDistance(rAng, COLLECTOR_ANGLES[0]) < brushWindow) {
        const take = this.rearQ[i] * Math.min(1, 24 * clampedDt);
        harvestedCharge += take;
        this.rearQ[i] -= take * 0.78;
      } else if (angularDistance(rAng, COLLECTOR_ANGLES[1]) < brushWindow) {
        const take = this.rearQ[i] * Math.min(1, 24 * clampedDt);
        harvestedCharge -= take;
        this.rearQ[i] -= take * 0.78;
      }
    }

    // Keep tiny ambient seed alive so machine can always self-excite when cranked
    let maxQ = 0;
    for (let i = 0; i < NUM_SECTORS; i++) {
      const a = Math.max(Math.abs(this.frontQ[i]), Math.abs(this.rearQ[i]));
      if (a > maxQ) maxQ = a;
    }
    if (maxQ < 0.08) {
      this.seedInitialAsymmetry(this.polarity);
    }

    // 2. Accumulate harvested charge onto prime conductors / Leyden jars
    // Tuned so 24 mm Leyden jar (~64 kV, ~11.5 uC) charges in ~2.5-3.2 s at 72 RPM
    const speedFactor = this.effectiveRpm / 72.0;
    const humEfficiency = Math.max(0.18, 1.0 - 0.72 * rhNorm * rhNorm);
    const dQ = harvestedCharge * 0.14 * speedFactor * humEfficiency;
    this.chargeUc += dQ;

    // 3. Surface & Corona leakage
    const vAbs = this.absVoltageKv;
    const vBreak = this.breakdownKv;
    const ratio = vAbs / vBreak;
    this.coronaIntensity = Math.max(0, Math.min(1, (ratio - 0.68) / 0.32));

    // Humidity leakage + high-voltage corona bleed
    const leakRate = (0.04 + 0.58 * rhNorm * rhNorm) + this.coronaIntensity * 0.22;
    this.chargeUc *= Math.max(0, 1 - leakRate * clampedDt);

    // 4. Check Dielectric Breakdown across spark gap
    let sparkEvent = null;
    if (this.absVoltageKv >= vBreak) {
      const kv = this.absVoltageKv;
      const energyMj = this.storedEnergyMj;
      this.sparkCount += 1;
      this.lastSparkKv = kv;
      this.lastSparkEnergyMj = energyMj;

      // Discharge ~92% of stored charge through plasma arc
      this.chargeUc *= 0.08;

      const seed = ((this.sparkCount * 2654435761) ^ Math.floor(this.time * 10000)) >>> 0;
      const maxTtl = this.leydenConnected ? 0.24 : 0.12;
      sparkEvent = {
        ttl: maxTtl,
        maxTtl,
        kv,
        energyMj,
        gapMm: this.gapMm,
        leyden: this.leydenConnected,
        seed,
        fatness: this.leydenConnected ? 1.0 : 0.45,
      };
      this.activeSpark = sparkEvent;
      this.sparkHistory.unshift({
        n: this.sparkCount,
        kv: Number(kv.toFixed(1)),
        energyMj: Number(energyMj.toFixed(1)),
        gapMm: this.gapMm,
        leyden: this.leydenConnected,
      });
      if (this.sparkHistory.length > 6) this.sparkHistory.pop();
    }

    return sparkEvent;
  }
}
