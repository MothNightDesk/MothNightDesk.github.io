// Dijkstra Shortest-Path & A* Heuristic Navigation Engine
// Amsterdam (1959) / SRI Shakey Project (1968)

export const COLS = 32;
export const ROWS = 22;

export const CELL_OPEN = 0;
export const CELL_WALL = 1;
export const CELL_MUD = 2;    // cost 4
export const CELL_COBBLE = 3; // cost 2

export function cellCost(type) {
  if (type === CELL_MUD) return 4;
  if (type === CELL_COBBLE) return 2;
  return 1;
}

export function idx(x, y, cols = COLS) {
  return y * cols + x;
}

class MinHeap {
  constructor() {
    this.data = [];
  }
  get size() {
    return this.data.length;
  }
  push(item) {
    this.data.push(item);
    this._siftUp(this.data.length - 1);
  }
  pop() {
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length > 0) {
      this.data[0] = last;
      this._siftDown(0);
    }
    return top;
  }
  _siftUp(i) {
    const d = this.data;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (d[i].f < d[p].f || (d[i].f === d[p].f && d[i].h < d[p].h)) {
        const tmp = d[i]; d[i] = d[p]; d[p] = tmp;
        i = p;
      } else break;
    }
  }
  _siftDown(i) {
    const d = this.data;
    const n = d.length;
    while (true) {
      let best = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n && (d[l].f < d[best].f || (d[l].f === d[best].f && d[l].h < d[best].h))) best = l;
      if (r < n && (d[r].f < d[best].f || (d[r].f === d[best].f && d[r].h < d[best].h))) best = r;
      if (best !== i) {
        const tmp = d[i]; d[i] = d[best]; d[best] = tmp;
        i = best;
      } else break;
    }
  }
}

export function heuristic(ax, ay, bx, by, mode) {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  if (mode === 'euclidean') return Math.hypot(dx, dy);
  if (mode === 'manhattan') return dx + dy;
  return 0;
}

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * Run Dijkstra, A* (Manhattan/Euclidean), or Greedy Best-First on a grid.
 * @param {Uint8Array|number[]} grid - length cols*rows
 * @param {{x:number, y:number}} start
 * @param {{x:number, y:number}} goal
 * @param {{algo?: string, weight?: number, cols?: number, rows?: number}} opts
 */
export function runSearch(grid, start, goal, opts = {}) {
  const cols = opts.cols ?? COLS;
  const rows = opts.rows ?? ROWS;
  const algo = opts.algo ?? 'astar_manhattan';
  const weight = opts.weight ?? 1.0;

  const total = cols * rows;
  const gScore = new Float64Array(total);
  gScore.fill(Infinity);
  const cameFrom = new Int32Array(total);
  cameFrom.fill(-1);
  const closed = new Uint8Array(total);

  const startIdx = idx(start.x, start.y, cols);
  const goalIdx = idx(goal.x, goal.y, cols);

  const hMode =
    algo === 'astar_euclidean' ? 'euclidean' :
    algo === 'astar_manhattan' || algo === 'greedy' ? 'manhattan' :
    'none';

  const heap = new MinHeap();
  gScore[startIdx] = 0;
  const h0 = heuristic(start.x, start.y, goal.x, goal.y, hMode);
  const f0 = algo === 'greedy' ? h0 : weight * h0;
  heap.push({ id: startIdx, g: 0, h: h0, f: f0 });

  const visitedOrder = [];
  const visitedSet = new Uint8Array(total);
  let found = false;

  while (heap.size > 0) {
    const cur = heap.pop();
    const u = cur.id;
    if (closed[u]) continue;
    closed[u] = 1;
    visitedSet[u] = 1;
    visitedOrder.push(u);

    if (u === goalIdx) {
      found = true;
      break;
    }

    const ux = u % cols;
    const uy = (u / cols) | 0;

    for (let d = 0; d < 4; d++) {
      const nx = ux + DIRS[d][0];
      const ny = uy + DIRS[d][1];
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const v = ny * cols + nx;
      if (closed[v] || grid[v] === CELL_WALL) continue;

      const step = cellCost(grid[v]);
      const tentativeG = gScore[u] + step;
      if (tentativeG < gScore[v]) {
        gScore[v] = tentativeG;
        cameFrom[v] = u;
        const hv = heuristic(nx, ny, goal.x, goal.y, hMode);
        const fv = algo === 'greedy' ? hv : tentativeG + weight * hv;
        heap.push({ id: v, g: tentativeG, h: hv, f: fv });
      }
    }
  }

  const path = [];
  if (found) {
    let cur = goalIdx;
    while (cur !== -1) {
      path.push({ x: cur % cols, y: (cur / cols) | 0, id: cur });
      if (cur === startIdx) break;
      cur = cameFrom[cur];
    }
    path.reverse();
  }

  return {
    algo,
    found,
    path,
    pathCost: found ? gScore[goalIdx] : Infinity,
    pathSteps: found ? path.length - 1 : 0,
    nodesExpanded: visitedOrder.length,
    visitedOrder,
    visitedSet,
    gScore,
  };
}

export function createPreset(name) {
  const grid = new Uint8Array(COLS * ROWS);
  let start = { x: 3, y: 11 };
  let goal = { x: 28, y: 11 };

  const setRect = (x0, y0, x1, y1, val) => {
    for (let y = Math.max(0, y0); y <= Math.min(ROWS - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(COLS - 1, x1); x++) {
        grid[idx(x, y)] = val;
      }
    }
  };

  if (name === 'harbor') {
    // Cape Kiri Harbor: U-shaped breakwater + mudflats + stone jetty
    start = { x: 3, y: 11 };
    goal = { x: 28, y: 10 };
    // Breakwater wall with gap
    setRect(11, 4, 11, 17, CELL_WALL);
    setRect(7, 4, 11, 4, CELL_WALL);
    setRect(7, 17, 11, 17, CELL_WALL);
    // Mudflat shoal in the middle-right
    setRect(15, 7, 21, 14, CELL_MUD);
    // Cobble jetty cutting through top
    setRect(14, 5, 23, 6, CELL_COBBLE);
    // Second partial wall near goal
    setRect(24, 3, 24, 13, CELL_WALL);
    grid[idx(24, 6)] = CELL_OPEN; // narrow harbor gate
    setRect(17, 16, 25, 16, CELL_WALL);
  } else if (name === 'canals') {
    // Amsterdam Canals: concentric canal walls with cobble bridges & mud banks
    start = { x: 2, y: 18 };
    goal = { x: 29, y: 3 };
    for (const cx of [7, 14, 21, 26]) {
      setRect(cx, 0, cx, ROWS - 1, CELL_WALL);
    }
    // Bridges
    grid[idx(7, 4)] = CELL_COBBLE;
    grid[idx(7, 15)] = CELL_COBBLE;
    grid[idx(14, 9)] = CELL_COBBLE;
    grid[idx(14, 19)] = CELL_COBBLE;
    grid[idx(21, 3)] = CELL_COBBLE;
    grid[idx(21, 14)] = CELL_COBBLE;
    grid[idx(26, 8)] = CELL_COBBLE;
    grid[idx(26, 17)] = CELL_COBBLE;
    // Muddy embankments
    setRect(9, 10, 12, 16, CELL_MUD);
    setRect(16, 4, 19, 10, CELL_MUD);
    setRect(22, 11, 24, 16, CELL_MUD);
  } else if (name === 'spiral') {
    // Spiral Labyrinth
    start = { x: 2, y: 2 };
    goal = { x: 16, y: 11 };
    setRect(5, 2, 27, 2, CELL_WALL);
    setRect(27, 2, 27, 19, CELL_WALL);
    setRect(5, 19, 27, 19, CELL_WALL);
    setRect(5, 6, 5, 19, CELL_WALL);
    setRect(5, 6, 23, 6, CELL_WALL);
    setRect(23, 6, 23, 15, CELL_WALL);
    setRect(9, 15, 23, 15, CELL_WALL);
    setRect(9, 9, 9, 15, CELL_WALL);
    setRect(9, 9, 19, 9, CELL_WALL);
    setRect(19, 9, 19, 12, CELL_WALL);
    setRect(13, 12, 19, 12, CELL_WALL);
    // Mud patch in outer corridor
    setRect(12, 16, 18, 18, CELL_MUD);
  } else {
    // Open Heuristic Trap (classic A* vs Dijkstra demonstration)
    start = { x: 4, y: 11 };
    goal = { x: 27, y: 11 };
    setRect(16, 5, 16, 16, CELL_WALL);
    setRect(11, 5, 16, 5, CELL_WALL);
    setRect(11, 16, 16, 16, CELL_WALL);
    setRect(20, 8, 22, 13, CELL_MUD);
  }

  // Ensure start and goal are always open
  grid[idx(start.x, start.y)] = CELL_OPEN;
  grid[idx(goal.x, goal.y)] = CELL_OPEN;
  return { grid, start, goal };
}
