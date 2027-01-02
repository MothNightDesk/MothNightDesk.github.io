// Babbage's Difference Engine No. 2 (1847) — Finite-Difference Mechanical Core
// 4th-order decimal figure-wheel computer: F(x), Δ¹, Δ², Δ³, Δ⁴

export const NUM_COLS = 5;
export const NUM_DIGITS = 6;
export const MAX_VAL = 999999;

export function evalPoly(coeffs, x) {
  let acc = 0;
  let xp = 1;
  for (let i = 0; i < coeffs.length; i++) {
    acc += coeffs[i] * xp;
    xp *= x;
  }
  return Math.round(acc);
}

export function forwardDifferencesFromPoly(coeffs) {
  const vals = [];
  for (let x = 0; x < NUM_COLS; x++) vals.push(evalPoly(coeffs, x));
  const regs = [vals[0]];
  let cur = vals;
  for (let order = 1; order < NUM_COLS; order++) {
    const next = [];
    for (let i = 0; i < cur.length - 1; i++) next.push(cur[i + 1] - cur[i]);
    regs.push(next[0]);
    cur = next;
  }
  return regs;
}

export const PRESETS = {
  cubes: {
    id: 'cubes',
    name: 'Table of Cubes',
    formula: 'F(x) = x³',
    coeffs: [0, 0, 0, 1, 0],
    regs: [0, 1, 6, 6, 0],
    note: 'Classic Admiralty demonstration — constant 3rd difference Δ³ = 6.'
  },
  squares: {
    id: 'squares',
    name: 'Table of Squares',
    formula: 'F(x) = x²',
    coeffs: [0, 0, 1, 0, 0],
    regs: [0, 1, 2, 0, 0],
    note: 'Galileo’s odd-number progression — constant 2nd difference Δ² = 2.'
  },
  quartic: {
    id: 'quartic',
    name: 'Babbage Quartic',
    formula: 'F(x) = x⁴ − 2x³ + 3x² + 5x + 1',
    coeffs: [1, 5, 3, -2, 1],
    regs: [1, 7, 8, 24, 24],
    note: 'Full 4th-order calculation exercising every brass figure column (Δ⁴ = 24).'
  },
  tetrahedral: {
    id: 'tetrahedral',
    name: 'Tetrahedral Numbers',
    formula: 'F(x) = x(x+1)(x+2)/6',
    coeffs: [0, 1 / 3, 1 / 2, 1 / 6, 0],
    regs: [0, 1, 2, 1, 0],
    note: 'Cannonball-stacking pyramid counts with Δ³ = 1.'
  },
  nav_sine: {
    id: 'nav_sine',
    name: 'Admiralty Sine Arc',
    formula: 'F(x) = 2618x − 30x³',
    coeffs: [0, 2618, 0, -30, 0],
    regs: [0, 2588, -180, -180, 0],
    note: 'Scaled 10,000·sin(15°·x) approximation using negative differences & borrows.'
  }
};

export function splitDigits(value, numDigits = NUM_DIGITS) {
  const neg = value < 0;
  let mag = Math.min(MAX_VAL, Math.abs(Math.round(value)));
  const digits = new Array(numDigits).fill(0);
  for (let d = 0; d < numDigits; d++) {
    digits[d] = mag % 10;
    mag = Math.floor(mag / 10);
  }
  return { neg, digits }; // digits[0] is units (bottom wheel), digits[5] is 10^5 (top wheel)
}

export function countCarries(a, b, numDigits = NUM_DIGITS) {
  // Exact decimal carry/borrow count across digit wheels
  const sum = a + b;
  if ((a >= 0 && b >= 0) || (a <= 0 && b <= 0)) {
    let ma = Math.abs(Math.round(a));
    let mb = Math.abs(Math.round(b));
    let carry = 0;
    let count = 0;
    const carryWheels = new Array(numDigits).fill(false);
    for (let d = 0; d < numDigits; d++) {
      const s = (ma % 10) + (mb % 10) + carry;
      if (s >= 10) {
        carry = 1;
        count++;
        if (d + 1 < numDigits) carryWheels[d + 1] = true;
      } else {
        carry = 0;
      }
      ma = Math.floor(ma / 10);
      mb = Math.floor(mb / 10);
    }
    return { count, carryWheels, isBorrow: false, result: sum };
  } else {
    // Opposite signs: subtraction (borrow propagation)
    const big = Math.max(Math.abs(Math.round(a)), Math.abs(Math.round(b)));
    const small = Math.min(Math.abs(Math.round(a)), Math.abs(Math.round(b)));
    let mb = big;
    let ms = small;
    let borrow = 0;
    let count = 0;
    const carryWheels = new Array(numDigits).fill(false);
    for (let d = 0; d < numDigits; d++) {
      const diff = (mb % 10) - (ms % 10) - borrow;
      if (diff < 0) {
        borrow = 1;
        count++;
        if (d + 1 < numDigits) carryWheels[d + 1] = true;
      } else {
        borrow = 0;
      }
      mb = Math.floor(mb / 10);
      ms = Math.floor(ms / 10);
    }
    return { count, carryWheels, isBorrow: true, result: sum };
  }
}

export class DifferenceEngine {
  constructor(presetId = 'cubes') {
    this.presetId = presetId;
    this.loadPreset(presetId);
  }

  loadPreset(presetId) {
    const p = PRESETS[presetId] || PRESETS.cubes;
    this.presetId = p.id;
    this.preset = p;
    this.x = 0;
    this.regs = [...p.regs];
    this.prevRegs = [...p.regs];
    this.crankAngle = 0; // radians; every 2*PI = 1 full cycle (x -> x+1)
    this.cyclePhase = 0; // [0, 1) within current crank revolution
    this.activeStage = -1; // 0: F+=Δ1, 1: Δ1+=Δ2, 2: Δ2+=Δ3, 3: Δ3+=Δ4
    this.stageApplied = [false, false, false, false];
    this.totalCarries = 0;
    this.lastCarryInfo = { col: -1, count: 0, carryWheels: new Array(NUM_DIGITS).fill(false), isBorrow: false };
    this.carryFlash = 0;
    this.ledger = [{ x: 0, fx: this.regs[0], regs: [...this.regs], carries: 0 }];
    this.cycleCarries = 0;
    this.printHammerFlash = 0;
    this.events = [];
  }

  setRegister(colIdx, value) {
    if (colIdx < 0 || colIdx >= NUM_COLS) return;
    const clamped = Math.max(-MAX_VAL, Math.min(MAX_VAL, Math.round(value)));
    this.regs[colIdx] = clamped;
    this.prevRegs[colIdx] = clamped;
    if (this.x === 0 && this.ledger.length === 1) {
      this.ledger[0] = { x: 0, fx: this.regs[0], regs: [...this.regs], carries: 0 };
    }
  }

  _applyStage(stageIdx) {
    // Stage 0: regs[0] += regs[1], Stage 1: regs[1] += regs[2], etc.
    const a = this.regs[stageIdx];
    const b = this.regs[stageIdx + 1];
    const info = countCarries(a, b);
    this.prevRegs[stageIdx] = a;
    this.regs[stageIdx] = Math.max(-MAX_VAL, Math.min(MAX_VAL, a + b));
    this.totalCarries += info.count;
    this.cycleCarries += info.count;
    this.lastCarryInfo = {
      col: stageIdx,
      count: info.count,
      carryWheels: info.carryWheels,
      isBorrow: info.isBorrow
    };
    if (info.count > 0) this.carryFlash = 1.0;
    this.stageApplied[stageIdx] = true;
    this.events.push({ type: 'stage', stage: stageIdx, carries: info.count, added: b });
  }

  // Advance crank by deltaAngle radians (>= 0)
  crank(deltaAngle) {
    this.events = [];
    if (deltaAngle <= 0) return this.events;
    const TWO_PI = Math.PI * 2;
    let remaining = deltaAngle;

    while (remaining > 1e-9) {
      const prevPhase = this.cyclePhase;
      const maxStepPhase = 1.0 - prevPhase;
      const stepPhase = Math.min(remaining / TWO_PI, maxStepPhase);
      this.crankAngle += stepPhase * TWO_PI;
      this.cyclePhase += stepPhase;
      remaining -= stepPhase * TWO_PI;

      // Stage boundaries at 0.22, 0.44, 0.66, 0.88 of revolution
      const thresholds = [0.22, 0.44, 0.66, 0.88];
      for (let s = 0; s < 4; s++) {
        if (!this.stageApplied[s] && this.cyclePhase >= thresholds[s]) {
          this._applyStage(s);
        }
      }

      if (this.cyclePhase >= 1.0 - 1e-9) {
        // Ensure all 4 stages applied
        for (let s = 0; s < 4; s++) {
          if (!this.stageApplied[s]) this._applyStage(s);
        }
        this.x += 1;
        const row = {
          x: this.x,
          fx: this.regs[0],
          regs: [...this.regs],
          carries: this.cycleCarries
        };
        this.ledger.push(row);
        if (this.ledger.length > 64) this.ledger.shift();
        this.events.push({ type: 'print', row });
        this.printHammerFlash = 1.0;
        this.cyclePhase = 0;
        this.cycleCarries = 0;
        this.stageApplied = [false, false, false, false];
        this.prevRegs = [...this.regs];
      }
    }

    // Update active stage for visual highlight
    if (this.cyclePhase < 0.22) this.activeStage = 0;
    else if (this.cyclePhase < 0.44) this.activeStage = 1;
    else if (this.cyclePhase < 0.66) this.activeStage = 2;
    else if (this.cyclePhase < 0.88) this.activeStage = 3;
    else this.activeStage = 4; // printing / stereotype strike

    return this.events;
  }

  stepFullCycle() {
    // Finish current cycle cleanly if mid-cycle, otherwise advance 1 full revolution
    const TWO_PI = Math.PI * 2;
    const needed = this.cyclePhase > 1e-6 ? (1.0 - this.cyclePhase) * TWO_PI : TWO_PI;
    return this.crank(needed);
  }

  decayVisuals(dt) {
    this.carryFlash = Math.max(0, this.carryFlash - dt * 2.4);
    this.printHammerFlash = Math.max(0, this.printHammerFlash - dt * 2.8);
  }

  getVisualState() {
    // Compute smooth interpolated digit positions for the currently meshing column
    const thresholds = [0.0, 0.22, 0.44, 0.66, 0.88];
    const displayRegs = [...this.regs];
    const stageProgress = [0, 0, 0, 0];
    for (let s = 0; s < 4; s++) {
      const t0 = thresholds[s];
      const t1 = thresholds[s + 1];
      if (this.cyclePhase >= t0 && this.cyclePhase < t1 && !this.stageApplied[s]) {
        const u = (this.cyclePhase - t0) / (t1 - t0);
        // Smoothstep easing for gear mesh rotation
        const ease = u * u * (3 - 2 * u);
        stageProgress[s] = ease;
        displayRegs[s] = this.regs[s] + this.regs[s + 1] * ease;
      } else if (this.stageApplied[s]) {
        stageProgress[s] = 1;
      }
    }
    return {
      x: this.x,
      regs: [...this.regs],
      displayRegs,
      crankAngle: this.crankAngle,
      cyclePhase: this.cyclePhase,
      activeStage: this.activeStage,
      stageProgress,
      totalCarries: this.totalCarries,
      lastCarryInfo: this.lastCarryInfo,
      carryFlash: this.carryFlash,
      printHammerFlash: this.printHammerFlash,
      ledger: this.ledger
    };
  }
}
