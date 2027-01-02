// Conway's Game of Life & Gosper Glider-Gun Automaton — Cambridge, 1970
// Exact B3/S23 cellular automaton with toroidal/bounded modes, age tracking & canonical patterns

export const GRID_W = 64;
export const GRID_H = 48;

export const PATTERNS = {
  gosper: {
    id: 'gosper',
    name: 'Gosper Glider Gun',
    subtitle: 'Period-30 infinite-growth machine (Bill Gosper, 1970)',
    wrapDefault: false,
    // Exact 36-cell Gosper Glider Gun (relative [x, y])
    cells: [
      // Left block
      [1, 5], [1, 6], [2, 5], [2, 6],
      // Left shuttle
      [11, 5], [11, 6], [11, 7],
      [12, 4], [12, 8],
      [13, 3], [13, 9],
      [14, 3], [14, 9],
      [15, 6],
      [16, 4], [16, 8],
      [17, 5], [17, 6], [17, 7],
      [18, 6],
      // Right shuttle
      [21, 3], [21, 4], [21, 5],
      [22, 3], [22, 4], [22, 5],
      [23, 2], [23, 6],
      [25, 1], [25, 2], [25, 6], [25, 7],
      // Right block
      [35, 3], [35, 4], [36, 3], [36, 4],
    ],
    offset: [4, 6],
  },
  pulsar: {
    id: 'pulsar',
    name: 'Pulsar (Period 3)',
    subtitle: '48-cell 4-fold symmetric oscillator',
    wrapDefault: true,
    cells: (() => {
      // Exact 48-cell Pulsar (13x13 around center (6,6)):
      // Bars at offset ±1 and ±6, spanning coordinates 2, 3, 4 in each quadrant
      const q = [
        [2, 1], [3, 1], [4, 1],
        [2, 6], [3, 6], [4, 6],
        [1, 2], [1, 3], [1, 4],
        [6, 2], [6, 3], [6, 4],
      ];
      const out = [];
      for (const [x, y] of q) {
        out.push([6 + x, 6 + y]);
        out.push([6 - x, 6 + y]);
        out.push([6 + x, 6 - y]);
        out.push([6 - x, 6 - y]);
      }
      return out;
    })(),
    offset: [25, 17],
  },
  rpentomino: {
    id: 'rpentomino',
    name: 'R-Pentomino',
    subtitle: '5-cell Methuselah (erupts for 1,103 generations)',
    wrapDefault: true,
    cells: [
      [1, 0], [2, 0],
      [0, 1], [1, 1],
      [1, 2],
    ],
    offset: [30, 22],
  },
  lwss: {
    id: 'lwss',
    name: 'LWSS Fleet',
    subtitle: 'Lightweight Spaceships cruising at c/2 (period 4)',
    wrapDefault: true,
    cells: (() => {
      const ship = [
        [1, 0], [4, 0],
        [0, 1],
        [0, 2], [4, 2],
        [0, 3], [1, 3], [2, 3], [3, 3],
      ];
      // Place 3 ships traveling right (mirror X so they fly +x!)
      const shipRight = ship.map(([x, y]) => [4 - x, y]);
      const out = [];
      for (const [ox, oy] of [[6, 8], [18, 20], [10, 32]]) {
        for (const [x, y] of shipRight) out.push([ox + x, oy + y]);
      }
      return out;
    })(),
    offset: [0, 0],
  },
};

export class LifeBoard {
  constructor(width = GRID_W, height = GRID_H, wrap = false) {
    this.width = width;
    this.height = height;
    this.wrap = wrap;
    this.cells = new Uint8Array(width * height);
    this.ages = new Uint16Array(width * height);
    this.trails = new Float32Array(width * height);
    this.generation = 0;
    this.births = 0;
    this.deaths = 0;
  }

  idx(x, y) {
    return y * this.width + x;
  }

  get(x, y) {
    if (this.wrap) {
      const wx = ((x % this.width) + this.width) % this.width;
      const wy = ((y % this.height) + this.height) % this.height;
      return this.cells[wy * this.width + wx];
    }
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return 0;
    return this.cells[y * this.width + x];
  }

  set(x, y, val) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    const i = this.idx(x, y);
    this.cells[i] = val ? 1 : 0;
    this.ages[i] = val ? 1 : 0;
    if (val) this.trails[i] = 1.0;
  }

  clear() {
    this.cells.fill(0);
    this.ages.fill(0);
    this.trails.fill(0);
    this.generation = 0;
    this.births = 0;
    this.deaths = 0;
  }

  loadPattern(patternId) {
    const p = PATTERNS[patternId];
    if (!p) throw new Error(`Unknown pattern: ${patternId}`);
    this.clear();
    this.wrap = p.wrapDefault;
    const [ox, oy] = p.offset;
    for (const [x, y] of p.cells) {
      this.set(ox + x, oy + y, 1);
    }
  }

  randomize(density = 0.24) {
    this.clear();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (Math.random() < density) this.set(x, y, 1);
      }
    }
  }

  countNeighbors(x, y) {
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        n += this.get(x + dx, y + dy);
      }
    }
    return n;
  }

  step() {
    const next = new Uint8Array(this.width * this.height);
    const nextAges = new Uint16Array(this.width * this.height);
    let births = 0;
    let deaths = 0;

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const i = this.idx(x, y);
        const alive = this.cells[i];
        const nb = this.countNeighbors(x, y);
        if (alive) {
          if (nb === 2 || nb === 3) {
            next[i] = 1;
            nextAges[i] = Math.min(65535, this.ages[i] + 1);
            this.trails[i] = 1.0;
          } else {
            deaths++;
            this.trails[i] = Math.max(0, this.trails[i] * 0.72);
          }
        } else {
          if (nb === 3) {
            next[i] = 1;
            nextAges[i] = 1;
            births++;
            this.trails[i] = 1.0;
          } else {
            this.trails[i] *= 0.80;
            if (this.trails[i] < 0.02) this.trails[i] = 0;
          }
        }
      }
    }

    this.cells = next;
    this.ages = nextAges;
    this.generation++;
    this.births = births;
    this.deaths = deaths;
  }

  population() {
    let count = 0;
    for (let i = 0; i < this.cells.length; i++) count += this.cells[i];
    return count;
  }

  binaryEntropy() {
    const p = this.population() / this.cells.length;
    if (p <= 0 || p >= 1) return 0;
    return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
  }

  snapshotCoords() {
    const out = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.cells[this.idx(x, y)]) out.push(`${x},${y}`);
      }
    }
    return out.join(';');
  }
}
