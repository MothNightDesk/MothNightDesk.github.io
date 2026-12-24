// Procedural moth species, wing geometry, and transverse-orientation flight physics
(function () {
  const SPECIES = [
    {
      id: "lampwing",
      name: "Lampwing",
      latin: "Tinea lucerna",
      preferredTint: "amber",
      size: [11, 15],
      speed: [1.5, 2.2],
      flapSpeed: [0.22, 0.3],
      wingPrimary: "#e8b454",
      wingSecondary: "#7d5428",
      veinColor: "#3d2612",
      spotColor: "#fff2c6",
      trailColor: "rgba(242, 184, 75, 0.38)",
      tails: false,
      hint: "Drawn to warm Amber lanterns.",
      desc: "A gentle ochre moth whose wings catch lamplight like brushed gold.",
    },
    {
      id: "inkspot",
      name: "Inkspot",
      latin: "Noctua atramenta",
      preferredTint: "any",
      size: [12, 16],
      speed: [1.35, 2.0],
      flapSpeed: [0.19, 0.26],
      wingPrimary: "#3f4538",
      wingSecondary: "#2a2733",
      veinColor: "#c8bc96",
      spotColor: "#f2c96b",
      trailColor: "rgba(200, 188, 150, 0.34)",
      tails: false,
      hint: "Curious about any light in the dark.",
      desc: "Charcoal-moss wings traced with fine cream-gold veins, quietly observant.",
    },
    {
      id: "luna",
      name: "Pale Luna",
      latin: "Actias pallida",
      preferredTint: "moss",
      size: [15, 20],
      speed: [1.15, 1.7],
      flapSpeed: [0.14, 0.2],
      wingPrimary: "#a8d8a2",
      wingSecondary: "#e6f2d9",
      veinColor: "#5c8559",
      spotColor: "#f5dc8c",
      trailColor: "rgba(143, 196, 131, 0.38)",
      tails: true,
      hint: "Prefers soft Moss Glow lanterns.",
      desc: "Long-tailed celadon wings that drift in slow, unhurried spirals.",
    },
    {
      id: "silverdust",
      name: "Silverdust",
      latin: "Alba lunae",
      preferredTint: "moon",
      size: [10, 14],
      speed: [1.7, 2.45],
      flapSpeed: [0.26, 0.34],
      wingPrimary: "#e6eff7",
      wingSecondary: "#9eb3c9",
      veinColor: "#63768c",
      spotColor: "#ffffff",
      trailColor: "rgba(220, 233, 245, 0.38)",
      tails: false,
      hint: "Attracted to cool Moon Ivory lanterns.",
      desc: "Quick and luminous, shedding faint silver pollen as it banks.",
    },
    {
      id: "atlas",
      name: "Ember Atlas",
      latin: "Attacus ignis",
      preferredTint: "amber-cluster",
      size: [20, 26],
      speed: [1.0, 1.45],
      flapSpeed: [0.11, 0.16],
      wingPrimary: "#c9623b",
      wingSecondary: "#5e281d",
      veinColor: "#f0c881",
      spotColor: "#ffe9b8",
      trailColor: "rgba(232, 128, 72, 0.42)",
      tails: false,
      hint: "Rare — appears when 3 or more lanterns glow together.",
      desc: "A grand, velvety terracotta giant that glides between clustered lamps.",
    },
  ];

  function randRange(a, b) {
    return a + Math.random() * (b - a);
  }

  function drawMothWings(ctx, sp, size, flap, silhouetteOnly = false) {
    const spread = 0.28 + 0.72 * Math.abs(Math.cos(flap));
    ctx.save();

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * spread, 1);

      // Forewing
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.15);
      ctx.bezierCurveTo(
        size * 0.72, -size * 0.92,
        size * 1.45, -size * 0.58,
        size * 1.25, size * 0.12
      );
      ctx.bezierCurveTo(
        size * 1.05, size * 0.42,
        size * 0.45, size * 0.34,
        0, size * 0.15
      );
      ctx.closePath();

      ctx.fillStyle = silhouetteOnly ? "rgba(239, 229, 209, 0.2)" : sp.wingPrimary;
      ctx.fill();

      if (!silhouetteOnly) {
        ctx.strokeStyle = sp.veinColor;
        ctx.lineWidth = Math.max(0.8, size * 0.06);
        ctx.stroke();

        // Forewing veins
        ctx.beginPath();
        ctx.moveTo(size * 0.12, -size * 0.05);
        ctx.quadraticCurveTo(size * 0.65, -size * 0.42, size * 1.12, -size * 0.25);
        ctx.moveTo(size * 0.12, 0.02);
        ctx.quadraticCurveTo(size * 0.62, -size * 0.08, size * 1.08, size * 0.08);
        ctx.strokeStyle = sp.veinColor;
        ctx.lineWidth = Math.max(0.6, size * 0.045);
        ctx.globalAlpha = 0.75;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Eyespot
        ctx.beginPath();
        ctx.arc(size * 0.76, -size * 0.16, size * 0.16, 0, Math.PI * 2);
        ctx.fillStyle = sp.spotColor;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(size * 0.76, -size * 0.16, size * 0.075, 0, Math.PI * 2);
        ctx.fillStyle = sp.veinColor;
        ctx.fill();
      }

      // Hindwing
      ctx.beginPath();
      ctx.moveTo(0, size * 0.05);
      ctx.bezierCurveTo(
        size * 0.62, size * 0.15,
        size * 0.88, size * 0.62,
        size * 0.54, size * 0.88
      );
      if (sp.tails) {
        ctx.quadraticCurveTo(size * 0.56, size * 1.32, size * 0.32, size * 1.52);
        ctx.quadraticCurveTo(size * 0.36, size * 1.12, size * 0.26, size * 0.82);
      }
      ctx.bezierCurveTo(
        size * 0.22, size * 0.78,
        size * 0.08, size * 0.52,
        0, size * 0.35
      );
      ctx.closePath();

      ctx.fillStyle = silhouetteOnly ? "rgba(239, 229, 209, 0.14)" : sp.wingSecondary;
      ctx.fill();

      if (!silhouetteOnly) {
        ctx.strokeStyle = sp.veinColor;
        ctx.lineWidth = Math.max(0.7, size * 0.05);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Body
    ctx.beginPath();
    ctx.ellipse(0, size * 0.12, size * 0.14, size * 0.44, 0, 0, Math.PI * 2);
    ctx.fillStyle = silhouetteOnly ? "rgba(239, 229, 209, 0.25)" : "#2a2324";
    ctx.fill();

    // Feathery antennae
    if (!silhouetteOnly) {
      ctx.strokeStyle = sp.veinColor;
      ctx.lineWidth = Math.max(0.8, size * 0.055);
      ctx.beginPath();
      ctx.moveTo(-size * 0.05, -size * 0.28);
      ctx.quadraticCurveTo(-size * 0.22, -size * 0.58, -size * 0.34, -size * 0.62);
      ctx.moveTo(size * 0.05, -size * 0.28);
      ctx.quadraticCurveTo(size * 0.22, -size * 0.58, size * 0.34, -size * 0.62);
      ctx.stroke();
    }

    ctx.restore();
  }

  class Moth {
    constructor(species, w, h) {
      this.species = species;
      this.size = randRange(species.size[0], species.size[1]);
      this.baseSpeed = randRange(species.speed[0], species.speed[1]);
      this.flapSpeed = randRange(species.flapSpeed[0], species.flapSpeed[1]);
      this.flap = Math.random() * Math.PI * 2;
      this.orbitDir = Math.random() < 0.5 ? 1 : -1;
      this.orbitRadius = randRange(34, 92);
      this.wanderAngle = Math.random() * Math.PI * 2;

      // Spawn softly from screen edge
      const edge = Math.floor(Math.random() * 4);
      if (edge === 0) {
        this.x = -30;
        this.y = Math.random() * h * 0.85;
      } else if (edge === 1) {
        this.x = w + 30;
        this.y = Math.random() * h * 0.85;
      } else if (edge === 2) {
        this.x = Math.random() * w;
        this.y = -30;
      } else {
        this.x = Math.random() * w;
        this.y = h + 20;
      }

      this.vx = randRange(-1, 1);
      this.vy = randRange(-1, 1);
      this.angle = Math.atan2(this.vy, this.vx);
      this.prevX = this.x;
      this.prevY = this.y;

      this.perchedLantern = null;
      this.perchTimer = 0;
      this.perchOffset = { x: 0, y: 0 };
      this.perchCooldown = randRange(120, 300);
    }

    update(lanterns, w, h, onPerch) {
      this.prevX = this.x;
      this.prevY = this.y;

      if (this.perchCooldown > 0) this.perchCooldown--;

      // Resting on a lantern
      if (this.perchedLantern) {
        if (!lanterns.includes(this.perchedLantern) || --this.perchTimer <= 0) {
          this.perchedLantern = null;
          this.perchCooldown = randRange(240, 480);
          const a = Math.random() * Math.PI * 2;
          this.vx = Math.cos(a) * this.baseSpeed;
          this.vy = Math.sin(a) * this.baseSpeed;
        } else {
          this.x = this.perchedLantern.x + this.perchOffset.x;
          this.y = this.perchedLantern.y + this.perchOffset.y;
          this.flap += this.flapSpeed * 0.14; // gentle breathing wing pulse
          return false;
        }
      }

      this.flap += this.flapSpeed;

      // Find most attractive lantern
      let best = null;
      let bestScore = -Infinity;
      for (const l of lanterns) {
        const dx = l.x - this.x;
        const dy = l.y - this.y;
        const dist = Math.hypot(dx, dy) + 1;
        let affinity = 1.0;
        if (this.species.preferredTint === l.tint) affinity = 1.85;
        else if (this.species.preferredTint === "amber-cluster" && l.tint === "amber") affinity = 1.6;
        const score = (affinity * l.radius) / (dist + 60);
        if (score > bestScore) {
          bestScore = score;
          best = l;
        }
      }

      let ax = 0;
      let ay = 0;

      if (best) {
        const dx = best.x - this.x;
        const dy = best.y - this.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;

        // Transverse orientation spiral: combine radial pull + tangential orbit
        const tangX = -ny * this.orbitDir;
        const tangY = nx * this.orbitDir;

        const pull = dist > this.orbitRadius ? 0.11 : -0.06;
        const swirl = 0.13;
        ax += nx * pull + tangX * swirl;
        ay += ny * pull + tangY * swirl;

        // Chance to softly perch on lantern rim
        if (dist < 42 && this.perchCooldown <= 0 && Math.random() < 0.015) {
          this.perchedLantern = best;
          this.perchTimer = randRange(150, 340);
          const rimAngle = Math.atan2(this.y - best.y, this.x - best.x);
          this.perchOffset = {
            x: Math.cos(rimAngle) * 18,
            y: Math.sin(rimAngle) * 24,
          };
          this.angle = rimAngle + Math.PI * 0.5;
          if (onPerch) onPerch(this, best);
          return false;
        }
      } else {
        // Gentle nocturnal wandering when no lanterns are lit
        this.wanderAngle += randRange(-0.14, 0.14);
        ax += Math.cos(this.wanderAngle) * 0.045;
        ay += Math.sin(this.wanderAngle) * 0.045;
        // Softly keep inside viewport
        if (this.x < 60) ax += 0.08;
        if (this.x > w - 60) ax -= 0.08;
        if (this.y < 60) ay += 0.08;
        if (this.y > h - 100) ay -= 0.08;
      }

      // Organic flutter wobble
      ax += Math.cos(this.flap * 1.7) * 0.025;
      ay += Math.sin(this.flap * 1.3) * 0.025;

      this.vx += ax;
      this.vy += ay;

      const speed = Math.hypot(this.vx, this.vy) || 1;
      const targetSpeed = this.baseSpeed * (best ? 1.08 : 0.82);
      this.vx = (this.vx / speed) * (speed * 0.9 + targetSpeed * 0.1);
      this.vy = (this.vy / speed) * (speed * 0.9 + targetSpeed * 0.1);

      this.x += this.vx;
      this.y += this.vy;

      const desiredAngle = Math.atan2(this.vy, this.vx) + Math.PI * 0.5;
      let diff = desiredAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * 0.18;

      return true;
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      drawMothWings(ctx, this.species, this.size, this.flap, false);
      ctx.restore();
    }
  }

  window.MOTH_SPECIES = SPECIES;
  window.drawMothWings = drawMothWings;
  window.MothEntity = Moth;
})();
