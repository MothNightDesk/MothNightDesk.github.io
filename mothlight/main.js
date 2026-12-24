// Mothlight — Main Canvas Loop & Interaction
(function () {
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");

  const trailCanvas = document.createElement("canvas");
  const trailCtx = trailCanvas.getContext("2d");

  const TINTS = {
    amber: {
      core: "#fff4d2",
      mid: "#f2b84b",
      glow: "rgba(242, 184, 75, 0.36)",
      outer: "rgba(242, 165, 58, 0.0)",
      paper: "#f7d58b",
      rim: "#5c4223",
    },
    moss: {
      core: "#effae8",
      mid: "#8fc483",
      glow: "rgba(143, 196, 131, 0.34)",
      outer: "rgba(116, 178, 108, 0.0)",
      paper: "#cbe6be",
      rim: "#344732",
    },
    moon: {
      core: "#f7fbff",
      mid: "#c8dff2",
      glow: "rgba(200, 223, 242, 0.34)",
      outer: "rgba(165, 198, 232, 0.0)",
      paper: "#e1edf7",
      rim: "#3d4959",
    },
  };

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let time = 0;

  let currentTint = "amber";
  const TRAIL_MODES = ["Fading", "Ink", "Off"];
  let trailModeIdx = 0;

  const lanterns = [];
  const moths = [];
  const stars = [];
  const reeds = [];
  const motes = [];
  const discovered = new Set();

  let draggingLantern = null;
  let pointerDownPos = null;
  let draggedMoved = false;

  // UI Elements
  const statsPill = document.getElementById("stats-pill");
  const btnTrails = document.getElementById("btn-trails");
  const btnSound = document.getElementById("btn-sound");
  const btnNotebook = document.getElementById("btn-notebook");
  const btnCloseNotebook = document.getElementById("btn-close-notebook");
  const btnClear = document.getElementById("btn-clear");
  const btnSave = document.getElementById("btn-save");
  const notebookEl = document.getElementById("notebook");
  const speciesListEl = document.getElementById("species-list");
  const discoveredCountEl = document.getElementById("discovered-count");
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Preserve ink trails when resizing
    const prev = document.createElement("canvas");
    prev.width = trailCanvas.width;
    prev.height = trailCanvas.height;
    if (prev.width > 0 && prev.height > 0) {
      prev.getContext("2d").drawImage(trailCanvas, 0, 0);
    }

    trailCanvas.width = Math.floor(width * dpr);
    trailCanvas.height = Math.floor(height * dpr);
    trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (prev.width > 0 && prev.height > 0) {
      trailCtx.drawImage(prev, 0, 0, width, height);
    }

    initEnvironment();
  }

  function initEnvironment() {
    stars.length = 0;
    const starCount = Math.floor((width * height) / 14000);
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.78,
        r: 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025,
      });
    }

    reeds.length = 0;
    const reedCount = Math.floor(width / 22);
    for (let i = 0; i < reedCount; i++) {
      reeds.push({
        x: (i / reedCount) * width + (Math.random() - 0.5) * 18,
        h: 42 + Math.random() * 88,
        curve: (Math.random() - 0.5) * 28,
        phase: Math.random() * Math.PI * 2,
        hasSeed: Math.random() < 0.25,
      });
    }

    motes.length = 0;
    for (let i = 0; i < 36; i++) {
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.8 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.2,
        vy: -0.08 - Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function addLantern(x, y, tint = currentTint) {
    const lantern = {
      x,
      y,
      tint,
      radius: 170 + Math.random() * 35,
      swayPhase: Math.random() * Math.PI * 2,
      pulse: 0,
      born: time,
    };
    lanterns.push(lantern);
    window.MothSound.playLanternLit(tint);
    spawnMothsForGarden();
    updateStats();
    return lantern;
  }

  function pickSpeciesForGarden() {
    const all = window.MOTH_SPECIES;
    const counts = { amber: 0, moss: 0, moon: 0 };
    for (const l of lanterns) counts[l.tint] = (counts[l.tint] || 0) + 1;

    const weights = all.map((sp) => {
      if (sp.id === "atlas") {
        return lanterns.length >= 3 ? 2.4 : 0.0;
      }
      if (sp.preferredTint === "any") return 2.2;
      if (counts[sp.preferredTint] > 0) return 3.2 * counts[sp.preferredTint];
      return 0.12;
    });

    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) return all[1];
    let r = Math.random() * total;
    for (let i = 0; i < all.length; i++) {
      r -= weights[i];
      if (r <= 0) return all[i];
    }
    return all[0];
  }

  function discoverSpecies(sp) {
    if (discovered.has(sp.id)) return;
    discovered.add(sp.id);
    discoveredCountEl.textContent = `${discovered.size}/${window.MOTH_SPECIES.length}`;
    showToast(`Discovered: ${sp.name} (${sp.latin})`);
    renderNotebook();
  }

  function spawnMothsForGarden() {
    const target = Math.min(28, 3 + lanterns.length * 4);
    while (moths.length < target) {
      const sp = pickSpeciesForGarden();
      const m = new window.MothEntity(sp, width, height);
      moths.push(m);
      discoverSpecies(sp);
    }
  }

  function updateStats() {
    statsPill.textContent = `${lanterns.length} ${lanterns.length === 1 ? "lantern" : "lanterns"} \u00b7 ${moths.length} ${moths.length === 1 ? "moth" : "moths"}`;
  }

  function renderNotebook() {
    speciesListEl.innerHTML = "";
    for (const sp of window.MOTH_SPECIES) {
      const found = discovered.has(sp.id);
      const card = document.createElement("div");
      card.className = "species-card" + (found ? "" : " undiscovered");

      const thumb = document.createElement("canvas");
      thumb.className = "species-thumb";
      thumb.width = 112;
      thumb.height = 88;
      const tctx = thumb.getContext("2d");
      tctx.translate(56, 46);
      window.drawMothWings(tctx, sp, sp.id === "atlas" ? 24 : 21, 0.25, !found);

      const info = document.createElement("div");
      info.className = "species-info";
      info.innerHTML = found
        ? `<h3>${sp.name}</h3><div class="latin">${sp.latin}</div><p class="desc">${sp.desc}</p>`
        : `<h3>???</h3><div class="latin">Undiscovered</div><p class="desc">${sp.hint}</p>`;

      card.appendChild(thumb);
      card.appendChild(info);
      speciesListEl.appendChild(card);
    }
  }

  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, "#0b0d16");
    grad.addColorStop(0.62, "#141826");
    grad.addColorStop(1, "#1c202c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle stars
    for (const s of stars) {
      const alpha = 0.22 + 0.45 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
      ctx.fillStyle = `rgba(240, 232, 212, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMotes() {
    for (const m of motes) {
      m.x += m.vx + Math.sin(time * 0.01 + m.phase) * 0.12;
      m.y += m.vy;
      if (m.y < -10) {
        m.y = height + 10;
        m.x = Math.random() * width;
      }
      if (m.x < -10) m.x = width + 10;
      if (m.x > width + 10) m.x = -10;

      const alpha = 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(time * 0.03 + m.phase));
      ctx.fillStyle = `rgba(244, 224, 174, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawReeds() {
    ctx.save();
    ctx.strokeStyle = "#090b12";
    ctx.fillStyle = "#090b12";
    for (const r of reeds) {
      const sway = Math.sin(time * 0.016 + r.phase) * 9;
      const tipX = r.x + r.curve + sway;
      const tipY = height - r.h;

      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(r.x, height + 4);
      ctx.quadraticCurveTo(r.x + r.curve * 0.4 + sway * 0.4, height - r.h * 0.5, tipX, tipY);
      ctx.stroke();

      if (r.hasSeed) {
        ctx.beginPath();
        ctx.ellipse(tipX, tipY + 4, 2.6, 8, (sway + r.curve) * 0.01, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawLanterns() {
    for (const l of lanterns) {
      const t = TINTS[l.tint] || TINTS.amber;
      const flicker = 1 + Math.sin(time * 0.08 + l.swayPhase) * 0.035 + l.pulse * 0.14;
      l.pulse *= 0.92;
      const r = l.radius * flicker;

      // Soft atmospheric halo
      const glow = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, r);
      glow.addColorStop(0, t.core);
      glow.addColorStop(0.14, t.glow);
      glow.addColorStop(1, t.outer);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(l.x, l.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Delicate hanging cord to top of viewport
      ctx.strokeStyle = "rgba(220, 206, 180, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(l.x, 0);
      ctx.lineTo(l.x, l.y - 24);
      ctx.stroke();

      // Paper lantern body
      ctx.save();
      ctx.translate(l.x, l.y);
      const swayAngle = Math.sin(time * 0.025 + l.swayPhase) * 0.04;
      ctx.rotate(swayAngle);

      // Top & bottom brass caps
      ctx.fillStyle = t.rim;
      ctx.fillRect(-9, -24, 18, 4);
      ctx.fillRect(-8, 20, 16, 4);

      // Lantern oval
      const bodyGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      bodyGrad.addColorStop(0, t.core);
      bodyGrad.addColorStop(0.7, t.paper);
      bodyGrad.addColorStop(1, t.mid);

      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 21, 0, 0, Math.PI * 2);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.strokeStyle = t.rim;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Horizontal paper ribs
      ctx.strokeStyle = "rgba(70, 52, 32, 0.25)";
      ctx.lineWidth = 1;
      for (const ry of [-9, 0, 9]) {
        const hw = Math.sqrt(Math.max(0, 1 - (ry / 21) ** 2)) * 15.5;
        ctx.beginPath();
        ctx.moveTo(-hw, ry);
        ctx.lineTo(hw, ry);
        ctx.stroke();
      }

      // Little tassel
      ctx.strokeStyle = t.mid;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 24);
      ctx.lineTo(Math.sin(time * 0.05 + l.swayPhase) * 2.5, 36);
      ctx.stroke();

      ctx.restore();
    }
  }

  function step() {
    time++;

    // Trail buffer handling
    const mode = TRAIL_MODES[trailModeIdx];
    if (mode === "Fading") {
      trailCtx.save();
      trailCtx.globalCompositeOperation = "destination-out";
      trailCtx.fillStyle = "rgba(0, 0, 0, 0.018)";
      trailCtx.fillRect(0, 0, width, height);
      trailCtx.restore();
    } else if (mode === "Off") {
      trailCtx.clearRect(0, 0, width, height);
    }

    // Occasional gentle moth arrival when lanterns are lit
    if (lanterns.length > 0 && time % 150 === 0 && moths.length < Math.min(30, 4 + lanterns.length * 4)) {
      const sp = pickSpeciesForGarden();
      moths.push(new window.MothEntity(sp, width, height));
      discoverSpecies(sp);
      updateStats();
    }

    drawSky();
    drawMotes();

    if (mode !== "Off") {
      ctx.drawImage(trailCanvas, 0, 0, width, height);
    }

    drawLanterns();

    // Update and draw moths
    for (const m of moths) {
      const moved = m.update(lanterns, width, height, (moth, lantern) => {
        lantern.pulse = 1;
        const pitchBias = 1 - Math.min(1, Math.max(0, lantern.y / height));
        window.MothSound.playChime(pitchBias, 0.065);
      });

      if (moved && mode !== "Off") {
        trailCtx.strokeStyle = m.species.trailColor;
        trailCtx.lineWidth = mode === "Ink" ? 1.35 : 1.1;
        trailCtx.lineCap = "round";
        trailCtx.beginPath();
        trailCtx.moveTo(m.prevX, m.prevY);
        trailCtx.lineTo(m.x, m.y);
        trailCtx.stroke();
      }

      m.draw(ctx);
    }

    drawReeds();
    requestAnimationFrame(step);
  }

  // Pointer interactions
  function findLanternAt(x, y) {
    for (let i = lanterns.length - 1; i >= 0; i--) {
      if (Math.hypot(lanterns[i].x - x, lanterns[i].y - y) < 32) {
        return { lantern: lanterns[i], index: i };
      }
    }
    return null;
  }

  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (e.button === 2 || e.shiftKey) {
      const hit = findLanternAt(x, y);
      if (hit) {
        lanterns.splice(hit.index, 1);
        updateStats();
      }
      return;
    }

    const hit = findLanternAt(x, y);
    if (hit) {
      draggingLantern = hit.lantern;
      canvas.style.cursor = "grabbing";
    } else {
      pointerDownPos = { x, y };
    }
    draggedMoved = false;
  });

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (draggingLantern) {
      draggingLantern.x = x;
      draggingLantern.y = y;
      draggedMoved = true;
      return;
    }

    const hit = findLanternAt(x, y);
    canvas.style.cursor = hit ? "grab" : "crosshair";
  });

  canvas.addEventListener("pointerup", (e) => {
    if (draggingLantern) {
      draggingLantern = null;
      canvas.style.cursor = "crosshair";
      return;
    }
    if (pointerDownPos && !draggedMoved) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      addLantern(x, y, currentTint);
    }
    pointerDownPos = null;
  });

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  // Toolbar bindings
  document.querySelectorAll(".tint-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tint-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentTint = btn.dataset.tint;
    });
  });

  btnTrails.addEventListener("click", () => {
    trailModeIdx = (trailModeIdx + 1) % TRAIL_MODES.length;
    const mode = TRAIL_MODES[trailModeIdx];
    btnTrails.textContent = `Trails: ${mode}`;
    btnTrails.classList.toggle("on", mode === "Ink");
    if (mode === "Off") trailCtx.clearRect(0, 0, width, height);
  });

  btnSound.addEventListener("click", () => {
    const on = window.MothSound.toggle();
    btnSound.textContent = `Sound: ${on ? "On" : "Off"}`;
    btnSound.classList.toggle("on", on);
    if (on) window.MothSound.playChime(0.5, 0.08);
  });

  btnNotebook.addEventListener("click", () => {
    const open = notebookEl.classList.toggle("open");
    notebookEl.setAttribute("aria-hidden", String(!open));
    if (open) renderNotebook();
  });

  btnCloseNotebook.addEventListener("click", () => {
    notebookEl.classList.remove("open");
    notebookEl.setAttribute("aria-hidden", "true");
  });

  btnClear.addEventListener("click", () => {
    lanterns.length = 0;
    trailCtx.clearRect(0, 0, width, height);
    updateStats();
    showToast("Lanterns extinguished.");
  });

  btnSave.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `mothlight-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("Saved PNG postcard.");
  });

  // Boot with one welcoming warm lantern in the center-left
  window.addEventListener("resize", resize);
  resize();
  renderNotebook();
  addLantern(width * 0.48, height * 0.46, "amber");
  requestAnimationFrame(step);
})();
