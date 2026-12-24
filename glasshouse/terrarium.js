// Glasshouse — Interactive Miniature Moss-Jar Terrarium
(function () {
  const canvas = document.getElementById("jar-canvas");
  const ctx = canvas.getContext("2d");

  const envPill = document.getElementById("env-pill");
  const btnLight = document.getElementById("btn-light");
  const btnReset = document.getElementById("btn-reset");
  const btnSave = document.getElementById("btn-save");
  const toastEl = document.getElementById("toast");

  const LIGHT_MODES = ["Night", "Dusk", "Daylight"];
  let lightIdx = 0;
  let currentTool = "moss";
  let humidity = 68;
  let time = 0;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Jar geometry in screen pixels (computed on resize)
  let jar = { cx: 0, cy: 0, w: 380, h: 460, top: 0, bottom: 0, soilBaseY: 0 };

  // World entities (stored in normalized jar coordinates u in [-0.46, 0.46])
  const stones = [];
  const mosses = [];
  const ferns = [];
  const mushrooms = [];
  const critters = [];
  const fireflies = [];
  const spores = [];
  const mistParticles = [];
  const dewDrops = [];
  const drainagePebbles = [];

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
  }

  function soilYAt(u) {
    // Gentle organic hill contour inside the jar
    const hill = Math.sin(u * 5.2 + 0.5) * 14 + Math.cos(u * 9.5) * 5;
    return jar.soilBaseY - hill;
  }

  function uToX(u) {
    return jar.cx + u * jar.w;
  }

  function xToU(x) {
    return (x - jar.cx) / jar.w;
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const jarH = Math.min(height * 0.72, 540);
    const jarW = Math.min(width * 0.72, jarH * 0.84);
    jar = {
      cx: width * 0.5,
      cy: height * 0.51,
      w: jarW,
      h: jarH,
      top: height * 0.51 - jarH * 0.5,
      bottom: height * 0.51 + jarH * 0.5,
      soilBaseY: height * 0.51 + jarH * 0.24,
    };
  }

  function seedStarterJar() {
    stones.length = 0;
    mosses.length = 0;
    ferns.length = 0;
    mushrooms.length = 0;
    critters.length = 0;
    fireflies.length = 0;
    spores.length = 0;
    dewDrops.length = 0;
    drainagePebbles.length = 0;
    humidity = 68;

    // Drainage layer pebbles at bottom of jar
    for (let i = 0; i < 42; i++) {
      drainagePebbles.push({
        u: -0.44 + Math.random() * 0.88,
        v: 0.37 + Math.random() * 0.1,
        rx: 5 + Math.random() * 7,
        ry: 3.5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI,
        shade: 55 + Math.floor(Math.random() * 42),
      });
    }

    // Starter moss carpet
    for (let u = -0.38; u <= 0.38; u += 0.095) {
      mosses.push({
        u: u + (Math.random() - 0.5) * 0.03,
        r: 20 + Math.random() * 14,
        hue: 98 + Math.random() * 24,
        spores: Math.random() < 0.55 ? 2 + Math.floor(Math.random() * 3) : 0,
      });
    }

    // Starter stones
    stones.push({ u: -0.22, rx: 28, ry: 18, rot: -0.15, shade: 78 });
    stones.push({ u: 0.18, rx: 22, ry: 15, rot: 0.2, shade: 68 });

    // Starter ferns
    ferns.push({ u: -0.12, h: 115, maxH: 138, lean: -0.18, fronds: 7, phase: 0.4 });
    ferns.push({ u: 0.24, h: 92, maxH: 118, lean: 0.22, fronds: 6, phase: 2.1 });
    ferns.push({ u: -0.3, h: 72, maxH: 96, lean: -0.28, fronds: 5, phase: 3.8 });

    // Starter glowing mushrooms
    mushrooms.push({ u: 0.03, h: 48, capR: 16, tilt: -0.08, glow: "amber" });
    mushrooms.push({ u: 0.08, h: 34, capR: 11, tilt: 0.14, glow: "amber" });
    mushrooms.push({ u: -0.26, h: 38, capR: 12, tilt: -0.15, glow: "cyan" });

    // Starter isopod & fireflies
    critters.push({ u: -0.05, dir: 1, speed: 0.00055, curled: 0, legs: 0 });
    for (let i = 0; i < 4; i++) {
      fireflies.push({
        u: (Math.random() - 0.5) * 0.65,
        v: -0.22 + Math.random() * 0.34,
        vx: (Math.random() - 0.5) * 0.0014,
        vy: (Math.random() - 0.5) * 0.001,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Starter dew drops
    for (let i = 0; i < 16; i++) {
      dewDrops.push({
        u: (Math.random() - 0.5) * 0.84,
        v: -0.32 + Math.random() * 0.48,
        r: 1.5 + Math.random() * 2.4,
        speed: 0.0001 + Math.random() * 0.00025,
      });
    }
    updateEnvPill();
  }

  function updateEnvPill() {
    envPill.textContent = `Humidity ${Math.round(humidity)}% \u00b7 ${LIGHT_MODES[lightIdx]}`;
  }

  function defineJarPath(c, pad = 0) {
    const hw = jar.w * 0.5 - pad;
    const hh = jar.h * 0.5 - pad;
    const cx = jar.cx;
    const top = jar.cy - hh;
    const bot = jar.cy + hh;
    const neckW = hw * 0.54;
    const shoulderY = top + jar.h * 0.16;

    c.beginPath();
    c.moveTo(cx - neckW, top);
    c.lineTo(cx + neckW, top);
    c.lineTo(cx + neckW, top + 24);
    c.bezierCurveTo(cx + neckW, shoulderY - 6, cx + hw, shoulderY, cx + hw, shoulderY + 38);
    c.lineTo(cx + hw, bot - 42);
    c.quadraticCurveTo(cx + hw, bot, cx + hw - 42, bot);
    c.lineTo(cx - hw + 42, bot);
    c.quadraticCurveTo(cx - hw, bot, cx - hw, bot - 42);
    c.lineTo(cx - hw, shoulderY + 38);
    c.bezierCurveTo(cx - hw, shoulderY, cx - neckW, shoulderY - 6, cx - neckW, top + 24);
    c.closePath();
  }

  function drawBackdrop() {
    const mode = LIGHT_MODES[lightIdx];
    const g = ctx.createLinearGradient(0, 0, 0, height);
    if (mode === "Night") {
      g.addColorStop(0, "#0b0d14");
      g.addColorStop(0.65, "#121620");
      g.addColorStop(1, "#181412");
    } else if (mode === "Dusk") {
      g.addColorStop(0, "#1d1a2c");
      g.addColorStop(0.55, "#3a2b36");
      g.addColorStop(1, "#241b17");
    } else {
      g.addColorStop(0, "#2d3b38");
      g.addColorStop(0.58, "#47574c");
      g.addColorStop(1, "#2a211a");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    // Wooden shelf under jar
    const shelfY = jar.bottom - 14;
    const shelfGrad = ctx.createLinearGradient(0, shelfY, 0, height);
    shelfGrad.addColorStop(0, mode === "Daylight" ? "#4b382a" : "#2b1f18");
    shelfGrad.addColorStop(1, "#120d0a");
    ctx.fillStyle = shelfGrad;
    ctx.fillRect(0, shelfY, width, height - shelfY);
    ctx.strokeStyle = "rgba(240, 214, 174, 0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, shelfY);
    ctx.lineTo(width, shelfY);
    ctx.stroke();

    // Soft cast shadow under jar
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.beginPath();
    ctx.ellipse(jar.cx, jar.bottom + 4, jar.w * 0.46, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCork() {
    const neckW = jar.w * 0.255;
    const top = jar.top;
    const corkH = 38;
    const grad = ctx.createLinearGradient(jar.cx - neckW, top, jar.cx + neckW, top);
    grad.addColorStop(0, "#6e4e32");
    grad.addColorStop(0.42, "#a97e52");
    grad.addColorStop(1, "#5c3f26");

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(jar.cx - neckW - 6, top - corkH + 10);
    ctx.lineTo(jar.cx + neckW + 6, top - corkH + 10);
    ctx.lineTo(jar.cx + neckW - 2, top + 16);
    ctx.lineTo(jar.cx - neckW + 2, top + 16);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "#332215";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Cork pores
    ctx.fillStyle = "rgba(50, 32, 18, 0.35)";
    for (let i = -3; i <= 3; i++) {
      ctx.fillRect(jar.cx + i * 16 - 4, top - 16 + (i % 2) * 8, 7, 2);
    }
    ctx.restore();
  }

  function drawSubstrate() {
    // 1. Soil bed
    ctx.beginPath();
    ctx.moveTo(jar.cx - jar.w * 0.52, jar.bottom);
    for (let u = -0.52; u <= 0.52; u += 0.04) {
      ctx.lineTo(uToX(u), soilYAt(u));
    }
    ctx.lineTo(jar.cx + jar.w * 0.52, jar.bottom);
    ctx.closePath();
    const soilGrad = ctx.createLinearGradient(0, jar.soilBaseY - 20, 0, jar.bottom);
    soilGrad.addColorStop(0, "#3b2c22");
    soilGrad.addColorStop(0.55, "#261b15");
    soilGrad.addColorStop(1, "#1a1412");
    ctx.fillStyle = soilGrad;
    ctx.fill();

    // 2. Activated charcoal thin layer
    const charY = jar.bottom - jar.h * 0.14;
    ctx.fillStyle = "#16171a";
    ctx.fillRect(jar.cx - jar.w * 0.52, charY, jar.w * 1.04, 14);

    // 3. Drainage gravel pebbles at very bottom
    for (const p of drainagePebbles) {
      const px = uToX(p.u);
      const py = jar.cy + p.v * jar.h;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.rot);
      ctx.fillStyle = `rgb(${p.shade}, ${p.shade - 3}, ${p.shade - 7})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFerns() {
    const mode = LIGHT_MODES[lightIdx];
    const bright = mode === "Daylight" ? 1.25 : mode === "Dusk" ? 1.0 : 0.82;

    for (const f of ferns) {
      // Gently grow toward maxH when humid
      if (f.h < f.maxH && humidity > 45) {
        f.h += 0.025 * (humidity / 100);
      }

      const bx = uToX(f.u);
      const by = soilYAt(f.u) + 3;
      const sway = Math.sin(time * 0.018 + f.phase) * 0.06;
      const lean = f.lean + sway;

      // Curved stem
      const tipX = bx + Math.sin(lean) * f.h;
      const tipY = by - Math.cos(lean) * f.h;
      const ctrlX = bx + Math.sin(lean * 0.5) * f.h * 0.55;
      const ctrlY = by - f.h * 0.55;

      ctx.strokeStyle = `rgb(${Math.round(58 * bright)}, ${Math.round(108 * bright)}, ${Math.round(62 * bright)})`;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();

      // Leaflets along stem
      for (let i = 1; i <= f.fronds; i++) {
        const t = i / (f.fronds + 0.8);
        const px = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * ctrlX + t * t * tipX;
        const py = (1 - t) * (1 - t) * by + 2 * (1 - t) * t * ctrlY + t * t * tipY;
        const leafLen = (1 - t * 0.65) * 18;

        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(lean + side * 0.85);
          ctx.fillStyle = `rgb(${Math.round(78 * bright)}, ${Math.round(145 * bright)}, ${Math.round(82 * bright)})`;
          ctx.beginPath();
          ctx.ellipse(0, -leafLen * 0.5, 3.6, leafLen * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  function drawStones() {
    for (const s of stones) {
      const x = uToX(s.u);
      const y = soilYAt(s.u) + 2;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.rot);
      const g = ctx.createRadialGradient(-s.rx * 0.3, -s.ry * 0.4, 2, 0, 0, s.rx);
      g.addColorStop(0, `rgb(${s.shade + 34}, ${s.shade + 32}, ${s.shade + 28})`);
      g.addColorStop(1, `rgb(${s.shade - 22}, ${s.shade - 24}, ${s.shade - 26})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(15, 18, 16, 0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawMosses() {
    const mode = LIGHT_MODES[lightIdx];
    const lightMul = mode === "Daylight" ? 1.2 : mode === "Dusk" ? 1.0 : 0.84;
    const lush = 0.7 + (humidity / 100) * 0.35;

    for (const m of mosses) {
      const x = uToX(m.u);
      const y = soilYAt(m.u) + 2;

      // Tufted cushion lobes
      const lVal = Math.round(34 * lightMul * lush);
      ctx.fillStyle = `hsl(${m.hue}, ${Math.round(38 * lush)}%, ${lVal}%)`;
      ctx.beginPath();
      ctx.arc(x - m.r * 0.42, y, m.r * 0.58, Math.PI, 0);
      ctx.arc(x, y - m.r * 0.14, m.r * 0.72, Math.PI, 0);
      ctx.arc(x + m.r * 0.42, y, m.r * 0.56, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // Lighter velvet top highlight
      ctx.fillStyle = `hsl(${m.hue + 6}, ${Math.round(44 * lush)}%, ${Math.round(lVal * 1.28)}%)`;
      ctx.beginPath();
      ctx.arc(x - m.r * 0.12, y - m.r * 0.25, m.r * 0.46, Math.PI, 0);
      ctx.fill();

      // Tiny moss spore stalks
      for (let i = 0; i < m.spores; i++) {
        const sx = x + (i - (m.spores - 1) * 0.5) * 9;
        const sy = y - m.r * 0.65;
        ctx.strokeStyle = "rgba(175, 205, 128, 0.65)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.sin(time * 0.02 + i) * 2, sy - 10);
        ctx.stroke();
        ctx.fillStyle = "#c9b36b";
        ctx.beginPath();
        ctx.arc(sx + Math.sin(time * 0.02 + i) * 2, sy - 11, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawMushrooms() {
    const mode = LIGHT_MODES[lightIdx];
    const glowStrength = mode === "Night" ? 1.0 : mode === "Dusk" ? 0.65 : 0.18;

    for (const sh of mushrooms) {
      const bx = uToX(sh.u);
      const by = soilYAt(sh.u) + 2;
      const topX = bx + Math.sin(sh.tilt) * sh.h;
      const topY = by - Math.cos(sh.tilt) * sh.h;

      const isAmber = sh.glow === "amber";
      const capMain = isAmber ? "#f2b84b" : "#98dec9";
      const capBright = isAmber ? "#fff1c2" : "#e2fff6";
      const haloRgba = isAmber
        ? `rgba(242, 184, 75, ${0.38 * glowStrength})`
        : `rgba(136, 224, 198, ${0.36 * glowStrength})`;

      // Bioluminescent halo
      if (glowStrength > 0.1) {
        const pulse = 1 + Math.sin(time * 0.045 + sh.u * 15) * 0.1;
        const halo = ctx.createRadialGradient(topX, topY, 2, topX, topY, sh.capR * 3.8 * pulse);
        halo.addColorStop(0, haloRgba);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(topX, topY, sh.capR * 3.8 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stem
      ctx.strokeStyle = "#dfd5c0";
      ctx.lineWidth = Math.max(3, sh.capR * 0.28);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + sh.tilt * 10, (by + topY) * 0.5, topX, topY);
      ctx.stroke();

      // Cap
      ctx.save();
      ctx.translate(topX, topY);
      ctx.rotate(sh.tilt);
      const capGrad = ctx.createRadialGradient(0, -sh.capR * 0.35, 1, 0, 0, sh.capR);
      capGrad.addColorStop(0, capBright);
      capGrad.addColorStop(1, capMain);
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.ellipse(0, 2, sh.capR, sh.capR * 0.72, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Occasional glowing spore drift
      if (Math.random() < 0.015 * glowStrength && spores.length < 36) {
        spores.push({
          x: topX + (Math.random() - 0.5) * sh.capR,
          y: topY,
          vy: -0.25 - Math.random() * 0.3,
          vx: (Math.random() - 0.5) * 0.25,
          life: 1,
          color: isAmber ? "248, 212, 128" : "162, 236, 214",
        });
      }
    }
  }

  function drawCrittersAndFireflies() {
    // Isopods trundling along moss contour
    for (const c of critters) {
      if (c.curled > 0) {
        c.curled--;
      } else {
        c.u += c.dir * c.speed;
        c.legs += 0.25;
        if (c.u > 0.36) c.dir = -1;
        if (c.u < -0.36) c.dir = 1;
      }

      const x = uToX(c.u);
      const y = soilYAt(c.u) - 3;
      ctx.save();
      ctx.translate(x, y);
      if (c.curled > 0) {
        // Curled into a tiny pill!
        ctx.fillStyle = "#5c6066";
        ctx.beginPath();
        ctx.arc(0, -2, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#2b2d30";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.scale(c.dir, 1);
        ctx.fillStyle = "#62676e";
        ctx.beginPath();
        ctx.ellipse(0, -3, 9, 5, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        // Segment lines
        ctx.strokeStyle = "#33363b";
        ctx.lineWidth = 1.1;
        for (const sx of [-4, 0, 4]) {
          ctx.beginPath();
          ctx.moveTo(sx, -7.5);
          ctx.lineTo(sx, -3);
          ctx.stroke();
        }
        // Tiny antennae
        ctx.beginPath();
        ctx.moveTo(8, -4);
        ctx.lineTo(13, -7);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Fireflies drifting inside upper jar
    const mode = LIGHT_MODES[lightIdx];
    const ffAlphaBase = mode === "Night" ? 0.95 : mode === "Dusk" ? 0.65 : 0.25;
    for (const f of fireflies) {
      f.u += f.vx + Math.sin(time * 0.02 + f.phase) * 0.0004;
      f.v += f.vy + Math.cos(time * 0.017 + f.phase) * 0.0003;
      if (f.u < -0.36 || f.u > 0.36) f.vx *= -1;
      if (f.v < -0.3 || f.v > 0.14) f.vy *= -1;

      const fx = uToX(f.u);
      const fy = jar.cy + f.v * jar.h;
      const blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 0.06 + f.phase));
      const a = ffAlphaBase * blink;

      const halo = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 14);
      halo.addColorStop(0, `rgba(255, 244, 178, ${a})`);
      halo.addColorStop(1, "rgba(255, 224, 118, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(fx, fy, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 252, 220, ${a})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing spores
    for (let i = spores.length - 1; i >= 0; i--) {
      const s = spores[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life -= 0.008;
      if (s.life <= 0) {
        spores.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(${s.color}, ${(s.life * 0.7).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMistAndDew() {
    // Active mist spray droplets
    for (let i = mistParticles.length - 1; i >= 0; i--) {
      const p = mistParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.life -= 0.025;
      if (p.life <= 0) {
        mistParticles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(220, 240, 245, ${(p.life * 0.65).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Condensation dew droplets on inside of glass
    const dewAlpha = Math.max(0.08, (humidity - 30) / 110);
    for (const d of dewDrops) {
      d.v += d.speed * (humidity / 70);
      if (d.v > 0.24) {
        d.v = -0.32;
        d.u = (Math.random() - 0.5) * 0.84;
      }
      const dx = uToX(d.u);
      const dy = jar.cy + d.v * jar.h;
      ctx.fillStyle = `rgba(225, 242, 248, ${(dewAlpha * 0.55).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, d.r * 0.85, d.r * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGlassOverlay() {
    // Inner glass rim outline
    defineJarPath(ctx, 0);
    ctx.strokeStyle = "rgba(222, 236, 232, 0.36)";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Left vertical specular glass highlight
    ctx.save();
    ctx.strokeStyle = "rgba(240, 250, 255, 0.22)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(jar.cx - jar.w * 0.39, jar.top + jar.h * 0.24);
    ctx.lineTo(jar.cx - jar.w * 0.39, jar.bottom - jar.h * 0.2);
    ctx.stroke();

    // Right delicate rim glint
    ctx.strokeStyle = "rgba(240, 250, 255, 0.14)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(jar.cx + jar.w * 0.42, jar.top + jar.h * 0.28);
    ctx.lineTo(jar.cx + jar.w * 0.42, jar.bottom - jar.h * 0.32);
    ctx.stroke();

    // Glass lip ring around neck
    const neckW = jar.w * 0.285;
    ctx.fillStyle = "rgba(226, 240, 236, 0.22)";
    ctx.strokeStyle = "rgba(226, 240, 236, 0.42)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(jar.cx - neckW, jar.top - 4, neckW * 2, 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function step() {
    time++;
    if (time % 180 === 0 && humidity > 38) {
      humidity = Math.max(38, humidity - 0.5);
      updateEnvPill();
    }

    drawBackdrop();
    drawCork();

    // Jar interior (clipped!)
    ctx.save();
    defineJarPath(ctx, 3);
    ctx.clip();

    // Subtle glass interior tint
    const mode = LIGHT_MODES[lightIdx];
    ctx.fillStyle = mode === "Daylight"
      ? "rgba(205, 230, 220, 0.14)"
      : "rgba(165, 200, 190, 0.06)";
    ctx.fillRect(jar.cx - jar.w * 0.5, jar.top, jar.w, jar.h);

    drawSubstrate();
    drawFerns();
    drawStones();
    drawMosses();
    drawMushrooms();
    drawCrittersAndFireflies();
    drawMistAndDew();
    ctx.restore();

    drawGlassOverlay();
    requestAnimationFrame(step);
  }

  // Interaction inside the jar
  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if inside jar horizontal/vertical bounds
    const u = xToU(x);
    if (Math.abs(u) > 0.44 || y < jar.top + 25 || y > jar.bottom - 18) return;

    // Tap near an isopod curls it up gently!
    for (const c of critters) {
      if (Math.hypot(uToX(c.u) - x, soilYAt(c.u) - y) < 26) {
        c.curled = 150;
      }
    }

    if (currentTool === "moss") {
      mosses.push({
        u,
        r: 18 + Math.random() * 14,
        hue: 96 + Math.random() * 26,
        spores: Math.random() < 0.6 ? 2 + Math.floor(Math.random() * 3) : 0,
      });
    } else if (currentTool === "fern") {
      ferns.push({
        u,
        h: 36,
        maxH: 85 + Math.random() * 60,
        lean: (Math.random() - 0.5) * 0.5,
        fronds: 5 + Math.floor(Math.random() * 4),
        phase: Math.random() * Math.PI * 2,
      });
    } else if (currentTool === "mushroom") {
      mushrooms.push({
        u,
        h: 30 + Math.random() * 28,
        capR: 10 + Math.random() * 9,
        tilt: (Math.random() - 0.5) * 0.34,
        glow: Math.random() < 0.55 ? "amber" : "cyan",
      });
    } else if (currentTool === "stone") {
      stones.push({
        u,
        rx: 16 + Math.random() * 16,
        ry: 11 + Math.random() * 10,
        rot: (Math.random() - 0.5) * 0.5,
        shade: 62 + Math.floor(Math.random() * 34),
      });
    } else if (currentTool === "mist") {
      humidity = Math.min(98, humidity + 8);
      updateEnvPill();
      for (let i = 0; i < 24; i++) {
        mistParticles.push({
          x: x + (Math.random() - 0.5) * 40,
          y: y + (Math.random() - 0.5) * 30,
          vx: (Math.random() - 0.5) * 1.4,
          vy: -0.6 + Math.random() * 1.4,
          r: 1.2 + Math.random() * 1.8,
          life: 1,
        });
      }
      if (dewDrops.length < 34) {
        dewDrops.push({
          u: Math.max(-0.42, Math.min(0.42, u + (Math.random() - 0.5) * 0.2)),
          v: -0.25 + Math.random() * 0.35,
          r: 1.8 + Math.random() * 2.2,
          speed: 0.00015 + Math.random() * 0.0003,
        });
      }
    } else if (currentTool === "critter") {
      if (y < soilYAt(u) - 30) {
        fireflies.push({
          u,
          v: (y - jar.cy) / jar.h,
          vx: (Math.random() - 0.5) * 0.0018,
          vy: (Math.random() - 0.5) * 0.0012,
          phase: Math.random() * Math.PI * 2,
        });
        showToast("Released a tiny firefly.");
      } else {
        critters.push({
          u,
          dir: Math.random() < 0.5 ? 1 : -1,
          speed: 0.00045 + Math.random() * 0.0003,
          curled: 0,
          legs: 0,
        });
        showToast("Released a moss isopod.");
      }
    }
  });

  // Toolbar bindings
  document.querySelectorAll(".tool-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tool-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentTool = btn.dataset.tool;
    });
  });

  btnLight.addEventListener("click", () => {
    lightIdx = (lightIdx + 1) % LIGHT_MODES.length;
    btnLight.textContent = `Light: ${LIGHT_MODES[lightIdx]}`;
    updateEnvPill();
  });

  btnReset.addEventListener("click", () => {
    seedStarterJar();
    showToast("Fresh starter terrarium planted.");
  });

  btnSave.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `glasshouse-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("Saved terrarium PNG.");
  });

  window.addEventListener("resize", resize);
  resize();
  seedStarterJar();
  requestAnimationFrame(step);
})();
