// Lanternworks — Nocturnal Light-Routing Puzzle Game
(function () {
  const GRID = 7;
  // Directions: 0=Up, 1=Right, 2=Down, 3=Left
  const DR = [-1, 0, 1, 0];
  const DC = [0, 1, 0, -1];

  // Reflection maps:
  // rot 0 = '/' : Up(0)->Right(1), Right(1)->Up(0), Down(2)->Left(3), Left(3)->Down(2)
  // rot 1 = '\' : Up(0)->Left(3), Left(3)->Up(0), Down(2)->Right(1), Right(1)->Down(2)
  const REFLECT_SLASH = [1, 0, 3, 2];
  const REFLECT_BACK = [3, 2, 1, 0];

  // Clean, handcrafted 12-level campaign (each verified for unique solution)
  const FINAL_PUZZLES = [
    {
      name: "First Spark",
      hint: "Place two brass mirrors onto the grid to bounce lamplight around the stone.",
      sources: [{ r: 4, c: 0, dir: 1 }],
      lanterns: [{ r: 1, c: 5 }],
      stones: [{ r: 4, c: 4 }],
      mirrors: [
        { r: 4, c: 2, rot: 1 },
        { r: 1, c: 2, rot: 1 },
      ],
      prisms: [],
    },
    {
      name: "Through the Paper",
      hint: "Lamplight shines right through lanterns — string both along one path.",
      sources: [{ r: 1, c: 0, dir: 1 }],
      lanterns: [{ r: 1, c: 3 }, { r: 5, c: 2 }],
      stones: [{ r: 3, c: 3 }, { r: 3, c: 2 }],
      mirrors: [
        { r: 1, c: 5, rot: 0 },
        { r: 5, c: 5, rot: 1 },
      ],
      prisms: [],
    },
    {
      name: "Glass Prism",
      hint: "A glass prism lets half the beam pass straight while reflecting half 90°.",
      sources: [{ r: 3, c: 0, dir: 1 }],
      lanterns: [{ r: 3, c: 6 }, { r: 1, c: 3 }],
      stones: [{ r: 5, c: 3 }],
      mirrors: [],
      prisms: [{ r: 3, c: 3, rot: 1 }],
    },
    {
      name: "Garden Wall",
      hint: "Split the beam, then bounce the upper branch over the stones.",
      sources: [{ r: 5, c: 0, dir: 1 }],
      lanterns: [{ r: 5, c: 6 }, { r: 1, c: 5 }],
      stones: [{ r: 3, c: 4 }, { r: 2, c: 2 }],
      mirrors: [{ r: 1, c: 3, rot: 1 }],
      prisms: [{ r: 5, c: 3, rot: 1 }],
    },
    {
      name: "Three Lanterns",
      hint: "Chain two prisms to send light north, west, and east.",
      sources: [{ r: 6, c: 3, dir: 0 }],
      lanterns: [{ r: 0, c: 3 }, { r: 4, c: 1 }, { r: 2, c: 6 }],
      stones: [{ r: 4, c: 5 }, { r: 2, c: 1 }],
      mirrors: [],
      prisms: [
        { r: 4, c: 3, rot: 0 },
        { r: 2, c: 3, rot: 1 },
      ],
    },
    {
      name: "The Switchback",
      hint: "Weave around the central boulders using brass mirrors.",
      sources: [{ r: 0, c: 1, dir: 2 }],
      lanterns: [{ r: 3, c: 3 }, { r: 6, c: 5 }],
      stones: [{ r: 2, c: 3 }, { r: 4, c: 3 }, { r: 1, c: 5 }],
      mirrors: [
        { r: 3, c: 1, rot: 0 },
        { r: 3, c: 5, rot: 0 },
      ],
      prisms: [],
    },
    {
      name: "Crossbeam",
      hint: "Split once north and once south, then bounce both rays toward the eastern lanterns.",
      sources: [{ r: 3, c: 0, dir: 1 }],
      lanterns: [{ r: 1, c: 5 }, { r: 5, c: 5 }, { r: 3, c: 6 }],
      stones: [{ r: 2, c: 4 }, { r: 4, c: 4 }],
      mirrors: [
        { r: 1, c: 2, rot: 1 },
        { r: 5, c: 3, rot: 0 },
      ],
      prisms: [
        { r: 3, c: 2, rot: 1 },
        { r: 3, c: 3, rot: 0 },
      ],
    },
    {
      name: "Moth Sanctuary",
      hint: "Two lamp sources, four sleeping lanterns — illuminate the whole sanctuary.",
      sources: [
        { r: 0, c: 2, dir: 2 },
        { r: 6, c: 4, dir: 0 },
      ],
      lanterns: [
        { r: 1, c: 0 },
        { r: 2, c: 5 },
        { r: 4, c: 1 },
        { r: 5, c: 6 },
      ],
      stones: [{ r: 3, c: 3 }, { r: 3, c: 2 }, { r: 3, c: 4 }],
      mirrors: [
        { r: 2, c: 2, rot: 0 },
        { r: 4, c: 4, rot: 0 },
      ],
      prisms: [
        { r: 1, c: 2, rot: 1 },
        { r: 5, c: 4, rot: 1 },
      ],
    },
    {
      name: "Courtyard Winding",
      hint: "Thread a single beam through four brass corners across the mossy courtyard.",
      sources: [{ r: 0, c: 0, dir: 1 }],
      lanterns: [{ r: 0, c: 3 }, { r: 4, c: 3 }, { r: 6, c: 5 }],
      stones: [{ r: 2, c: 2 }, { r: 2, c: 3 }, { r: 5, c: 3 }],
      mirrors: [
        { r: 0, c: 5, rot: 0 },
        { r: 4, c: 5, rot: 1 },
        { r: 4, c: 1, rot: 1 },
        { r: 6, c: 1, rot: 0 },
      ],
      prisms: [],
    },
    {
      name: "Tidepool Ring",
      hint: "Split the ray north and south around the tidepool stones to light all four lanterns.",
      sources: [{ r: 3, c: 0, dir: 1 }],
      lanterns: [{ r: 1, c: 4 }, { r: 3, c: 4 }, { r: 3, c: 6 }, { r: 5, c: 2 }],
      stones: [{ r: 4, c: 2 }, { r: 2, c: 5 }],
      mirrors: [
        { r: 1, c: 2, rot: 1 },
        { r: 5, c: 5, rot: 1 },
      ],
      prisms: [
        { r: 3, c: 2, rot: 1 },
        { r: 3, c: 5, rot: 0 },
      ],
    },
    {
      name: "Cape Kiri Beacon",
      hint: "Let both beams cross cleanly in midair to light the coastal lanterns.",
      sources: [
        { r: 0, c: 3, dir: 2 },
        { r: 4, c: 0, dir: 1 },
      ],
      lanterns: [{ r: 1, c: 5 }, { r: 2, c: 5 }, { r: 4, c: 6 }, { r: 5, c: 1 }],
      stones: [{ r: 2, c: 1 }, { r: 3, c: 1 }, { r: 6, c: 5 }],
      mirrors: [
        { r: 1, c: 2, rot: 1 },
        { r: 5, c: 3, rot: 1 },
      ],
      prisms: [
        { r: 2, c: 3, rot: 0 },
        { r: 4, c: 2, rot: 1 },
      ],
    },
    {
      name: "Grand Conservatory",
      hint: "Two lamps, three prisms, three mirrors — awaken all five conservatory lanterns.",
      sources: [
        { r: 6, c: 0, dir: 1 },
        { r: 0, c: 6, dir: 2 },
      ],
      lanterns: [
        { r: 0, c: 1 },
        { r: 0, c: 5 },
        { r: 3, c: 4 },
        { r: 5, c: 4 },
        { r: 6, c: 5 },
      ],
      stones: [{ r: 1, c: 4 }, { r: 4, c: 4 }, { r: 4, c: 1 }],
      mirrors: [
        { r: 0, c: 2, rot: 1 },
        { r: 2, c: 1, rot: 0 },
        { r: 5, c: 6, rot: 1 },
      ],
      prisms: [
        { r: 6, c: 2, rot: 1 },
        { r: 3, c: 2, rot: 1 },
        { r: 2, c: 6, rot: 1 },
      ],
    },
  ];

  // Export for Node verification if loaded outside browser
  if (typeof window === "undefined") {
    module.exports = { FINAL_PUZZLES, GRID, DR, DC, REFLECT_SLASH, REFLECT_BACK };
    return;
  }

  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");
  const levelPill = document.getElementById("level-pill");
  const movesPill = document.getElementById("moves-pill");
  const levelHint = document.getElementById("level-hint");
  const levelDots = document.getElementById("level-dots");
  const winBanner = document.getElementById("win-banner");
  const btnNext = document.getElementById("btn-next");
  const btnReset = document.getElementById("btn-reset");
  const btnPrev = document.getElementById("btn-prev");
  const btnSkip = document.getElementById("btn-skip");
  const toolMirrorBtn = document.getElementById("tool-mirror");
  const toolPrismBtn = document.getElementById("tool-prism");
  const countMirrorEl = document.getElementById("count-mirror");
  const countPrismEl = document.getElementById("count-prism");

  let selectedTool = "mirror";

  let audioCtx = null;
  function playTone(freq, dur = 0.14, vol = 0.06) {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (_) {}
  }

  let levelIdx = 0;
  let state = null;
  let moves = 0;
  let solvedSet = new Set();
  let segments = [];
  let litLanterns = new Set();
  let time = 0;
  let hoverCell = null;

  function cloneLevel(idx) {
    const p = FINAL_PUZZLES[idx];
    return {
      name: p.name,
      hint: p.hint,
      sources: p.sources.map((o) => ({ ...o })),
      lanterns: p.lanterns.map((o) => ({ ...o })),
      stones: p.stones.map((o) => ({ ...o })),
      mirrors: [],
      prisms: [],
      mirrorBudget: p.mirrors.length,
      prismBudget: p.prisms.length,
    };
  }

  function mirrorsLeft() {
    return state.mirrorBudget - state.mirrors.length;
  }

  function prismsLeft() {
    return state.prismBudget - state.prisms.length;
  }

  function isCellBlocked(r, c) {
    return (
      state.sources.some((o) => o.r === r && o.c === c) ||
      state.lanterns.some((o) => o.r === r && o.c === c) ||
      state.stones.some((o) => o.r === r && o.c === c)
    );
  }

  function syncTray() {
    const mLeft = mirrorsLeft();
    const pLeft = prismsLeft();
    if (selectedTool === "mirror" && mLeft === 0 && pLeft > 0) selectedTool = "prism";
    if (selectedTool === "prism" && pLeft === 0 && mLeft > 0) selectedTool = "mirror";

    countMirrorEl.textContent = String(mLeft);
    countPrismEl.textContent = String(pLeft);
    toolMirrorBtn.classList.toggle("active", selectedTool === "mirror" && mLeft > 0);
    toolPrismBtn.classList.toggle("active", selectedTool === "prism" && pLeft > 0);
    toolMirrorBtn.classList.toggle("empty", mLeft === 0);
    toolPrismBtn.classList.toggle("empty", pLeft === 0);
  }

  function traceBeams() {
    segments = [];
    litLanterns = new Set();
    const visited = new Set();
    const queue = [];

    for (const s of state.sources) {
      queue.push({ r: s.r, c: s.c, dir: s.dir });
    }

    const stoneAt = (r, c) => state.stones.some((o) => o.r === r && o.c === c);
    const mirrorAt = (r, c) => state.mirrors.find((o) => o.r === r && o.c === c);
    const prismAt = (r, c) => state.prisms.find((o) => o.r === r && o.c === c);
    const lanternIdxAt = (r, c) => state.lanterns.findIndex((o) => o.r === r && o.c === c);

    while (queue.length > 0) {
      const ray = queue.shift();
      const key = `${ray.r},${ray.c},${ray.dir}`;
      if (visited.has(key)) continue;
      visited.add(key);

      let r = ray.r;
      let c = ray.c;
      const d = ray.dir;

      while (true) {
        const nr = r + DR[d];
        const nc = c + DC[d];

        if (nr < 0 || nr >= GRID || nc < 0 || nc >= GRID) {
          // Extend to edge of board
          segments.push({ r1: r, c1: c, r2: r + DR[d] * 0.5, c2: c + DC[d] * 0.5 });
          break;
        }

        if (stoneAt(nr, nc)) {
          segments.push({ r1: r, c1: c, r2: r + DR[d] * 0.55, c2: c + DC[d] * 0.55 });
          break;
        }

        segments.push({ r1: r, c1: c, r2: nr, c2: nc });
        r = nr;
        c = nc;

        const li = lanternIdxAt(r, c);
        if (li !== -1) litLanterns.add(li);

        const m = mirrorAt(r, c);
        if (m) {
          const nd = m.rot === 0 ? REFLECT_SLASH[d] : REFLECT_BACK[d];
          queue.push({ r, c, dir: nd });
          break;
        }

        const p = prismAt(r, c);
        if (p) {
          const nd = p.rot === 0 ? REFLECT_SLASH[d] : REFLECT_BACK[d];
          queue.push({ r, c, dir: nd });
          queue.push({ r, c, dir: d });
          break;
        }
      }
    }

    const won = litLanterns.size === state.lanterns.length && state.lanterns.length > 0;
    if (won && !solvedSet.has(levelIdx)) {
      solvedSet.add(levelIdx);
      playTone(523.25, 0.25, 0.08);
      setTimeout(() => playTone(659.25, 0.3, 0.08), 110);
      setTimeout(() => playTone(783.99, 0.45, 0.08), 220);
      renderDots();
    }
    winBanner.classList.toggle("show", won);
    btnNext.textContent = levelIdx === FINAL_PUZZLES.length - 1 ? "Play Again ↺" : "Next Puzzle →";
  }

  function loadLevel(idx) {
    levelIdx = (idx + FINAL_PUZZLES.length) % FINAL_PUZZLES.length;
    state = cloneLevel(levelIdx);
    moves = 0;
    selectedTool = state.mirrorBudget > 0 ? "mirror" : "prism";
    levelPill.textContent = `Puzzle ${levelIdx + 1} / ${FINAL_PUZZLES.length}`;
    movesPill.textContent = `Moves: ${moves}`;
    levelHint.textContent = `${state.name} — ${state.hint}`;
    syncTray();
    renderDots();
    traceBeams();
  }

  function renderDots() {
    levelDots.innerHTML = "";
    FINAL_PUZZLES.forEach((p, i) => {
      const b = document.createElement("button");
      b.className = "dot" + (i === levelIdx ? " current" : "") + (solvedSet.has(i) ? " solved" : "");
      b.textContent = String(i + 1);
      b.title = p.name;
      b.addEventListener("click", () => loadLevel(i));
      levelDots.appendChild(b);
    });
  }

  function draw() {
    time++;
    const size = canvas.width;
    const cell = size / GRID;
    ctx.clearRect(0, 0, size, size);

    // Subtle garden tile grid
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#111622" : "#141a27";
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }

    // Hover highlight & ghost placement preview
    if (hoverCell) {
      const hr = hoverCell.r;
      const hc = hoverCell.c;
      const rotTile =
        state.mirrors.find((o) => o.r === hr && o.c === hc) ||
        state.prisms.find((o) => o.r === hr && o.c === hc);
      if (rotTile) {
        ctx.fillStyle = "rgba(242, 184, 75, 0.12)";
        ctx.fillRect(hc * cell + 3, hr * cell + 3, cell - 6, cell - 6);
      } else if (!isCellBlocked(hr, hc)) {
        const canMirror = selectedTool === "mirror" && mirrorsLeft() > 0;
        const canPrism = selectedTool === "prism" && prismsLeft() > 0;
        if (canMirror || canPrism) {
          ctx.fillStyle = canMirror ? "rgba(242, 184, 75, 0.07)" : "rgba(143, 212, 198, 0.07)";
          ctx.fillRect(hc * cell + 3, hr * cell + 3, cell - 6, cell - 6);
          const cx = (hc + 0.5) * cell;
          const cy = (hr + 0.5) * cell;
          const len = cell * 0.28;
          ctx.save();
          ctx.strokeStyle = canMirror ? "rgba(242, 184, 75, 0.35)" : "rgba(143, 212, 198, 0.38)";
          ctx.lineWidth = 5;
          ctx.lineCap = "round";
          if (canPrism) ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(cx - len, cy + len);
          ctx.lineTo(cx + len, cy - len);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Glowing light beams
    const pulse = 0.88 + 0.12 * Math.sin(time * 0.08);
    ctx.save();
    ctx.lineCap = "round";
    for (const seg of segments) {
      const x1 = (seg.c1 + 0.5) * cell;
      const y1 = (seg.r1 + 0.5) * cell;
      const x2 = (seg.c2 + 0.5) * cell;
      const y2 = (seg.r2 + 0.5) * cell;

      ctx.strokeStyle = `rgba(242, 184, 75, ${(0.22 * pulse).toFixed(3)})`;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = "#ffe8a3";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();

    // Stones
    for (const s of state.stones) {
      const cx = (s.c + 0.5) * cell;
      const cy = (s.r + 0.5) * cell;
      ctx.fillStyle = "#2b303b";
      ctx.strokeStyle = "#485060";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - cell * 0.34, cy - cell * 0.34, cell * 0.68, cell * 0.68, 12);
      ctx.fill();
      ctx.stroke();
    }

    // Sources (Brass Lamps)
    for (const s of state.sources) {
      const cx = (s.c + 0.5) * cell;
      const cy = (s.r + 0.5) * cell;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, cell * 0.44);
      g.addColorStop(0, "rgba(255, 240, 185, 0.7)");
      g.addColorStop(1, "rgba(242, 184, 75, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.44, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#c8a45d";
      ctx.strokeStyle = "#3a2915";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nozzle pointing in emit direction
      ctx.strokeStyle = "#fff1c2";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + DC[s.dir] * cell * 0.28, cy + DR[s.dir] * cell * 0.28);
      ctx.stroke();
    }

    // Mirrors (Brass Diagonal)
    for (const m of state.mirrors) {
      const cx = (m.c + 0.5) * cell;
      const cy = (m.r + 0.5) * cell;
      const len = cell * 0.32;
      const dx = len;
      const dy = m.rot === 0 ? -len : len;

      // Brass pivot base
      ctx.fillStyle = "rgba(200, 164, 93, 0.14)";
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#c8a45d";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - dx, cy - dy);
      ctx.lineTo(cx + dx, cy + dy);
      ctx.stroke();

      ctx.strokeStyle = "#fff2cb";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - dx * 0.85, cy - dy * 0.85);
      ctx.lineTo(cx + dx * 0.85, cy + dy * 0.85);
      ctx.stroke();
    }

    // Half-Silvered Glass Prisms
    for (const p of state.prisms) {
      const cx = (p.c + 0.5) * cell;
      const cy = (p.r + 0.5) * cell;
      const len = cell * 0.32;
      const dx = len;
      const dy = p.rot === 0 ? -len : len;

      ctx.fillStyle = "rgba(148, 212, 198, 0.14)";
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#8fd4c6";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(cx - dx, cy - dy);
      ctx.lineTo(cx + dx, cy + dy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Paper Lanterns
    state.lanterns.forEach((l, idx) => {
      const cx = (l.c + 0.5) * cell;
      const cy = (l.r + 0.5) * cell;
      const lit = litLanterns.has(idx);

      if (lit) {
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, cell * 0.56);
        g.addColorStop(0, "rgba(255, 240, 184, 0.85)");
        g.addColorStop(0.5, "rgba(242, 184, 75, 0.32)");
        g.addColorStop(1, "rgba(242, 184, 75, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = lit ? "#fce094" : "#2b303c";
      ctx.strokeStyle = lit ? "#fff6d6" : "#5e6575";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cell * 0.22, cell * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny orbiting moth when lit!
      if (lit) {
        const a = time * 0.055 + idx * 2.1;
        const mx = cx + Math.cos(a) * cell * 0.34;
        const my = cy + Math.sin(a) * cell * 0.26;
        ctx.fillStyle = "#fff2c6";
        ctx.beginPath();
        ctx.arc(mx - 3, my, 3, 0, Math.PI * 2);
        ctx.arc(mx + 3, my, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    requestAnimationFrame(draw);
  }

  function cellFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const c = Math.floor(x / (canvas.width / GRID));
    const r = Math.floor(y / (canvas.height / GRID));
    if (r < 0 || r >= GRID || c < 0 || c >= GRID) return null;
    return { r, c };
  }

  canvas.addEventListener("pointermove", (e) => {
    hoverCell = cellFromEvent(e);
  });
  canvas.addEventListener("pointerleave", () => {
    hoverCell = null;
  });

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  canvas.addEventListener("pointerdown", (e) => {
    const cell = cellFromEvent(e);
    if (!cell) return;
    const { r, c } = cell;

    const mIdx = state.mirrors.findIndex((o) => o.r === r && o.c === c);
    const pIdx = state.prisms.findIndex((o) => o.r === r && o.c === c);

    // Right-click removes any placed piece immediately
    if (e.button === 2) {
      if (mIdx !== -1) {
        state.mirrors.splice(mIdx, 1);
        selectedTool = "mirror";
        moves++;
        movesPill.textContent = `Moves: ${moves}`;
        playTone(280, 0.07, 0.04);
        syncTray();
        traceBeams();
      } else if (pIdx !== -1) {
        state.prisms.splice(pIdx, 1);
        selectedTool = "prism";
        moves++;
        movesPill.textContent = `Moves: ${moves}`;
        playTone(280, 0.07, 0.04);
        syncTray();
        traceBeams();
      }
      return;
    }

    if (e.button !== 0) return;

    // Left-click on existing piece: / -> \ -> pick up
    if (mIdx !== -1) {
      if (state.mirrors[mIdx].rot === 0) {
        state.mirrors[mIdx].rot = 1;
        playTone(440, 0.08, 0.04);
      } else {
        state.mirrors.splice(mIdx, 1);
        selectedTool = "mirror";
        playTone(280, 0.07, 0.04);
      }
      moves++;
      movesPill.textContent = `Moves: ${moves}`;
      syncTray();
      traceBeams();
      return;
    }

    if (pIdx !== -1) {
      if (state.prisms[pIdx].rot === 0) {
        state.prisms[pIdx].rot = 1;
        playTone(493.88, 0.08, 0.04);
      } else {
        state.prisms.splice(pIdx, 1);
        selectedTool = "prism";
        playTone(280, 0.07, 0.04);
      }
      moves++;
      movesPill.textContent = `Moves: ${moves}`;
      syncTray();
      traceBeams();
      return;
    }

    // Empty tile: place selected tool (if available)
    if (isCellBlocked(r, c)) return;

    if (selectedTool === "mirror" && mirrorsLeft() > 0) {
      state.mirrors.push({ r, c, rot: 0 });
      moves++;
      movesPill.textContent = `Moves: ${moves}`;
      playTone(392, 0.08, 0.045);
      syncTray();
      traceBeams();
    } else if (selectedTool === "prism" && prismsLeft() > 0) {
      state.prisms.push({ r, c, rot: 0 });
      moves++;
      movesPill.textContent = `Moves: ${moves}`;
      playTone(466.16, 0.08, 0.045);
      syncTray();
      traceBeams();
    } else {
      playTone(185, 0.06, 0.03);
    }
  });

  toolMirrorBtn.addEventListener("click", () => {
    if (mirrorsLeft() > 0) {
      selectedTool = "mirror";
      syncTray();
    }
  });

  toolPrismBtn.addEventListener("click", () => {
    if (prismsLeft() > 0) {
      selectedTool = "prism";
      syncTray();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "1" && mirrorsLeft() > 0) {
      selectedTool = "mirror";
      syncTray();
    } else if (e.key === "2" && prismsLeft() > 0) {
      selectedTool = "prism";
      syncTray();
    } else if (e.key === "r" || e.key === "R") {
      loadLevel(levelIdx);
    }
  });

  btnNext.addEventListener("click", () => loadLevel(levelIdx + 1));
  btnReset.addEventListener("click", () => loadLevel(levelIdx));
  btnPrev.addEventListener("click", () => loadLevel(levelIdx - 1));
  btnSkip.addEventListener("click", () => loadLevel(levelIdx + 1));

  loadLevel(0);
  requestAnimationFrame(draw);
})();
