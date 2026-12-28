// Nocturne Herbarium — Procedural Entomological & Botanical Specimen Renderer
// Zero-dependency 2D Canvas illustrations for Cape Kiri's 3:00 AM Naturalist Folio

(function (global) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Helper: draw feathery moth antennae
  function drawAntennae(ctx, spread, len, color, featherColor, uvMode) {
    ctx.save();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 3, -12);
      ctx.quadraticCurveTo(side * spread * 0.55, -12 - len * 0.65, side * spread, -12 - len);
      ctx.strokeStyle = uvMode ? '#7ce8ff' : color;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Pectinate feathers
      const steps = 12;
      for (let i = 2; i <= steps; i++) {
        const t = i / steps;
        const x = (1 - t) * (1 - t) * (side * 3) + 2 * (1 - t) * t * (side * spread * 0.55) + t * t * (side * spread);
        const y = (1 - t) * (1 - t) * (-12) + 2 * (1 - t) * t * (-12 - len * 0.65) + t * t * (-12 - len);
        const fLen = Math.sin(t * Math.PI) * 7.5 + 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + side * fLen * 0.85, y - fLen * 0.55);
        ctx.moveTo(x, y);
        ctx.lineTo(x - side * fLen * 0.35, y - fLen * 0.45);
        ctx.strokeStyle = uvMode ? 'rgba(130, 240, 255, 0.7)' : featherColor;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Helper: draw moth thorax & segmented abdomen
  function drawMothBody(ctx, len, width, baseColor, stripeColor, uvMode) {
    ctx.save();
    // Thorax
    const tg = ctx.createRadialGradient(0, -4, 1, 0, -2, width * 1.4);
    tg.addColorStop(0, uvMode ? '#b9f3ff' : stripeColor);
    tg.addColorStop(1, uvMode ? '#295772' : baseColor);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.ellipse(0, -3, width * 0.95, width * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Abdomen
    const ag = ctx.createLinearGradient(0, 2, 0, len);
    ag.addColorStop(0, uvMode ? '#336a86' : baseColor);
    ag.addColorStop(1, uvMode ? '#1b354b' : '#2a241e');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.ellipse(0, len * 0.46, width * 0.72, len * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine abdominal segments
    ctx.strokeStyle = uvMode ? 'rgba(154, 244, 255, 0.45)' : 'rgba(245, 232, 200, 0.28)';
    ctx.lineWidth = 0.9;
    for (let i = 1; i <= 5; i++) {
      const sy = 5 + (i / 6) * (len * 0.75);
      const sw = width * 0.68 * Math.sin((i / 6) * Math.PI);
      ctx.beginPath();
      ctx.moveTo(-sw, sy);
      ctx.quadraticCurveTo(0, sy + 2.2, sw, sy);
      ctx.stroke();
    }

    // Head & tiny compound eyes
    ctx.fillStyle = uvMode ? '#8cefff' : baseColor;
    ctx.beginPath();
    ctx.arc(0, -11, width * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = uvMode ? '#ffffff' : '#181410';
    ctx.beginPath();
    ctx.arc(-width * 0.36, -12, 1.8, 0, Math.PI * 2);
    ctx.arc(width * 0.36, -12, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Helper: draw symmetric wing pair with optional tails, eyespots, venation, and UV markings
  function drawSymmetricMoth(ctx, cfg, uvMode, pressAge) {
    ctx.save();
    const rng = mulberry32(cfg.seed);

    // Subtle paper contact shadow when not heavily pressed
    if (!uvMode) {
      ctx.save();
      ctx.shadowColor = `rgba(38, 28, 18, ${Math.max(0.06, 0.22 - pressAge * 0.14)})`;
      ctx.shadowBlur = Math.max(2, 10 - pressAge * 7);
      ctx.shadowOffsetX = Math.max(1, 3 - pressAge * 2);
      ctx.shadowOffsetY = Math.max(1, 5 - pressAge * 3.5);
    }

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);

      // Hindwing
      ctx.beginPath();
      ctx.moveTo(2, 2);
      ctx.bezierCurveTo(
        cfg.hwSpan * 0.55, -2,
        cfg.hwSpan * 1.02, cfg.hwDrop * 0.35,
        cfg.hwSpan * 0.78, cfg.hwDrop * 0.82
      );
      if (cfg.tailLen > 0) {
        ctx.bezierCurveTo(
          cfg.hwSpan * 0.62, cfg.hwDrop * 0.98,
          cfg.hwSpan * 0.52, cfg.hwDrop + cfg.tailLen * 0.6,
          cfg.hwSpan * 0.58, cfg.hwDrop + cfg.tailLen
        );
        ctx.bezierCurveTo(
          cfg.hwSpan * 0.44, cfg.hwDrop + cfg.tailLen * 0.92,
          cfg.hwSpan * 0.35, cfg.hwDrop * 0.95,
          cfg.hwSpan * 0.24, cfg.hwDrop * 0.85
        );
      } else {
        ctx.bezierCurveTo(
          cfg.hwSpan * 0.52, cfg.hwDrop * 1.05,
          cfg.hwSpan * 0.22, cfg.hwDrop * 0.95,
          cfg.hwSpan * 0.12, cfg.hwDrop * 0.76
        );
      }
      ctx.quadraticCurveTo(3, cfg.hwDrop * 0.48, 2, 2);
      ctx.closePath();

      const hGrad = ctx.createRadialGradient(8, 14, 4, cfg.hwSpan * 0.45, cfg.hwDrop * 0.5, cfg.hwSpan * 1.1);
      hGrad.addColorStop(0, uvMode ? cfg.uvInner : cfg.hwInner);
      hGrad.addColorStop(0.7, uvMode ? cfg.uvMid : cfg.hwOuter);
      hGrad.addColorStop(1, uvMode ? cfg.uvEdge : cfg.edgeColor);
      ctx.fillStyle = hGrad;
      ctx.fill();
      ctx.strokeStyle = uvMode ? cfg.uvVein : cfg.edgeColor;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Forewing
      ctx.beginPath();
      ctx.moveTo(3, -8);
      ctx.bezierCurveTo(
        cfg.fwSpan * 0.38, -cfg.fwLift * 1.05,
        cfg.fwSpan * 0.88, -cfg.fwLift * 1.15,
        cfg.fwSpan, -cfg.fwLift * 0.45
      );
      ctx.bezierCurveTo(
        cfg.fwSpan * 1.04, cfg.fwDrop * 0.18,
        cfg.fwSpan * 0.72, cfg.fwDrop * 0.92,
        cfg.fwSpan * 0.35, cfg.fwDrop * 0.76
      );
      ctx.quadraticCurveTo(10, cfg.fwDrop * 0.4, 3, 6);
      ctx.closePath();

      const fGrad = ctx.createLinearGradient(0, -cfg.fwLift, cfg.fwSpan, cfg.fwDrop);
      fGrad.addColorStop(0, uvMode ? cfg.uvInner : cfg.fwInner);
      fGrad.addColorStop(0.68, uvMode ? cfg.uvMid : cfg.fwOuter);
      fGrad.addColorStop(1, uvMode ? cfg.uvEdge : cfg.edgeColor);
      ctx.fillStyle = fGrad;
      ctx.fill();

      // Costal leading edge border
      ctx.strokeStyle = uvMode ? cfg.uvVein : cfg.costalColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Wing venation
      ctx.save();
      ctx.strokeStyle = uvMode ? cfg.uvVein : cfg.veinColor;
      ctx.lineWidth = 0.75;
      const veinTargets = [
        [cfg.fwSpan * 0.92, -cfg.fwLift * 0.55],
        [cfg.fwSpan * 0.96, -cfg.fwLift * 0.15],
        [cfg.fwSpan * 0.86, cfg.fwDrop * 0.25],
        [cfg.fwSpan * 0.68, cfg.fwDrop * 0.62],
        [cfg.fwSpan * 0.42, cfg.fwDrop * 0.7]
      ];
      for (const [vx, vy] of veinTargets) {
        ctx.beginPath();
        ctx.moveTo(6, -3);
        ctx.quadraticCurveTo(vx * 0.48, vy * 0.35 - 4, vx, vy);
        ctx.stroke();
      }
      const hVeins = [
        [cfg.hwSpan * 0.74, cfg.hwDrop * 0.35],
        [cfg.hwSpan * 0.64, cfg.hwDrop * 0.74],
        [cfg.hwSpan * 0.38, cfg.hwDrop * 0.82]
      ];
      for (const [vx, vy] of hVeins) {
        ctx.beginPath();
        ctx.moveTo(4, 6);
        ctx.quadraticCurveTo(vx * 0.5, vy * 0.5, vx, vy);
        ctx.stroke();
      }
      ctx.restore();

      // Submarginal scalloped bands
      ctx.save();
      ctx.strokeStyle = uvMode ? cfg.uvAccent : cfg.bandColor;
      ctx.lineWidth = 1.6;
      ctx.setLineDash(cfg.dashedBand ? [4, 3] : []);
      ctx.beginPath();
      ctx.moveTo(cfg.fwSpan * 0.72, -cfg.fwLift * 0.62);
      ctx.quadraticCurveTo(cfg.fwSpan * 0.62, cfg.fwDrop * 0.05, cfg.fwSpan * 0.45, cfg.fwDrop * 0.55);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cfg.hwSpan * 0.68, cfg.hwDrop * 0.28);
      ctx.quadraticCurveTo(cfg.hwSpan * 0.48, cfg.hwDrop * 0.65, cfg.hwSpan * 0.22, cfg.hwDrop * 0.64);
      ctx.stroke();
      ctx.restore();

      // Eyespots / Lunules
      if (cfg.eyespot) {
        const ex = cfg.fwSpan * 0.52;
        const ey = -cfg.fwLift * 0.12;
        const er = cfg.eyespotRadius || 7;
        ctx.save();
        ctx.beginPath();
        ctx.arc(ex, ey, er, 0, Math.PI * 2);
        ctx.fillStyle = uvMode ? cfg.uvAccent : cfg.eyespotOuter;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex, ey, er * 0.62, 0, Math.PI * 2);
        ctx.fillStyle = uvMode ? '#14233b' : cfg.eyespotInner;
        ctx.fill();
        // Crescent highlight inside eyespot
        ctx.beginPath();
        ctx.arc(ex - er * 0.18, ey - er * 0.16, er * 0.28, 0.3, Math.PI * 1.3);
        ctx.strokeStyle = uvMode ? '#ffffff' : 'rgba(255, 250, 236, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Smaller hindwing eyespot
        const hex = cfg.hwSpan * 0.42;
        const hey = cfg.hwDrop * 0.42;
        ctx.beginPath();
        ctx.arc(hex, hey, er * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = uvMode ? cfg.uvAccent : cfg.eyespotOuter;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hex, hey, er * 0.36, 0, Math.PI * 2);
        ctx.fillStyle = uvMode ? '#101d30' : cfg.eyespotInner;
        ctx.fill();
        ctx.restore();
      }

      // Stippled scale dust / UV bioluminescent flecks
      ctx.save();
      const dustCount = uvMode ? 36 : 22;
      for (let i = 0; i < dustCount; i++) {
        const px = 12 + rng() * (cfg.fwSpan * 0.78);
        const py = -cfg.fwLift * 0.55 + rng() * (cfg.fwLift * 0.55 + cfg.fwDrop * 0.55);
        ctx.fillStyle = uvMode ? cfg.uvDust : cfg.dustColor;
        ctx.beginPath();
        ctx.arc(px, py, uvMode ? 0.9 + rng() * 1.4 : 0.7 + rng() * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();
    }

    if (!uvMode) ctx.restore();

    drawAntennae(ctx, cfg.antSpread, cfg.antLen, cfg.bodyColor, cfg.costalColor, uvMode);
    drawMothBody(ctx, cfg.bodyLen, cfg.bodyWidth, cfg.bodyColor, cfg.bodyStripe, uvMode);

    ctx.restore();
  }

  // Botanical helpers
  function drawStem(ctx, pts, width, color, uvMode) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.strokeStyle = uvMode ? '#52b8c9' : color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawPressedLeaf(ctx, x, y, angle, len, wid, fillA, fillB, veinCol, uvMode) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(0, 0, 0, -len);
    g.addColorStop(0, uvMode ? '#214d63' : fillA);
    g.addColorStop(1, uvMode ? '#5ef2d6' : fillB);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-wid, -len * 0.3, -wid * 0.85, -len * 0.75, 0, -len);
    ctx.bezierCurveTo(wid * 0.85, -len * 0.75, wid, -len * 0.3, 0, 0);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = uvMode ? 'rgba(130, 255, 232, 0.7)' : veinCol;
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Midrib and lateral veins
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -len * 0.92);
    for (let i = 1; i <= 4; i++) {
      const vy = -len * (i * 0.18);
      const vw = wid * 0.58 * Math.sin((i / 5) * Math.PI);
      ctx.moveTo(0, vy);
      ctx.lineTo(-vw, vy - len * 0.09);
      ctx.moveTo(0, vy);
      ctx.lineTo(vw, vy - len * 0.09);
    }
    ctx.strokeStyle = uvMode ? 'rgba(180, 255, 245, 0.55)' : 'rgba(246, 236, 212, 0.36)';
    ctx.lineWidth = 0.65;
    ctx.stroke();
    ctx.restore();
  }

  const SPECIMENS = [
    {
      id: 'actias-kiriensis',
      category: 'moth',
      latin: 'Actias kiriensis',
      common: 'Pale Sea-Moon Moth',
      locality: 'Cape Kiri Pine Ridge · 02:40 JST',
      notes: 'Sea-glass green swallowtail wings; responds strongly to 365nm moonlight lamp.',
      radius: 95,
      draw(ctx, uv, age) {
        drawSymmetricMoth(ctx, {
          seed: 101,
          fwSpan: 86, fwLift: 46, fwDrop: 24,
          hwSpan: 60, hwDrop: 46, tailLen: 42,
          fwInner: '#c8dfcc', fwOuter: '#8cb89f',
          hwInner: '#cfe4d3', hwOuter: '#93bda4',
          edgeColor: '#5d7a69', costalColor: '#7a594c',
          veinColor: 'rgba(84, 114, 96, 0.48)', bandColor: 'rgba(232, 245, 224, 0.55)',
          dustColor: 'rgba(245, 250, 235, 0.4)',
          eyespot: true, eyespotRadius: 7.5, eyespotOuter: '#d9b566', eyespotInner: '#5b3a2e',
          antSpread: 20, antLen: 22, bodyLen: 36, bodyWidth: 7.5,
          bodyColor: '#d9d2be', bodyStripe: '#efe8d5',
          uvInner: '#215f6e', uvMid: '#59f2d4', uvEdge: '#1d4057',
          uvVein: 'rgba(170, 255, 244, 0.85)', uvAccent: '#e6ff8a',
          uvDust: 'rgba(195, 255, 242, 0.78)'
        }, uv, age);
      }
    },
    {
      id: 'saturnia-borealis',
      category: 'moth',
      latin: 'Saturnia borealis',
      common: 'Frost-Winged Emperor',
      locality: 'North Breakwater · 03:10 JST',
      notes: 'Velvet umber forewings with ringed sapphire-amber ocelli.',
      radius: 92,
      draw(ctx, uv, age) {
        drawSymmetricMoth(ctx, {
          seed: 202,
          fwSpan: 84, fwLift: 40, fwDrop: 28,
          hwSpan: 64, hwDrop: 48, tailLen: 0,
          fwInner: '#9b7b61', fwOuter: '#5b4437',
          hwInner: '#b58d6b', hwOuter: '#6e5242',
          edgeColor: '#3a2b24', costalColor: '#d9c5a7',
          veinColor: 'rgba(235, 215, 185, 0.35)', bandColor: 'rgba(235, 214, 180, 0.65)',
          dashedBand: true,
          dustColor: 'rgba(240, 220, 190, 0.38)',
          eyespot: true, eyespotRadius: 9.5, eyespotOuter: '#d89b48', eyespotInner: '#273b54',
          antSpread: 24, antLen: 24, bodyLen: 38, bodyWidth: 8.5,
          bodyColor: '#4c382e', bodyStripe: '#c7a480',
          uvInner: '#302b6b', uvMid: '#7c6ff2', uvEdge: '#211c47',
          uvVein: 'rgba(190, 185, 255, 0.75)', uvAccent: '#ffca59',
          uvDust: 'rgba(215, 200, 255, 0.7)'
        }, uv, age);
      }
    },
    {
      id: 'sphinx-lanterna',
      category: 'moth',
      latin: 'Sphinx lanterna',
      common: 'Amber Hawk-Moth',
      locality: 'Trestle Signal Post · 02:15 JST',
      notes: 'Swept aerodynamic forewings; drawn to kerosene semaphore lamps.',
      radius: 86,
      draw(ctx, uv, age) {
        drawSymmetricMoth(ctx, {
          seed: 303,
          fwSpan: 88, fwLift: 28, fwDrop: 14,
          hwSpan: 48, hwDrop: 32, tailLen: 0,
          fwInner: '#c88c49', fwOuter: '#6c4932',
          hwInner: '#e0a551', hwOuter: '#8d5330',
          edgeColor: '#3f2a1e', costalColor: '#493124',
          veinColor: 'rgba(245, 215, 165, 0.36)', bandColor: 'rgba(250, 208, 130, 0.6)',
          dustColor: 'rgba(255, 226, 160, 0.45)',
          eyespot: false,
          antSpread: 16, antLen: 20, bodyLen: 44, bodyWidth: 7,
          bodyColor: '#593d2b', bodyStripe: '#e2a954',
          uvInner: '#5e2c44', uvMid: '#ff9b54', uvEdge: '#331929',
          uvVein: 'rgba(255, 215, 145, 0.85)', uvAccent: '#fff08a',
          uvDust: 'rgba(255, 224, 150, 0.75)'
        }, uv, age);
      }
    },
    {
      id: 'geometra-muscus',
      category: 'moth',
      latin: 'Geometra muscus',
      common: 'Lichen Geometer',
      locality: 'Lanternwood Cedar Bark · 01:50 JST',
      notes: 'Delicate sage & bone-ivory wings patterned like coastal stone lichen.',
      radius: 76,
      draw(ctx, uv, age) {
        drawSymmetricMoth(ctx, {
          seed: 404,
          fwSpan: 68, fwLift: 30, fwDrop: 24,
          hwSpan: 54, hwDrop: 38, tailLen: 0,
          fwInner: '#d8dcc8', fwOuter: '#8b997e',
          hwInner: '#cfd5c0', hwOuter: '#7c8b71',
          edgeColor: '#4a5443', costalColor: '#5c6652',
          veinColor: 'rgba(65, 78, 58, 0.4)', bandColor: 'rgba(72, 85, 64, 0.55)',
          dashedBand: true,
          dustColor: 'rgba(248, 250, 238, 0.55)',
          eyespot: true, eyespotRadius: 4.5, eyespotOuter: '#5d6b52', eyespotInner: '#e7ead9',
          antSpread: 15, antLen: 18, bodyLen: 30, bodyWidth: 5.5,
          bodyColor: '#6d7864', bodyStripe: '#cfd6c2',
          uvInner: '#1e4a52', uvMid: '#7dffb2', uvEdge: '#15343b',
          uvVein: 'rgba(180, 255, 210, 0.8)', uvAccent: '#9ef0ff',
          uvDust: 'rgba(170, 255, 215, 0.85)'
        }, uv, age);
      }
    },
    {
      id: 'noctua-noctiluca',
      category: 'moth',
      latin: 'Noctua noctiluca',
      common: 'Indigo Tide-Moth',
      locality: 'Basalt Tidepool Rim · 03:30 JST',
      notes: 'Slate-indigo wings dusted with sea-sparkle scales.',
      radius: 82,
      draw(ctx, uv, age) {
        drawSymmetricMoth(ctx, {
          seed: 505,
          fwSpan: 76, fwLift: 34, fwDrop: 22,
          hwSpan: 56, hwDrop: 40, tailLen: 14,
          fwInner: '#485d7a', fwOuter: '#27354b',
          hwInner: '#566f8f', hwOuter: '#2c3d57',
          edgeColor: '#192334', costalColor: '#8aa4c2',
          veinColor: 'rgba(185, 212, 240, 0.42)', bandColor: 'rgba(170, 212, 242, 0.65)',
          dustColor: 'rgba(210, 238, 255, 0.55)',
          eyespot: true, eyespotRadius: 6, eyespotOuter: '#8dc4e6', eyespotInner: '#1c2a3f',
          antSpread: 18, antLen: 20, bodyLen: 34, bodyWidth: 6.5,
          bodyColor: '#2a384f', bodyStripe: '#8da9c8',
          uvInner: '#162f66', uvMid: '#4cd3ff', uvEdge: '#0e1d42',
          uvVein: 'rgba(145, 232, 255, 0.9)', uvAccent: '#b8f7ff',
          uvDust: 'rgba(150, 240, 255, 0.9)'
        }, uv, age);
      }
    },
    {
      id: 'ginkgo-winteri',
      category: 'flora',
      latin: 'Ginkgo winteri',
      common: 'Silver Winter Ginkgo',
      locality: 'Shrine Footbridge · 01:20 JST',
      notes: 'Fan-shaped dichotomous venation; pressed golden-ochre before frostfall.',
      radius: 82,
      draw(ctx, uv, age) {
        ctx.save();
        if (!uv) {
          ctx.shadowColor = `rgba(40, 30, 18, ${Math.max(0.05, 0.18 - age * 0.12)})`;
          ctx.shadowBlur = Math.max(2, 8 - age * 6);
          ctx.shadowOffsetY = Math.max(1, 4 - age * 3);
        }
        // Main twig
        drawStem(ctx, [[-4, 68], [-1, 20], [2, -10]], 3.2, '#6d533d', uv);

        const fans = [
          { x: -1, y: 12, ang: -0.58, s: 0.92 },
          { x: 2, y: -6, ang: 0.12, s: 1.05 },
          { x: 1, y: 26, ang: 0.68, s: 0.85 }
        ];
        for (const f of fans) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.ang);
          ctx.scale(f.s, f.s);
          // Petiole
          drawStem(ctx, [[0, 0], [0, -24]], 1.7, '#876d42', uv);
          ctx.translate(0, -24);
          // Bilobed fan
          const g = ctx.createRadialGradient(0, -6, 3, 0, -26, 48);
          g.addColorStop(0, uv ? '#2a5a68' : '#b7984b');
          g.addColorStop(0.65, uv ? '#6debc8' : '#d9ba68');
          g.addColorStop(1, uv ? '#c5ff9e' : '#c39746');
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-28, -14, -44, -36, -34, -46);
          ctx.quadraticCurveTo(-16, -54, -3, -38);
          ctx.lineTo(0, -26);
          ctx.lineTo(3, -38);
          ctx.quadraticCurveTo(16, -54, 34, -46);
          ctx.bezierCurveTo(44, -36, 28, -14, 0, 0);
          ctx.closePath();
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = uv ? 'rgba(200, 255, 220, 0.8)' : '#7f6230';
          ctx.lineWidth = 0.9;
          ctx.stroke();

          // Dichotomous radiating veins
          ctx.strokeStyle = uv ? 'rgba(220, 255, 235, 0.45)' : 'rgba(112, 82, 34, 0.35)';
          ctx.lineWidth = 0.6;
          for (let a = -0.82; a <= 0.82; a += 0.11) {
            if (Math.abs(a) < 0.06) continue;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.sin(a) * 42, -Math.cos(a) * 44);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();
      }
    },
    {
      id: 'polypodium-kiri',
      category: 'flora',
      latin: 'Polypodium kiri',
      common: 'Coastal Cliff Fern',
      locality: 'East Sea-Wall Crevice · 02:05 JST',
      notes: 'Pinnate frond with faint bronze sori along the underside margins.',
      radius: 95,
      draw(ctx, uv, age) {
        ctx.save();
        if (!uv) {
          ctx.shadowColor = `rgba(34, 28, 18, ${Math.max(0.05, 0.16 - age * 0.1)})`;
          ctx.shadowBlur = Math.max(2, 7 - age * 5);
          ctx.shadowOffsetY = Math.max(1, 3 - age * 2);
        }
        // Slightly curved rachis
        ctx.beginPath();
        ctx.moveTo(-8, 86);
        ctx.quadraticCurveTo(-4, 0, 10, -82);
        ctx.strokeStyle = uv ? '#4cd4c0' : '#4f5d42';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        const pairs = 11;
        for (let i = 0; i < pairs; i++) {
          const t = i / (pairs - 1);
          const x = (1 - t) * (1 - t) * (-8) + 2 * (1 - t) * t * (-4) + t * t * 10;
          const y = (1 - t) * (1 - t) * 64 + 2 * (1 - t) * t * (-4) + t * t * (-74);
          const size = Math.sin(t * Math.PI * 0.88 + 0.25) * 44 + 8;
          for (const side of [-1, 1]) {
            const ang = side * (1.28 - t * 0.35) + 0.08;
            drawPressedLeaf(
              ctx, x, y, ang, size, size * 0.22,
              '#486144', '#728d64', '#384b34', uv
            );
          }
        }
        // Terminal pinna
        drawPressedLeaf(ctx, 10, -76, 0.14, 18, 5, '#4c6747', '#7b976b', '#384b34', uv);
        ctx.restore();
      }
    },
    {
      id: 'camellia-nivis',
      category: 'flora',
      latin: 'Camellia nivis',
      common: 'Snow Camellia',
      locality: 'Lanternwood Gate · 03:45 JST',
      notes: 'Waxy crimson-rose petals with golden stamens; blooms in December snow.',
      radius: 82,
      draw(ctx, uv, age) {
        ctx.save();
        if (!uv) {
          ctx.shadowColor = `rgba(38, 24, 18, ${Math.max(0.05, 0.18 - age * 0.12)})`;
          ctx.shadowBlur = Math.max(2, 8 - age * 6);
          ctx.shadowOffsetY = Math.max(1, 4 - age * 3);
        }
        drawStem(ctx, [[-12, 74], [-4, 28], [2, 2]], 3.2, '#5a4638', uv);
        drawPressedLeaf(ctx, -6, 36, -1.05, 48, 17, '#344c3a', '#4d6b52', '#26392a', uv);
        drawPressedLeaf(ctx, -2, 24, 0.95, 44, 16, '#39523f', '#57755b', '#26392a', uv);

        // Layered camellia petals
        ctx.translate(4, -12);
        const layers = [
          { count: 7, rad: 34, w: 19, c1: '#8e3242', c2: '#c55b69', u1: '#421d52', u2: '#ff6ba9' },
          { count: 6, rad: 25, w: 15, c1: '#a84252', c2: '#dd7d88', u1: '#59276e', u2: '#ff9ec8' },
          { count: 5, rad: 16, w: 11, c1: '#c45b6a', c2: '#ebb0b6', u1: '#7c3c96', u2: '#ffd4e8' }
        ];
        layers.forEach((L, li) => {
          for (let i = 0; i < L.count; i++) {
            const a = (i / L.count) * Math.PI * 2 + li * 0.45;
            ctx.save();
            ctx.rotate(a);
            const g = ctx.createLinearGradient(0, 0, 0, -L.rad);
            g.addColorStop(0, uv ? L.u1 : L.c1);
            g.addColorStop(1, uv ? L.u2 : L.c2);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-L.w, -L.rad * 0.35, -L.w * 0.9, -L.rad * 0.95, 0, -L.rad);
            ctx.bezierCurveTo(L.w * 0.9, -L.rad * 0.95, L.w, -L.rad * 0.35, 0, 0);
            ctx.closePath();
            ctx.fillStyle = g;
            ctx.fill();
            ctx.strokeStyle = uv ? 'rgba(255, 200, 235, 0.5)' : 'rgba(92, 26, 38, 0.35)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.restore();
          }
        });

        // Golden stamens
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const r = 6 + (i % 3) * 2.8;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.strokeStyle = uv ? '#fff380' : '#d8a84a';
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = uv ? '#ffffff' : '#f2cf78';
          ctx.fill();
        }
        ctx.restore();
      }
    },
    {
      id: 'lunaria-maris',
      category: 'flora',
      latin: 'Lunaria maris',
      common: 'Sea Honesty Seedpods',
      locality: 'Old Lighthouse Path · 02:55 JST',
      notes: 'Translucent parchment-silver silicles that rattle in winter sea gusts.',
      radius: 88,
      draw(ctx, uv, age) {
        ctx.save();
        drawStem(ctx, [[-4, 80], [-2, 18], [4, -48], [2, -74]], 2.1, '#786650', uv);
        const pods = [
          { sx: -2, sy: 24, px: -30, py: 4, r: 21, ang: -0.25 },
          { sx: 0, sy: 4, px: 30, py: -14, r: 23, ang: 0.2 },
          { sx: 2, sy: -22, px: -26, py: -44, r: 20, ang: -0.18 },
          { sx: 3, sy: -46, px: 22, py: -66, r: 17, ang: 0.25 },
          { sx: 2, sy: -68, px: -4, py: -86, r: 15, ang: -0.05 }
        ];
        for (const p of pods) {
          drawStem(ctx, [[p.sx, p.sy], [p.px, p.py]], 1.2, '#8a765c', uv);
          ctx.save();
          ctx.translate(p.px, p.py);
          ctx.rotate(p.ang);
          const g = ctx.createRadialGradient(-p.r * 0.2, -p.r * 0.2, 2, 0, 0, p.r * 1.15);
          g.addColorStop(0, uv ? 'rgba(190, 255, 250, 0.88)' : 'rgba(252, 248, 236, 0.88)');
          g.addColorStop(0.7, uv ? 'rgba(98, 224, 240, 0.58)' : 'rgba(224, 212, 186, 0.72)');
          g.addColorStop(1, uv ? 'rgba(54, 130, 170, 0.72)' : 'rgba(182, 164, 132, 0.78)');
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 0.84, p.r, 0, 0, Math.PI * 2);
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = uv ? '#c4ffff' : '#9c8a6c';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // Tiny internal pressed seed silhouettes
          ctx.fillStyle = uv ? 'rgba(255, 240, 145, 0.75)' : 'rgba(126, 98, 66, 0.42)';
          ctx.beginPath();
          ctx.arc(-p.r * 0.24, -p.r * 0.2, 2.6, 0, Math.PI * 2);
          ctx.arc(p.r * 0.22, p.r * 0.16, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
    },
    {
      id: 'epiphyllum-noctis',
      category: 'flora',
      latin: 'Epiphyllum noctis',
      common: 'Queen of the 3AM Glasshouse',
      locality: 'Night Desk Glasshouse · 03:00 JST',
      notes: 'Opens for a single winter night; pale alabaster petals with luminous nectar.',
      radius: 85,
      draw(ctx, uv, age) {
        ctx.save();
        drawStem(ctx, [[-10, 76], [-4, 30], [0, 2]], 4.5, '#466148', uv);
        ctx.translate(0, -14);
        // Radiating pale sepals
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          ctx.save();
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-7, -28, 0, -54);
          ctx.quadraticCurveTo(7, -28, 0, 0);
          ctx.fillStyle = uv ? 'rgba(95, 224, 240, 0.55)' : 'rgba(222, 206, 170, 0.72)';
          ctx.fill();
          ctx.strokeStyle = uv ? '#8cf4ff' : '#a8966e';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          ctx.restore();
        }
        // Inner alabaster petals
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + 0.15;
          ctx.save();
          ctx.rotate(a);
          const g = ctx.createLinearGradient(0, 0, 0, -40);
          g.addColorStop(0, uv ? '#357b94' : '#e6dec4');
          g.addColorStop(1, uv ? '#d8ffff' : '#fbf8ee');
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-11, -15, -9, -34, 0, -42);
          ctx.bezierCurveTo(9, -34, 11, -15, 0, 0);
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = uv ? '#b4faff' : '#bfb393';
          ctx.lineWidth = 0.75;
          ctx.stroke();
          ctx.restore();
        }
        // Luminous core
        const cg = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
        cg.addColorStop(0, uv ? '#fff899' : '#f4cf6a');
        cg.addColorStop(1, 'rgba(244, 207, 106, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    {
      id: 'prunus-nocturna',
      category: 'flora',
      latin: 'Prunus nocturna',
      common: 'Winter Plum Sprig',
      locality: 'Canal Wall · 01:40 JST',
      notes: 'Dark gnarled winter twig carrying early pale-blush five-petaled blossoms.',
      radius: 90,
      draw(ctx, uv, age) {
        ctx.save();
        drawStem(ctx, [[-44, 64], [-14, 26], [10, -8], [32, -56]], 3.6, '#47362e', uv);
        drawStem(ctx, [[-14, 26], [-38, -8], [-46, -34]], 2.2, '#4f3c33', uv);
        drawStem(ctx, [[10, -8], [44, -18]], 2.0, '#4f3c33', uv);

        const blossoms = [
          { x: -38, y: -12, s: 1.0 },
          { x: 10, y: -12, s: 1.12 },
          { x: 30, y: -50, s: 0.92 },
          { x: 40, y: -18, s: 0.85 },
          { x: -12, y: 24, s: 0.9 }
        ];
        for (const b of blossoms) {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.scale(b.s, b.s);
          for (let i = 0; i < 5; i++) {
            ctx.save();
            ctx.rotate((i / 5) * Math.PI * 2 - 0.3);
            ctx.beginPath();
            ctx.arc(0, -10, 7.2, 0, Math.PI * 2);
            ctx.fillStyle = uv ? '#d2b8ff' : '#f2dfe0';
            ctx.fill();
            ctx.strokeStyle = uv ? '#8c6ef0' : '#c69ca0';
            ctx.lineWidth = 0.7;
            ctx.stroke();
            ctx.restore();
          }
          ctx.beginPath();
          ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = uv ? '#ffea70' : '#d69d49';
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
    },
    {
      id: 'cladonia-lucens',
      category: 'flora',
      latin: 'Cladonia lucens',
      common: 'Lantern Cup-Lichen',
      locality: 'Trestle Timber Piling · 03:20 JST',
      notes: 'Sea-mist lichen colony; cup rims fluoresce vivid emerald under UV.',
      radius: 76,
      draw(ctx, uv, age) {
        ctx.save();
        const rng = mulberry32(777);
        // Basal moss/lichen mat
        for (let i = 0; i < 18; i++) {
          const x = (rng() - 0.5) * 90;
          const y = 26 + (rng() - 0.5) * 26;
          ctx.beginPath();
          ctx.ellipse(x, y, 10 + rng() * 12, 6 + rng() * 6, rng() * Math.PI, 0, Math.PI * 2);
          ctx.fillStyle = uv ? 'rgba(42, 130, 120, 0.72)' : 'rgba(130, 146, 114, 0.75)';
          ctx.fill();
        }
        // Pixie-cup podetia stalks
        const cups = [
          { x: -34, h: 46, r: 10, tilt: -0.18 },
          { x: -16, h: 64, r: 13, tilt: -0.06 },
          { x: 4, h: 74, r: 14, tilt: 0.04 },
          { x: 24, h: 56, r: 11, tilt: 0.14 },
          { x: 38, h: 42, r: 9, tilt: 0.24 }
        ];
        for (const c of cups) {
          ctx.save();
          ctx.translate(c.x, 28);
          ctx.rotate(c.tilt);
          const g = ctx.createLinearGradient(0, 0, 0, -c.h);
          g.addColorStop(0, uv ? '#1f6368' : '#7a8a6e');
          g.addColorStop(1, uv ? '#7affc2' : '#c6d1b6');
          ctx.beginPath();
          ctx.moveTo(-3.2, 0);
          ctx.quadraticCurveTo(-2.5, -c.h * 0.6, -c.r, -c.h);
          ctx.lineTo(c.r, -c.h);
          ctx.quadraticCurveTo(2.5, -c.h * 0.6, 3.2, 0);
          ctx.closePath();
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = uv ? '#a8ffda' : '#5e6b54';
          ctx.lineWidth = 0.85;
          ctx.stroke();

          // Cup rim
          ctx.beginPath();
          ctx.ellipse(0, -c.h, c.r, c.r * 0.36, 0, 0, Math.PI * 2);
          ctx.fillStyle = uv ? '#c8ff8c' : '#9ca98a';
          ctx.fill();
          ctx.strokeStyle = uv ? '#ffffff' : '#5c6952';
          ctx.lineWidth = 0.9;
          ctx.stroke();

          // Tiny scarlet/gold spore dots on rim
          for (let d = -2; d <= 2; d++) {
            ctx.beginPath();
            ctx.arc(d * (c.r * 0.35), -c.h + Math.abs(d) * 0.4, 1.8, 0, Math.PI * 2);
            ctx.fillStyle = uv ? '#fff57a' : '#b8533b';
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      }
    }
  ];

  // Curated museum folio plates
  const PRESET_PLATES = [
    {
      id: 'plate-moon-moths',
      name: 'Plate I · Cape Kiri Moon Moths',
      title: 'NOCTURNAL LEPIDOPTERA OF CAPE KIRI',
      catalog: 'FOLIO XIV · PLATE I · 3:00 AM',
      locality: 'Cape Kiri Pine Ridge & Breakwater',
      notes: 'Collected under snow-mist lanterns. Inspect under UV lamp to reveal bioluminescent scale venation.',
      items: [
        { type: 'actias-kiriensis', x: 350, y: 215, scale: 1.24, rot: -0.04 },
        { type: 'saturnia-borealis', x: 640, y: 225, scale: 1.06, rot: 0.08 },
        { type: 'noctua-noctiluca', x: 235, y: 405, scale: 0.98, rot: -0.12 },
        { type: 'sphinx-lanterna', x: 485, y: 392, scale: 1.0, rot: 0.04 },
        { type: 'geometra-muscus', x: 725, y: 382, scale: 0.96, rot: 0.12 }
      ],
      pins: [
        { x: 350, y: 212 },
        { x: 640, y: 222 },
        { x: 235, y: 403 },
        { x: 485, y: 390 },
        { x: 725, y: 380 }
      ],
      tapes: []
    },
    {
      id: 'plate-winter-flora',
      name: 'Plate II · Coastal Winter Flora',
      title: 'HERBARIUM OF THE WINTER SEA-WALL',
      catalog: 'FOLIO XIV · PLATE II · DEC 28',
      locality: 'East Breakwater & Footbridge',
      notes: 'Pressed between cedar boards for 48 hours; linen-mounted on cotton rag.',
      items: [
        { type: 'polypodium-kiri', x: 205, y: 295, scale: 1.15, rot: -0.1 },
        { type: 'ginkgo-winteri', x: 405, y: 270, scale: 1.12, rot: 0.04 },
        { type: 'lunaria-maris', x: 585, y: 300, scale: 0.96, rot: 0.14 },
        { type: 'camellia-nivis', x: 755, y: 305, scale: 1.06, rot: -0.08 }
      ],
      pins: [],
      tapes: [
        { x: 198, y: 368, rot: 0.14, len: 52 },
        { x: 404, y: 332, rot: -0.08, len: 48 },
        { x: 580, y: 368, rot: -0.12, len: 46 },
        { x: 747, y: 365, rot: 0.18, len: 46 }
      ]
    },
    {
      id: 'plate-understory',
      name: 'Plate III · Lanternwood Understory',
      title: 'SYMBIOSIS: MOTH, LICHEN & BLOSSOM',
      catalog: 'FOLIO XIV · PLATE III · 02:30 JST',
      locality: 'Lanternwood Cedar Clearing',
      notes: 'Specimen pairing of Actias kiriensis with winter plum and glowing cup-lichen.',
      items: [
        { type: 'prunus-nocturna', x: 315, y: 265, scale: 1.2, rot: -0.05 },
        { type: 'actias-kiriensis', x: 595, y: 230, scale: 1.15, rot: 0.12 },
        { type: 'cladonia-lucens', x: 540, y: 408, scale: 1.08, rot: -0.02 },
        { type: 'geometra-muscus', x: 285, y: 430, scale: 0.92, rot: -0.16 }
      ],
      pins: [
        { x: 595, y: 227 },
        { x: 285, y: 427 }
      ],
      tapes: [
        { x: 280, y: 312, rot: -0.62, len: 52 },
        { x: 346, y: 215, rot: 0.48, len: 44 }
      ]
    },
    {
      id: 'plate-glasshouse',
      name: 'Plate IV · The 3:00 AM Study',
      title: 'EPIPHYLLUM NOCTIS & TIDE-MOTH',
      catalog: 'FOLIO XIV · PLATE IV · GLASSHOUSE',
      locality: 'Night Desk Glasshouse & Basalt Rim',
      notes: 'Night-blooming alabaster cactus paired with indigo tide-moth and sea honesty.',
      items: [
        { type: 'epiphyllum-noctis', x: 475, y: 270, scale: 1.26, rot: 0.02 },
        { type: 'lunaria-maris', x: 245, y: 310, scale: 1.1, rot: -0.14 },
        { type: 'noctua-noctiluca', x: 705, y: 235, scale: 1.05, rot: 0.16 },
        { type: 'sphinx-lanterna', x: 715, y: 382, scale: 0.94, rot: -0.1 }
      ],
      pins: [
        { x: 705, y: 232 },
        { x: 715, y: 380 }
      ],
      tapes: [
        { x: 480, y: 348, rot: 0.06, len: 56 },
        { x: 245, y: 375, rot: -0.15, len: 48 }
      ]
    }
  ];

  global.HERBARIUM_DATA = {
    SPECIMENS,
    PRESET_PLATES,
    getSpecimen(id) {
      return SPECIMENS.find((s) => s.id === id) || SPECIMENS[0];
    }
  };
})(window);
