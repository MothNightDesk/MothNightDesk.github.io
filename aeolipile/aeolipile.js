// Hero's Aeolipile & Steam Reaction Turbine (Alexandria, c. 60 AD)
// Saturated steam boiler thermodynamics + Newton's 3rd-Law reaction torque

export const PRESETS = {
  alexandria: {
    id: 'alexandria',
    name: 'Alexandrian Steady',
    heat: 0.68,
    nozzleMm: 3.6,
    angleDeg: 90,
    note: 'Balanced charcoal brazier — steady tangential steam reaction.'
  },
  full_brazier: {
    id: 'full_brazier',
    name: 'Roaring Brazier',
    heat: 0.96,
    nozzleMm: 4.4,
    angleDeg: 90,
    note: 'Maximum bellows draft — high gauge pressure & roaring steam plumes.'
  },
  radial_stall: {
    id: 'radial_stall',
    name: 'Radial Test (α = 0°)',
    heat: 0.75,
    nozzleMm: 3.6,
    angleDeg: 0,
    note: 'Nozzles aimed radially (sin 0° = 0) — steam jets vent with zero torque.'
  },
  simmer: {
    id: 'simmer',
    name: 'Simmering Cauldron',
    heat: 0.36,
    nozzleMm: 3.0,
    angleDeg: 90,
    note: 'Gentle boil just above 100 °C — slow, stately bronze revolution.'
  }
};

export const SPHERE_RADIUS_M = 0.085;
export const SPHERE_INERTIA = 0.0042; // kg*m^2
export const STEAM_DENSITY = 0.62;    // kg/m^3 near 1.2–1.8 atm
export const DISCHARGE_COEFF = 0.82;

export function steamGaugeKPa(tempC) {
  if (tempC <= 100.0) return 0;
  // Antoine-fitted gauge pressure above 101.325 kPa for 100..130 °C
  const dt = tempC - 100.0;
  return 3.62 * dt + 0.068 * dt * dt;
}

export function nozzleFlow(gaugeKPa, nozzleMm) {
  if (gaugeKPa <= 0.01) return { vExit: 0, massFlow: 0, thrustOne: 0 };
  const dP = gaugeKPa * 1000; // Pa
  const vExit = DISCHARGE_COEFF * Math.sqrt((2 * dP) / STEAM_DENSITY);
  const rM = (nozzleMm * 0.001) * 0.5;
  const area = Math.PI * rM * rM;
  const massFlowOne = STEAM_DENSITY * area * vExit;
  const thrustOne = massFlowOne * vExit;
  return { vExit, massFlow: massFlowOne * 2, thrustOne };
}

export class Aeolipile {
  constructor(presetId = 'alexandria') {
    this.theta = 0;        // sphere rotation angle (rad)
    this.omega = 0;        // angular velocity (rad/s)
    this.tempC = 109.5;    // boiler water temperature (°C)
    this.waterFrac = 0.82; // boiler fill fraction [0..1]
    this.heat = 0.68;      // brazier heat [0..1]
    this.nozzleMm = 3.6;   // nozzle bore [2.0..6.0 mm]
    this.angleDeg = 90;    // nozzle bend angle [0..90 deg]
    this.bellowsBoost = 0; // temporary draft boost from pumping bellows
    this.steamParticles = [];
    this.bubbles = [];
    this.loadPreset(presetId, true);
  }

  loadPreset(presetId, warmStart = false) {
    const p = PRESETS[presetId] || PRESETS.alexandria;
    this.presetId = p.id;
    this.preset = p;
    this.heat = p.heat;
    this.nozzleMm = p.nozzleMm;
    this.angleDeg = p.angleDeg;
    this.waterFrac = 0.82;
    this.bellowsBoost = 0;
    if (warmStart) {
      this.tempC = 100 + p.heat * 18.0;
      this.omega = p.angleDeg > 5 ? p.heat * 55 : 0;
    }
  }

  refillWater() {
    this.waterFrac = 0.92;
    this.tempC = Math.max(45, this.tempC - 16);
  }

  pumpBellows() {
    this.bellowsBoost = Math.min(0.45, this.bellowsBoost + 0.28);
  }

  step(dt) {
    this.bellowsBoost = Math.max(0, this.bellowsBoost - dt * 0.25);
    const effHeat = Math.min(1.15, this.heat + this.bellowsBoost);

    // Boiler thermal balance
    const ambient = 20.0;
    const heatingRate = effHeat * 24.0; // °C/s equivalent thermal input
    const coolingRate = (this.tempC - ambient) * 0.16;
    const boilLoss = this.tempC > 100 ? (this.tempC - 100) * 0.42 : 0;

    if (this.waterFrac > 0.005) {
      this.tempC = Math.max(ambient, Math.min(126, this.tempC + (heatingRate - coolingRate - boilLoss) * dt));
    } else {
      // Dry boiler: cannot generate steam
      this.tempC = Math.max(ambient, this.tempC - 6.0 * dt);
    }

    const gaugeKPa = this.waterFrac > 0.005 ? steamGaugeKPa(this.tempC) : 0;
    const flow = nozzleFlow(gaugeKPa, this.nozzleMm);

    // Slowly boil off water when venting steam (gentle rate so exhibit runs long)
    if (flow.massFlow > 0) {
      this.waterFrac = Math.max(0, this.waterFrac - flow.massFlow * dt * 0.18);
    }

    // Reaction torque (Newton's 3rd law with rotating nozzle exit velocity correction)
    const sinA = Math.sin((this.angleDeg * Math.PI) / 180);
    const vRel = Math.max(0, flow.vExit - this.omega * SPHERE_RADIUS_M * sinA);
    const torqueJet = flow.massFlow * vRel * SPHERE_RADIUS_M * sinA;

    // Bearing friction + quadratic aerodynamic drag on bronze sphere & bent pipes
    const torqueDrag = 0.00052 * this.omega + 0.0000065 * this.omega * this.omega;
    const alpha = (torqueJet - torqueDrag) / SPHERE_INERTIA;

    this.omega = Math.max(0, this.omega + alpha * dt);
    this.theta += this.omega * dt;

    return {
      tempC: this.tempC,
      gaugeKPa,
      vExit: flow.vExit,
      massFlow: flow.massFlow,
      torqueJet,
      rpm: (this.omega * 60) / (Math.PI * 2),
      powerW: torqueJet * this.omega,
      waterFrac: this.waterFrac
    };
  }

  getTelemetry() {
    const gaugeKPa = this.waterFrac > 0.005 ? steamGaugeKPa(this.tempC) : 0;
    const flow = nozzleFlow(gaugeKPa, this.nozzleMm);
    const sinA = Math.sin((this.angleDeg * Math.PI) / 180);
    const vRel = Math.max(0, flow.vExit - this.omega * SPHERE_RADIUS_M * sinA);
    const torqueJet = flow.massFlow * vRel * SPHERE_RADIUS_M * sinA;
    return {
      tempC: this.tempC,
      gaugeKPa,
      vExit: flow.vExit,
      massFlowGps: flow.massFlow * 1000,
      torqueMNm: torqueJet * 1000,
      rpm: (this.omega * 60) / (Math.PI * 2),
      powerW: torqueJet * this.omega,
      waterFrac: this.waterFrac
    };
  }
}
