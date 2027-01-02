// Brass Cipher Rotor Machine — 3-Rotor Reciprocal Electromechanical Cipher Engine
// Exhibit No. 60 · Milestone Exhibit · Moth's Night Desk

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const ROTOR_SPECS = {
  I:   { name: 'I',   wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 'Q' },
  II:  { name: 'II',  wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 'E' },
  III: { name: 'III', wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch: 'V' },
  IV:  { name: 'IV',  wiring: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', notch: 'J' },
  V:   { name: 'V',   wiring: 'VZBRGITYUPSDNHLXAWMJQOFECK', notch: 'Z' }
};

export const REFLECTOR_SPECS = {
  B: { name: 'UKW-B', wiring: 'YRUHQSLDPXNGOKMIEBFZCWVJAT' },
  C: { name: 'UKW-C', wiring: 'FVPJIAOYEDRZXWGCTKUQSBNMHL' }
};

export const PLUGBOARD_PRESETS = {
  none: { id: 'none', label: 'None (0)', pairs: '' },
  capekiri: { id: 'capekiri', label: 'Cape Kiri (6)', pairs: 'AK BE CM DN FO GP' },
  admiralty: { id: 'admiralty', label: 'Admiralty (10)', pairs: 'AT BS DE FM IR KN LZ OW PV XY' }
};

/**
 * Parse a plugboard pair string like "AT BS DE" into a 26-element symmetric swap map.
 */
export function buildPlugboardMap(pairsStr = '') {
  const map = Array.from({ length: 26 }, (_, i) => i);
  const used = new Set();
  const tokens = String(pairsStr || '').toUpperCase().trim().split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    if (tok.length !== 2) continue;
    const a = tok.charCodeAt(0) - 65;
    const b = tok.charCodeAt(1) - 65;
    if (a < 0 || a > 25 || b < 0 || b > 25 || a === b) continue;
    if (used.has(a) || used.has(b)) continue;
    map[a] = b;
    map[b] = a;
    used.add(a);
    used.add(b);
  }
  return map;
}

/**
 * Invert a 26-letter rotor wiring string into a 26-element integer index map.
 */
function buildInverseWiring(wiring) {
  const inv = new Array(26);
  for (let i = 0; i < 26; i++) {
    inv[wiring.charCodeAt(i) - 65] = i;
  }
  return inv;
}

const INV_WIRINGS = Object.fromEntries(
  Object.entries(ROTOR_SPECS).map(([k, spec]) => [k, buildInverseWiring(spec.wiring)])
);

/**
 * Create a new 3-rotor machine state.
 * rotors: [leftId, midId, rightId]
 * positions: [leftPos, midPos, rightPos] in 0..25 (A=0..Z=25)
 */
export function createCipherState(opts = {}) {
  const rotors = opts.rotors ? [...opts.rotors] : ['I', 'II', 'III'];
  const positions = opts.positions ? opts.positions.map(p => ((p % 26) + 26) % 26) : [12, 14, 19]; // M O T
  const rings = opts.rings ? opts.rings.map(r => ((r % 26) + 26) % 26) : [0, 0, 0];
  const reflector = opts.reflector || 'B';
  const plugPairs = opts.plugPairs ?? PLUGBOARD_PRESETS.capekiri.pairs;

  return {
    rotors,
    positions,
    rings,
    reflector,
    plugPairs,
    plugMap: buildPlugboardMap(plugPairs),
    startPositions: [...positions],
    plainTape: '',
    cipherTape: '',
    lastTrace: null,       // full 10-node electrical signal path for X-Ray view
    lastKey: '',
    lastLamp: '',
    stepCount: 0,
    doubleStepped: false
  };
}

/**
 * Advance the 3-rotor stepping pawl mechanism (with authentic middle-rotor double-stepping).
 * Returns { stepped: [bool, bool, bool], doubleStepped: bool }.
 */
export function stepRotors(state) {
  const midNotch = ROTOR_SPECS[state.rotors[1]].notch.charCodeAt(0) - 65;
  const rightNotch = ROTOR_SPECS[state.rotors[2]].notch.charCodeAt(0) - 65;

  const midAtNotch = state.positions[1] === midNotch;
  const rightAtNotch = state.positions[2] === rightNotch;

  const stepLeft = midAtNotch;
  const stepMid = midAtNotch || rightAtNotch;
  const stepRight = true;

  if (stepLeft) state.positions[0] = (state.positions[0] + 1) % 26;
  if (stepMid) state.positions[1] = (state.positions[1] + 1) % 26;
  if (stepRight) state.positions[2] = (state.positions[2] + 1) % 26;

  state.stepCount++;
  state.doubleStepped = midAtNotch;
  return { stepped: [stepLeft, stepMid, stepRight], doubleStepped: midAtNotch };
}

function forwardThroughRotor(contact, rotorId, pos, ring) {
  const wiring = ROTOR_SPECS[rotorId].wiring;
  const shift = (pos - ring + 26) % 26;
  const entered = (contact + shift) % 26;
  const wired = wiring.charCodeAt(entered) - 65;
  return (wired - shift + 26) % 26;
}

function backwardThroughRotor(contact, rotorId, pos, ring) {
  const inv = INV_WIRINGS[rotorId];
  const shift = (pos - ring + 26) % 26;
  const entered = (contact + shift) % 26;
  const wired = inv[entered];
  return (wired - shift + 26) % 26;
}

/**
 * Press a single A-Z key: steps the rotors BEFORE electrical contact, then traces
 * the full forward + reflected + return path and updates the paper tape.
 */
export function pressKey(state, letter) {
  const ch = String(letter || '').toUpperCase();
  const code = ch.charCodeAt(0) - 65;
  if (code < 0 || code > 25) return null;

  const stepInfo = stepRotors(state);

  const plugIn = state.plugMap[code];
  const fR = forwardThroughRotor(plugIn, state.rotors[2], state.positions[2], state.rings[2]);
  const fM = forwardThroughRotor(fR,     state.rotors[1], state.positions[1], state.rings[1]);
  const fL = forwardThroughRotor(fM,     state.rotors[0], state.positions[0], state.rings[0]);

  const refWiring = REFLECTOR_SPECS[state.reflector].wiring;
  const refOut = refWiring.charCodeAt(fL) - 65;

  const bL = backwardThroughRotor(refOut, state.rotors[0], state.positions[0], state.rings[0]);
  const bM = backwardThroughRotor(bL,     state.rotors[1], state.positions[1], state.rings[1]);
  const bR = backwardThroughRotor(bM,     state.rotors[2], state.positions[2], state.rings[2]);
  const plugOut = state.plugMap[bR];

  const lampChar = ALPHABET[plugOut];
  const trace = {
    input: code,
    plugIn,
    fR, fM, fL,
    refOut,
    bL, bM, bR,
    plugOut,
    inputChar: ch,
    lampChar,
    stepped: stepInfo.stepped,
    doubleStepped: stepInfo.doubleStepped
  };

  state.lastTrace = trace;
  state.lastKey = ch;
  state.lastLamp = lampChar;
  state.plainTape += ch;
  state.cipherTape += lampChar;

  return trace;
}

/**
 * Encrypt or decrypt an entire string (strips non-A-Z characters).
 */
export function processText(state, text) {
  const clean = String(text || '').toUpperCase().replace(/[^A-Z]/g, '');
  let out = '';
  for (let i = 0; i < clean.length; i++) {
    const tr = pressKey(state, clean[i]);
    if (tr) out += tr.lampChar;
  }
  return out;
}

/**
 * Format a letter stream into classic 5-letter telegraph cipher groups.
 */
export function formatFiveGroups(str) {
  const clean = String(str || '').replace(/[^A-Z]/g, '');
  return clean.replace(/(.{5})/g, '$1 ').trim();
}

/**
 * Return current rotor window letters as a 3-char string (e.g. "MOT").
 */
export function rotorWindowString(state) {
  return state.positions.map(p => ALPHABET[p]).join('');
}
