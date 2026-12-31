// Tisser — Pure ES-module 4-shaft handloom weaving draft & drawdown engine
// Deterministic, testable in Node (verify_loom.mjs) and driven by index.html.

export const DYE_PALETTES = {
  indigo: {
    id: 'indigo',
    name: 'Indigo & Linen',
    warpA: '#243a5e',
    warpB: '#ebe1cc',
    weftA: '#1c2d4a',
    weftB: '#d8c8a8',
    accent: '#c45b3e',
  },
  madder: {
    id: 'madder',
    name: 'Madder & Gold',
    warpA: '#8e2f2b',
    warpB: '#e8d7b7',
    weftA: '#5f2222',
    weftB: '#cfa04e',
    accent: '#2c3d4f',
  },
  pine: {
    id: 'pine',
    name: 'Cape Kiri Pine',
    warpA: '#2d4a3e',
    warpB: '#dfd6c2',
    weftA: '#22362f',
    weftB: '#8ca384',
    accent: '#c98842',
  },
  saffron: {
    id: 'saffron',
    name: 'Saffron & Slate',
    warpA: '#353d47',
    warpB: '#e6b84c',
    weftA: '#272d36',
    weftB: '#ece2cf',
    accent: '#a84534',
  },
  persimmon: {
    id: 'persimmon',
    name: 'Persimmon & Ink',
    warpA: '#232226',
    warpB: '#c8603a',
    weftA: '#312c2b',
    weftB: '#e4d5bc',
    accent: '#58786d',
  },
};

export const DRAFT_PRESETS = {
  herringbone: {
    id: 'herringbone',
    name: 'Herringbone Twill',
    subtitle: 'Pointed 2/2 broken chevron',
    threadingCycle: [0, 1, 2, 3, 2, 1],
    treadlingCycle: [0, 1, 2, 3],
    tieUp: [
      [1, 1, 0, 0],
      [0, 1, 1, 0],
      [0, 0, 1, 1],
      [1, 0, 0, 1],
    ],
    warpStripe: (c) => (Math.floor(c / 6) % 2 === 0 ? 'warpA' : 'warpB'),
    weftStripe: (r) => (r % 6 === 0 ? 'accent' : (r % 2 === 0 ? 'weftB' : 'weftA')),
  },
  tartan: {
    id: 'tartan',
    name: 'Highland Tartan',
    subtitle: 'Balanced 2/2 twill sett',
    threadingCycle: [0, 1, 2, 3],
    treadlingCycle: [0, 1, 2, 3],
    tieUp: [
      [1, 1, 0, 0],
      [0, 1, 1, 0],
      [0, 0, 1, 1],
      [1, 0, 0, 1],
    ],
    warpStripe: (c) => {
      const m = c % 12;
      if (m === 5 || m === 6) return 'accent';
      return m < 5 ? 'warpA' : 'warpB';
    },
    weftStripe: (r) => {
      const m = r % 12;
      if (m === 5 || m === 6) return 'accent';
      return m < 5 ? 'weftA' : 'weftB';
    },
  },
  rosepath: {
    id: 'rosepath',
    name: 'Rosepath Brocade',
    subtitle: 'Diamond floral overshot motif',
    threadingCycle: [0, 1, 2, 3, 2, 1, 0, 3],
    treadlingCycle: [0, 1, 2, 3, 2, 1],
    tieUp: [
      [1, 1, 0, 0],
      [0, 1, 1, 0],
      [0, 0, 1, 1],
      [1, 0, 0, 1],
    ],
    warpStripe: (c) => (c % 8 === 0 || c % 8 === 4 ? 'accent' : (c % 2 === 0 ? 'warpA' : 'warpB')),
    weftStripe: (r) => (r % 6 === 3 ? 'accent' : (r % 2 === 0 ? 'weftA' : 'weftB')),
  },
  kasuri: {
    id: 'kasuri',
    name: 'Kasuri Basket',
    subtitle: 'Japanese double-thread mat weave',
    threadingCycle: [0, 0, 1, 1, 2, 2, 3, 3],
    treadlingCycle: [0, 0, 1, 1, 2, 2, 3, 3],
    tieUp: [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [1, 1, 0, 0],
      [0, 0, 1, 1],
    ],
    warpStripe: (c) => (Math.floor(c / 4) % 2 === 0 ? 'warpA' : 'warpB'),
    weftStripe: (r) => (Math.floor(r / 4) % 2 === 0 ? 'weftB' : 'weftA'),
  },
  tabby: {
    id: 'tabby',
    name: 'Plain Tabby',
    subtitle: 'Crisp 1/1 over-under linen cloth',
    threadingCycle: [0, 1, 2, 3],
    treadlingCycle: [0, 1],
    tieUp: [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [1, 1, 0, 0],
      [0, 0, 1, 1],
    ],
    warpStripe: (c) => (c % 8 === 0 ? 'accent' : (c % 2 === 0 ? 'warpA' : 'warpB')),
    weftStripe: (r) => (r % 8 === 0 ? 'accent' : (r % 2 === 0 ? 'weftA' : 'weftB')),
  },
};

export class LoomDraft {
  constructor(warpEnds = 48, weftPicks = 30) {
    this.warpEnds = warpEnds;
    this.weftPicks = weftPicks;
    this.shafts = 4;
    this.treadles = 4;

    this.presetId = 'herringbone';
    this.paletteId = 'indigo';

    this.threading = new Int8Array(warpEnds);
    this.treadling = new Int8Array(weftPicks);
    this.tieUp = [
      [1, 1, 0, 0],
      [0, 1, 1, 0],
      [0, 0, 1, 1],
      [1, 0, 0, 1],
    ];
    this.warpColorKeys = new Array(warpEnds).fill('warpA');
    this.weftColorKeys = new Array(weftPicks).fill('weftB');

    this.loadPreset('herringbone');
  }

  loadPreset(presetId) {
    const p = DRAFT_PRESETS[presetId];
    if (!p) return;
    this.presetId = presetId;
    for (let c = 0; c < this.warpEnds; c++) {
      this.threading[c] = p.threadingCycle[c % p.threadingCycle.length];
      this.warpColorKeys[c] = p.warpStripe(c);
    }
    for (let r = 0; r < this.weftPicks; r++) {
      this.treadling[r] = p.treadlingCycle[r % p.treadlingCycle.length];
      this.weftColorKeys[r] = p.weftStripe(r);
    }
    this.tieUp = p.tieUp.map((row) => [...row]);
  }

  setPalette(paletteId) {
    if (!DYE_PALETTES[paletteId]) return;
    this.paletteId = paletteId;
  }

  toggleTieUp(treadle, shaft) {
    if (treadle < 0 || treadle >= this.treadles || shaft < 0 || shaft >= this.shafts) return;
    this.tieUp[treadle][shaft] = this.tieUp[treadle][shaft] ? 0 : 1;
  }

  // Returns true if warp floats over weft at (row, col)
  isWarpUp(row, col) {
    const tr = this.treadling[row];
    const sh = this.threading[col];
    return this.tieUp[tr][sh] === 1;
  }

  // Compute full drawdown boolean matrix [row][col]
  computeDrawdown() {
    const grid = [];
    for (let r = 0; r < this.weftPicks; r++) {
      const row = new Uint8Array(this.warpEnds);
      const tr = this.treadling[r];
      for (let c = 0; c < this.warpEnds; c++) {
        row[c] = this.tieUp[tr][this.threading[c]];
      }
      grid.push(row);
    }
    return grid;
  }

  // Structural integrity analysis: max float lengths & balance ratio
  analyzeStructure() {
    const dd = this.computeDrawdown();
    let maxWeftFloat = 0;
    let maxWarpFloat = 0;
    let warpUpCount = 0;
    const total = this.warpEnds * this.weftPicks;

    // Horizontal (weft & warp) runs along each pick
    for (let r = 0; r < this.weftPicks; r++) {
      let run = 1;
      for (let c = 0; c < this.warpEnds; c++) {
        if (dd[r][c]) warpUpCount++;
        if (c > 0 && dd[r][c] === dd[r][c - 1]) {
          run++;
        } else {
          run = 1;
        }
        if (dd[r][c] === 0 && run > maxWeftFloat) maxWeftFloat = run;
      }
    }

    // Vertical runs along each warp end
    for (let c = 0; c < this.warpEnds; c++) {
      let run = 1;
      for (let r = 0; r < this.weftPicks; r++) {
        if (r > 0 && dd[r][c] === dd[r - 1][c]) {
          run++;
        } else {
          run = 1;
        }
        if (dd[r][c] === 1 && run > maxWarpFloat) maxWarpFloat = run;
      }
    }

    const warpRatio = warpUpCount / total;
    const maxFloat = Math.max(maxWeftFloat, maxWarpFloat);
    let verdict = 'Balanced Cloth';
    if (warpUpCount === 0 || warpUpCount === total) {
      verdict = 'Unbound Threads';
    } else if (maxFloat >= 7) {
      verdict = 'Loose Float Warning';
    } else if (maxFloat >= 4) {
      verdict = 'Brocade Float';
    }

    return {
      maxWeftFloat,
      maxWarpFloat,
      warpRatio,
      verdict,
    };
  }

  // Advance loom by weaving one new pick at the bottom (scrolls cloth up by 1 pick)
  weaveNextPick(treadleIndex, colorKey) {
    for (let r = 0; r < this.weftPicks - 1; r++) {
      this.treadling[r] = this.treadling[r + 1];
      this.weftColorKeys[r] = this.weftColorKeys[r + 1];
    }
    this.treadling[this.weftPicks - 1] = treadleIndex % this.treadles;
    this.weftColorKeys[this.weftPicks - 1] = colorKey;
  }

  getColor(key) {
    const pal = DYE_PALETTES[this.paletteId];
    return pal[key] || pal.warpA;
  }
}
