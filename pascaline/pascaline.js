// La Pascaline (1642) — Blaise Pascal's Gravity-Pawl (Sautoir) Adding Machine
// Exhibit No. 59 · Rouen / Paris 1642

export const WHEEL_COUNT = 6; // 100,000 down to 1 (index 0 = units, index 5 = hundred-thousands)

export const PLACE_LABELS = [
  '1 (Unités)',
  '10 (Dizaines)',
  '100 (Centaines)',
  '1,000 (Mille)',
  '10,000 (Dix-Mille)',
  '100,000 (Cent-Mille)'
];

export const PLACE_SHORT = ['1', '10', '100', '1K', '10K', '100K'];

/**
 * Create a new 6-wheel Pascaline mechanical state.
 * Index 0 is the rightmost wheel (1s); index 5 is the leftmost wheel (100,000s).
 */
export function createPascalineState(initialValue = 0) {
  const digits = valueToDigits(initialValue);
  return {
    digits,                                // current integer digit 0..9 per wheel
    displayPos: digits.map(d => d),        // smooth animated drum position (0..10)
    spokeAngle: digits.map(() => 0),       // visual clockwise rotation angle of spoked wheel (rad)
    sautoirLift: new Array(WHEEL_COUNT - 1).fill(0), // 0..1 lift height of each gravity pawl
    sautoirDropVel: new Array(WHEEL_COUNT - 1).fill(0),
    sautoirFlash: new Array(WHEEL_COUNT - 1).fill(0), // visual pulse when sautoir drops
    mode: 'add',                           // 'add' | 'sub' (slides the brass règle bar)
    reglePos: 0,                           // 0 = Addition window open, 1 = Subtraction (9's comp) open
    carryCount: 0,                         // total sautoir gravity drops performed
    lastCarryChain: 0,                     // longest cascade in most recent operation
    queue: [],                             // queued mechanical dial steps: { wheel, steps, label }
    activeStep: null,                      // currently animating dial step
    ledger: []                             // running calculation history strings
  };
}

/**
 * Convert an integer (0..999999) to 6 decimal digits [units, tens, ..., 100k].
 */
export function valueToDigits(val) {
  const n = ((Math.floor(val) % 1000000) + 1000000) % 1000000;
  const out = [];
  let rem = n;
  for (let i = 0; i < WHEEL_COUNT; i++) {
    out.push(rem % 10);
    rem = Math.floor(rem / 10);
  }
  return out;
}

/**
 * Read the integer value shown on the Addition row (0..999999).
 */
export function readAdditionValue(state) {
  let sum = 0;
  let mul = 1;
  for (let i = 0; i < WHEEL_COUNT; i++) {
    sum += (state.digits[i] % 10) * mul;
    mul *= 10;
  }
  return sum;
}

/**
 * Read the 9's-complement value shown on the Subtraction row (999999 - additionValue).
 */
export function readComplementValue(state) {
  return 999999 - readAdditionValue(state);
}

/**
 * Compute the instantaneous resting sautoir lift height (0..1) for a wheel's digit.
 * In Pascal's 1642 mechanism, the lifting pin engages at digit 4 and steadily raises
 * the weighted sautoir lever through digits 5, 6, 7, 8, peaking at 9 just before release.
 */
export function sautoirLiftForDigit(digit) {
  const d = ((digit % 10) + 10) % 10;
  if (d < 4) return 0;
  return (d - 4) / 5.0; // 4 -> 0.0, 5 -> 0.2, 6 -> 0.4, 7 -> 0.6, 8 -> 0.8, 9 -> 1.0
}

/**
 * Immediately advance a single wheel by +1 step, propagating authentic cascading
 * sautoir gravity carries whenever a wheel crosses 9 -> 0.
 * Returns { carries: number, droppedIndices: number[] }.
 */
export function stepWheelOnce(state, wheelIdx) {
  if (wheelIdx < 0 || wheelIdx >= WHEEL_COUNT) {
    return { carries: 0, droppedIndices: [] };
  }

  let carries = 0;
  const droppedIndices = [];
  let idx = wheelIdx;

  while (idx < WHEEL_COUNT) {
    const prev = state.digits[idx];
    const next = (prev + 1) % 10;
    state.digits[idx] = next;

    if (prev === 9 && next === 0) {
      // Wheel crossed 9 -> 0: sautoir drops by gravity to advance wheel idx + 1
      if (idx < WHEEL_COUNT - 1) {
        state.sautoirFlash[idx] = 1.0;
        state.sautoirLift[idx] = 0.0;
        state.carryCount++;
        carries++;
        droppedIndices.push(idx);
      }
      idx++;
    } else {
      if (idx < WHEEL_COUNT - 1) {
        state.sautoirLift[idx] = sautoirLiftForDigit(next);
      }
      break;
    }
  }

  if (carries > 0) {
    state.lastCarryChain = Math.max(state.lastCarryChain, carries);
  }
  return { carries, droppedIndices };
}

/**
 * Immediately add a non-negative integer (0..999999) to the Pascaline register,
 * returning total sautoir carries triggered.
 */
export function addImmediate(state, amount) {
  const digits = valueToDigits(amount);
  let totalCarries = 0;
  state.lastCarryChain = 0;
  for (let w = 0; w < WHEEL_COUNT; w++) {
    for (let s = 0; s < digits[w]; s++) {
      const res = stepWheelOnce(state, w);
      totalCarries += res.carries;
    }
  }
  return totalCarries;
}

/**
 * Subtract a value (0..999999) using Blaise Pascal's authentic 9's-complement method:
 * 1. Read the current register in 9's-complement mode (999,999 - A)
 * 2. Equivalent forward addition: A - B (mod 1,000,000) = A + (999,999 - B) + 1 (mod 1,000,000)
 *    which only ever turns the brass wheels clockwise!
 */
export function subtractComplementImmediate(state, subtrahend) {
  const b = ((Math.floor(subtrahend) % 1000000) + 1000000) % 1000000;
  const tensComp = (1000000 - b) % 1000000;
  return addImmediate(state, tensComp);
}

/**
 * Queue animated stylus dialing of a single wheel by `steps` (1..9).
 */
export function queueWheelDial(state, wheelIdx, steps, label = '') {
  const s = Math.max(1, Math.min(9, Math.floor(steps)));
  state.queue.push({ wheel: wheelIdx, stepsRemaining: s, progress: 0, label });
}

/**
 * Queue animated stylus dialing of an entire multi-digit number (right-to-left).
 */
export function queueNumberAdd(state, amount, note = '') {
  const digits = valueToDigits(amount);
  state.lastCarryChain = 0;
  let queuedAny = false;
  for (let w = 0; w < WHEEL_COUNT; w++) {
    if (digits[w] > 0) {
      queueWheelDial(state, w, digits[w], w === 0 ? note : '');
      queuedAny = true;
    }
  }
  if (queuedAny && note) {
    state.ledger.unshift(note);
    if (state.ledger.length > 8) state.ledger.pop();
  }
}

/**
 * Queue animated 9's-complement subtraction (turns wheels forward only).
 */
export function queueNumberSubtract(state, subtrahend, note = '') {
  const b = ((Math.floor(subtrahend) % 1000000) + 1000000) % 1000000;
  if (b === 0) return;
  const tensComp = (1000000 - b) % 1000000;
  const label = note || `− ${b.toLocaleString()} (via 9's comp.)`;
  queueNumberAdd(state, tensComp, label);
}

/**
 * Reset all 6 wheels to 000,000.
 */
export function clearPascaline(state) {
  for (let i = 0; i < WHEEL_COUNT; i++) {
    state.digits[i] = 0;
    state.displayPos[i] = 0;
    state.spokeAngle[i] = 0;
    if (i < WHEEL_COUNT - 1) {
      state.sautoirLift[i] = 0;
      state.sautoirFlash[i] = 0;
    }
  }
  state.queue = [];
  state.activeStep = null;
  state.lastCarryChain = 0;
}

/**
 * Advance mechanical animations by dt seconds.
 * Calls optional callbacks onTick(wheelIdx) and onCarry(sautoirIdx) for WebAudio foley.
 */
export function stepAnimation(state, dt, callbacks = {}) {
  const clamped = Math.min(Math.max(dt, 0), 0.06);

  // Smoothly slide the brass règle bar between Addition (0) and Subtraction (1)
  const targetRegle = state.mode === 'sub' ? 1 : 0;
  state.reglePos += (targetRegle - state.reglePos) * Math.min(1, clamped * 12);

  // Decay sautoir drop flashes
  for (let i = 0; i < WHEEL_COUNT - 1; i++) {
    state.sautoirFlash[i] = Math.max(0, state.sautoirFlash[i] - clamped * 2.4);
  }

  // Advance active dial step
  if (!state.activeStep && state.queue.length > 0) {
    state.activeStep = state.queue.shift();
  }

  if (state.activeStep) {
    const stepRate = 9.5; // digits per second
    state.activeStep.progress += clamped * stepRate;
    const w = state.activeStep.wheel;
    state.spokeAngle[w] += clamped * stepRate * ((Math.PI * 2) / 10);

    while (state.activeStep && state.activeStep.progress >= 1.0) {
      state.activeStep.progress -= 1.0;
      state.activeStep.stepsRemaining--;
      const res = stepWheelOnce(state, w);
      if (callbacks.onTick) callbacks.onTick(w);
      if (res.droppedIndices.length > 0 && callbacks.onCarry) {
        for (const sIdx of res.droppedIndices) callbacks.onCarry(sIdx);
      }
      if (state.activeStep.stepsRemaining <= 0) {
        state.activeStep = state.queue.length > 0 ? state.queue.shift() : null;
      }
    }
  }

  // Smooth drum positions & sautoir lift interpolation
  for (let i = 0; i < WHEEL_COUNT; i++) {
    let diff = state.digits[i] - state.displayPos[i];
    if (diff < -5) diff += 10;
    if (diff > 5) diff -= 10;
    state.displayPos[i] = (state.displayPos[i] + diff * Math.min(1, clamped * 20) + 10) % 10;

    if (i < WHEEL_COUNT - 1) {
      const targetLift = sautoirLiftForDigit(state.digits[i]);
      state.sautoirLift[i] += (targetLift - state.sautoirLift[i]) * Math.min(1, clamped * 16);
    }
  }

  return state;
}
