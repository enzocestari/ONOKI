// Renderizador dual de escenarios para STREEX · Universo Abisal (Tanda 1) y Dimensión Astral (Tanda 2)
window.AbyssWorld = (() => {
  const GRID_COLS = 16;
  const GRID_ROWS = 16;

  const DEFAULT_THEME = {
    universe: "abyss",
    skyTop: "#041326",
    skyMid: "#071c36",
    skyBot: "#040d1b",
    rayColor: "rgba(34, 211, 238, 0.11)",
    floorGlow: "rgba(34, 211, 238, 0.24)",
    floorLine: "rgba(34, 211, 238, 0.70)"
  };

  const state = {
    loaded: false,
    failed: false,
    tilesetImg: null,
    tileW: 64,
    tileH: 64,
    cleanTiles: {},
    solidTiles: {},
    time: 0,
    plankton: [],
    stars: []
  };

  for (let i = 0; i < 48; i++) {
    state.plankton.push({
      x: Math.random() * 3200,
      y: Math.random() * 600,
      r: 1 + Math.random() * 2.0,
      speedY: -0.14 - Math.random() * 0.28,
      drift: Math.random() * Math.PI * 2,
      color: i % 4 === 0 ? "#e879f9" : i % 3 === 0 ? "#facc15" : "#22d3ee",
      parallax: 0.22 + Math.random() * 0.68
    });
  }

  for (let i = 0; i < 75; i++) {
    state.stars.push({
      x: Math.random() * 3600,
      y: Math.random() * 480,
      size: i % 5 === 0 ? 2.5 : 1.5,
      twinkle: Math.random() * Math.PI * 2,
      parallax: 0.08 + Math.random() * 0.35,
      color: i % 4 === 0 ? "#f0abfc" : i % 3 === 0 ? "#67e8f9" : "#fde047"
    });
  }

  function loadTileset() {
    const folders = ["", "img/", "assets/img/", "images/"];
    const baseNames = ["tileset", "Tileset", "TILESET", "escenario", "1001319007"];
    const exts = ["jpg", "JPG", "png", "PNG", "jpeg", "JPEG", "webp", "WEBP"];

    const candidates = [];
    for (const folder of folders) {
      for (const name of baseNames) {
        for (const ext of exts) {
          candidates.push(`${folder}${name}.${ext}?v=9`);
        }
      }
    }

    let pending = candidates.length;

    candidates.forEach((src) => {
      const img = new Image();
      img.onload = () => {
        if (!state.loaded && img.naturalWidth > 0) {
          state.tilesetImg = img;
          state.tileW = img.naturalWidth / GRID_COLS;
          state.tileH = img.naturalHeight / GRID_ROWS;
          state.loaded = true;
          state.failed = false;
          state.cleanTiles = {};
          state.solidTiles = {};
        }
      };
      img.onerror = () => {
        pending--;
        if (!state.loaded && pending <= 0) {
          state.failed = true;
        }
      };
      img.src = src;
    });
  }

  loadTileset();

  function trimDarkFrame(srcCanvas) {
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const sctx = srcCanvas.getContext("2d");
    try {
      const data = sctx.getImageData(0, 0, w, h).data;
      const isDark = (x, y) => {
        const p = (y * w + x) * 4;
        return data[p + 3] < 25 || (data[p] < 38 && data[p + 1] < 40 && data[p + 2] < 54);
      };

      const rowIsDark = (y) => {
        let darkCount = 0;
        for (let x = 0; x < w; x++) {
          if (isDark(x, y)) darkCount++;
        }
        return darkCount >= w * 0.85;
      };

      const colIsDark = (x, y0, y1) => {
        let darkCount = 0;
        const span = Math.max(1, y1 - y0 + 1);
        for (let y = y0; y <= y1; y++) {
          if (isDark(x, y)) darkCount++;
        }
        return darkCount >= span * 0.85;
      };

      let top = 0;
      let bottom = h - 1;
      let left = 0;
      let right = w - 1;

      while (top < bottom - 4 && rowIsDark(top)) top++;
      while (bottom > top + 4 && rowIsDark(bottom)) bottom--;
      while (left < right - 4 && colIsDark(left, top, bottom)) left++;
      while (right > left + 4 && colIsDark(right, top, bottom)) right--;

      const cw = right - left + 1;
      const ch = bottom - top + 1;
      if (cw <= 4 || ch <= 4 || (cw === w && ch === h)) return srcCanvas;

      const out = document.createElement("canvas");
      out.width = cw;
      out.height = ch;
      const octx = out.getContext("2d");
      octx.imageSmoothingEnabled = false;
      octx.drawImage(srcCanvas, left, top, cw, ch, 0, 0, cw, ch);
      return out;
    } catch (_) {
      return srcCanvas;
    }
  }

  function getTile(col, row, transparentBg = true) {
    if (!state.loaded || !state.tilesetImg) return null;
    const key = `${col}_${row}_${transparentBg ? "t" : "s"}`;
    const bucket = transparentBg ? state.cleanTiles : state.solidTiles;
    if (bucket[key]) return bucket[key];

    const sx = Math.floor(col * state.tileW + 1);
    const sy = Math.floor(row * state.tileH + 1);
    const sw = Math.max(1, Math.floor(state.tileW - 2));
    const sh = Math.max(1, Math.floor(state.tileH - 2));

    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const cctx = canvas.getContext("2d");
    cctx.imageSmoothingEnabled = false;
    cctx.drawImage(state.tilesetImg, sx, sy, sw, sh, 0, 0, sw, sh);

    if (transparentBg) {
      try {
        const imgData = cctx.getImageData(0, 0, sw, sh);
        const d = imgData.data;
        const total = sw * sh;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isDarkBg = (idx) => {
          const p = idx * 4;
          if (d[p + 3] < 25) return true;
          return d[p] < 46 && d[p + 1] < 48 && d[p + 2] < 64;
        };

        const push = (x, y) => {
          if (x < 0 || x >= sw || y < 0 || y >= sh) return;
          const idx = y * sw + x;
          if (visited[idx]) return;
          visited[idx] = 1;
          if (isDarkBg(idx)) queue[tail++] = idx;
        };

        for (let x = 0; x < sw; x++) {
          push(x, 0);
          push(x, sh - 1);
        }
        for (let y = 0; y < sh; y++) {
          push(0, y);
          push(sw - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          d[idx * 4 + 3] = 0;
          const x = idx % sw;
          const y = (idx - x) / sw;
          push(x + 1, y);
          push(x - 1, y);
          push(x, y + 1);
          push(x, y - 1);
        }

        cctx.putImageData(imgData, 0, 0);
      } catch (_) {}
    }

    const finalCanvas = trimDarkFrame(canvas);
    bucket[key] = finalCanvas;
    return finalCanvas;
  }

  function drawTile(ctx, col, row, dx, dy, dw, dh, transparentBg = true) {
    const tile = getTile(col, row, transparentBg);
    if (!tile) return false;
    ctx.drawImage(tile, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
    return true;
  }

  function drawSeaweedCluster(ctx, baseX, floorY, seed, heightScale = 1) {
    const blades = 2 + (Math.abs(seed) % 3);
    for (let b = 0; b < blades; b++) {
      const offsetX = (b - (blades - 1) * 0.5) * 6;
      const segments = 4 + (Math.abs(seed + b * 3) % 3);
      const segH = Math.round(6 * heightScale);
      const swayPhase = state.time * 2.0 + seed * 0.7 + b * 1.1;

      for (let s = 0; s < segments; s++) {
        const sway = Math.round(Math.sin(swayPhase + s * 0.65) * (1.0 + s * 0.65));
        const bx = Math.round(baseX + offsetX + sway);
        const by = Math.round(floorY - (s + 1) * segH);
        const bw = s === segments - 1 ? 2 : 3;

        ctx.fillStyle =
          s === segments - 1
            ? seed % 2 === 0
              ? "#22d3ee"
              : "#4ade80"
            : s % 2 === 0
            ? "#0d9488"
            : "#0f766e";
        ctx.fillRect(bx, by, bw, segH);
      }
    }
  }

  function drawCrystalCluster(ctx, baseX, floorY, isMagenta = false) {
    const mainCol = isMagenta ? "#d946ef" : "#06b6d4";
    const lightCol = isMagenta ? "#f5d0fe" : "#a5f3fc";
    const pulse = 0.2 + Math.sin(state.time * 3 + baseX * 0.05) * 0.07;

    ctx.save();
    ctx.fillStyle = isMagenta
      ? `rgba(217, 70, 239, ${pulse})`
      : `rgba(34, 211, 238, ${pulse})`;
    ctx.beginPath();
    ctx.arc(baseX + 8, floorY - 7, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.moveTo(baseX, floorY);
    ctx.lineTo(baseX + 3, floorY - 11);
    ctx.lineTo(baseX + 6, floorY);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(baseX + 5, floorY);
    ctx.lineTo(baseX + 9, floorY - 17);
    ctx.lineTo(baseX + 13, floorY);
    ctx.fill();

    ctx.fillStyle = lightCol;
    ctx.fillRect(baseX + 8, floorY - 13, 2, 9);

    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.moveTo(baseX + 11, floorY);
    ctx.lineTo(baseX + 14, floorY - 9);
    ctx.lineTo(baseX + 17, floorY);
    ctx.fill();
    ctx.restore();
  }

  function drawVentBubbles(ctx, ventCenterX, ventTopY, seed) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const cycle = (state.time * 0.85 + seed * 0.37 + i * 0.25) % 1;
      const by = ventTopY - 4 - cycle * 44;
      const bx = ventCenterX + Math.sin(cycle * 7 + i) * 4;
      const alpha = (1 - cycle) * 0.55;
      ctx.strokeStyle = `rgba(186, 230, 253, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, 1.5 + (i % 2), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== UNIVERSO 2: DIMENSIÓN ASTRAL (TANDA 2) ====================
  function drawAstralObelisk(ctx, baseX, floorY, seed, lineCol) {
    const h = 48 + (Math.abs(seed * 19) % 3) * 18;
    const floatY = Math.sin(state.time * 2.4 + seed) * 4;
    ctx.save();

    // Base rúnica
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(baseX, floorY - 10, 28, 10);
    ctx.fillStyle = lineCol;
    ctx.fillRect(baseX + 4, floorY - 12, 20, 2);

    // Monolito flotante
    const topY = floorY - 18 - h + floatY;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(baseX + 14, topY);
    ctx.lineTo(baseX + 24, topY + 14);
    ctx.lineTo(baseX + 21, topY + h);
    ctx.lineTo(baseX + 7, topY + h);
    ctx.lineTo(baseX + 4, topY + 14);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Núcleo energético interno
    const pulse = 0.5 + Math.sin(state.time * 4 + seed) * 0.35;
    ctx.fillStyle = lineCol;
    ctx.globalAlpha = pulse;
    ctx.fillRect(baseX + 12, topY + 14, 4, h - 22);
    ctx.restore();
  }

  function drawAstralBackground(ctx, cameraX, viewW, viewH, floorY, t) {
    state.time += 0.016;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    bgGrad.addColorStop(0, t.skyTop || "#120424");
    bgGrad.addColorStop(0.55, t.skyMid || "#22093f");
    bgGrad.addColorStop(1, t.skyBot || "#090214");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Nebulosas cósmicas en el cielo
    const nebA = ctx.createRadialGradient(viewW * 0.28, floorY * 0.28, 15, viewW * 0.28, floorY * 0.28, 220);
    nebA.addColorStop(0, t.nebulaA || "rgba(168, 85, 247, 0.24)");
    nebA.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = nebA;
    ctx.fillRect(0, 0, viewW, floorY);

    const nebB = ctx.createRadialGradient(viewW * 0.76, floorY * 0.34, 15, viewW * 0.76, floorY * 0.34, 240);
    nebB.addColorStop(0, t.nebulaB || "rgba(56, 189, 248, 0.18)");
    nebB.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = nebB;
    ctx.fillRect(0, 0, viewW, floorY);

    // Estrellas parpadeantes
    for (const s of state.stars) {
      s.twinkle += 0.04;
      const sx = (((s.x - cameraX * s.parallax) % viewW) + viewW) % viewW;
      ctx.globalAlpha = 0.35 + Math.sin(s.twinkle) * 0.35;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(sx), Math.round(s.y), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Grietas dimensionales verticales (en lugar de rayos de agua)
    for (let i = 0; i < 4; i++) {
      const rx = (((i * 460 - cameraX * 0.15) % (viewW + 460)) + (viewW + 460)) % (viewW + 460) - 200;
      const ry = 55 + (i % 2) * 45;
      const rh = 110 + (i % 3) * 24;
      const pulse = 0.45 + Math.sin(state.time * 2.5 + i) * 0.2;

      ctx.strokeStyle = t.floorLine || "#d8b4fe";
      ctx.globalAlpha = pulse * 0.55;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rx, ry + rh * 0.5, 14 + Math.sin(state.time * 3 + i) * 3, rh * 0.5, 0.15, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = t.rayColor || "rgba(192, 132, 252, 0.14)";
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Islas y monolitos flotantes lejanos (Parallax)
    const farSpan = 480;
    const farStart = Math.floor((cameraX * 0.22) / farSpan) - 1;
    const farEnd = farStart + Math.ceil(viewW / farSpan) + 3;

    for (let idx = farStart; idx <= farEnd; idx++) {
      const sx = idx * farSpan - cameraX * 0.22;
      const floatOffset = Math.sin(state.time * 1.4 + idx) * 6;
      const islY = floorY - 155 - (Math.abs(idx * 37) % 3) * 28 + floatOffset;

      // Isla invertida flotante
      ctx.fillStyle = "rgba(18, 12, 42, 0.88)";
      ctx.beginPath();
      ctx.moveTo(sx + 40, islY);
      ctx.lineTo(sx + 170, islY);
      ctx.lineTo(sx + 135, islY + 46);
      ctx.lineTo(sx + 98, islY + 72);
      ctx.lineTo(sx + 62, islY + 42);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = t.floorLine || "#c084fc";
      ctx.fillRect(sx + 42, islY, 126, 2);

      // Agujas de cristal sobre la isla lejana
      ctx.fillStyle = "rgba(30, 20, 68, 0.9)";
      ctx.fillRect(sx + 76, islY - 44, 14, 44);
      ctx.fillRect(sx + 104, islY - 62, 18, 62);
    }

    // Fragmentos de energía astral ascendentes
    for (const p of state.plankton) {
      p.y += p.speedY * 1.15;
      p.drift += 0.03;
      if (p.y < 10) p.y = floorY - 12;

      const screenX = (((p.x - cameraX * p.parallax) % viewW) + viewW) % viewW;
      const screenY = p.y + Math.sin(p.drift) * 5;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.45 + Math.sin(p.drift * 1.5) * 0.25;
      ctx.fillRect(Math.round(screenX), Math.round(screenY), 3, 3);
    }
    ctx.restore();
  }

  function drawAstralGroundAndDecor(ctx, cameraX, viewW, viewH, floorY, t, bossGateX) {
    const tileSize = 46;
    const startCol = Math.floor(cameraX / tileSize) - 1;
    const endCol = startCol + Math.ceil(viewW / tileSize) + 3;
    const lineCol = t.floorLine || "#d8b4fe";

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Decoración dimensional por sector
    const sectorSize = 440;
    const startSec = Math.floor((cameraX - 120) / sectorSize);
    const endSec = Math.floor((cameraX + viewW + 120) / sectorSize);

    for (let sec = startSec; sec <= endSec; sec++) {
      if (sec < 0) continue;
      const baseX = sec * sectorSize - cameraX;
      drawAstralObelisk(ctx, baseX + 75, floorY, sec * 7 + 1, lineCol);
      drawCrystalCluster(ctx, baseX + 195, floorY, sec % 2 === 0);
      drawCrystalCluster(ctx, baseX + 335, floorY, sec % 2 === 1);
    }

    // Portal dimensional al Jefe
    const gateScreenX = (typeof bossGateX === "number" ? bossGateX : viewW * 6) - cameraX;
    if (gateScreenX > -80 && gateScreenX < viewW + 80) {
      const pulse = 0.55 + Math.sin(state.time * 6) * 0.25;
      ctx.fillStyle = `rgba(217, 70, 239, ${pulse * 0.26})`;
      ctx.fillRect(gateScreenX - 22, 0, 44, floorY);
      ctx.fillStyle = `rgba(240, 171, 252, ${pulse})`;
      ctx.fillRect(gateScreenX - 3, 0, 6, floorY);
    }

    // Resplandor sobre el suelo de obsidiana
    const glowGrad = ctx.createLinearGradient(0, floorY - 14, 0, floorY + 4);
    glowGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    glowGrad.addColorStop(1, t.floorGlow || "rgba(192, 132, 252, 0.30)");
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, floorY - 14, viewW, 18);

    // Suelo de obsidiana astral con vetas energéticas
    ctx.fillStyle = "#0b0719";
    ctx.fillRect(0, floorY, viewW, viewH - floorY);

    for (let c = startCol; c <= endCol; c++) {
      const dx = Math.round(c * tileSize - cameraX);
      ctx.fillStyle = c % 2 === 0 ? "#160e30" : "#110a26";
      ctx.fillRect(dx + 1, floorY + 2, tileSize - 2, tileSize - 4);

      // Runas incrustadas en los bloques del suelo
      ctx.fillStyle = lineCol;
      ctx.globalAlpha = 0.35;
      if (Math.abs(c) % 3 === 0) {
        ctx.fillRect(dx + 14, floorY + 14, 18, 3);
        ctx.fillRect(dx + 21, floorY + 10, 4, 12);
      } else {
        ctx.fillRect(dx + 10, floorY + 20, 12, 2);
      }
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = lineCol;
    ctx.fillRect(0, floorY, viewW, 3);
    ctx.restore();
  }

  function drawAstralPlatforms(ctx, platforms, cameraX, viewW, t) {
    if (!Array.isArray(platforms)) return;
    const lineCol = t.floorLine || "#d8b4fe";

    ctx.save();
    platforms.forEach((p, index) => {
      const screenX = Math.round(p.x - cameraX);
      if (screenX + p.width < -40 || screenX > viewW + 40) return;

      const hover = Math.sin(state.time * 2.5 + index) * 1.5;
      const py = Math.round(p.y + hover);

      // Aura inferior
      const aura = ctx.createLinearGradient(0, py, 0, py + 22);
      aura.addColorStop(0, t.floorGlow || "rgba(192, 132, 252, 0.30)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(screenX + 4, py + 6, p.width - 8, 18);

      // Cuerpo de piedra astral flotante
      ctx.fillStyle = "#170f33";
      ctx.beginPath();
      ctx.moveTo(screenX, py);
      ctx.lineTo(screenX + p.width, py);
      ctx.lineTo(screenX + p.width - 10, py + 16);
      ctx.lineTo(screenX + 10, py + 16);
      ctx.closePath();
      ctx.fill();

      // Borde superior luminoso
      ctx.fillStyle = lineCol;
      ctx.fillRect(screenX, py, p.width, 3);
    });
    ctx.restore();
  }

  // ==================== UNIVERSO 1: OCÉANO ABISAL (TANDA 1) ====================
  function drawParallaxBackground(ctx, cameraX, viewW, viewH, floorY, bubbles, theme) {
    const t = theme || DEFAULT_THEME;
    state.time += 0.016;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    bgGrad.addColorStop(0, t.skyTop || DEFAULT_THEME.skyTop);
    bgGrad.addColorStop(0.52, t.skyMid || DEFAULT_THEME.skyMid);
    bgGrad.addColorStop(1, t.skyBot || DEFAULT_THEME.skyBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    const ceilSpan = 160;
    const ceilStart = Math.floor((cameraX * 0.16) / ceilSpan) - 1;
    const ceilEnd = ceilStart + Math.ceil(viewW / ceilSpan) + 3;
    ctx.fillStyle = "rgba(3, 11, 24, 0.72)";
    for (let c = ceilStart; c <= ceilEnd; c++) {
      const cx = c * ceilSpan - cameraX * 0.16;
      const drop1 = 18 + (Math.abs(c * 31) % 3) * 8;
      const drop2 = 12 + (Math.abs(c * 19) % 3) * 7;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx + ceilSpan, 0);
      ctx.lineTo(cx + ceilSpan * 0.82, drop2);
      ctx.lineTo(cx + ceilSpan * 0.64, 6);
      ctx.lineTo(cx + ceilSpan * 0.42, drop1);
      ctx.lineTo(cx + ceilSpan * 0.18, 5);
      ctx.closePath();
      ctx.fill();
    }

    for (let i = 0; i < 6; i++) {
      const baseX =
        (((i * 340 - cameraX * 0.12) % (viewW + 420)) + (viewW + 420)) % (viewW + 420) - 210;
      const sway = Math.sin(state.time * 0.7 + i * 1.4) * 26;
      const rayGrad = ctx.createLinearGradient(baseX, 0, baseX + 90, floorY);
      rayGrad.addColorStop(0, t.rayColor || DEFAULT_THEME.rayColor);
      rayGrad.addColorStop(0.65, "rgba(56, 189, 248, 0.03)");
      rayGrad.addColorStop(1, "rgba(56, 189, 248, 0)");

      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(baseX - 35, 0);
      ctx.lineTo(baseX + 55, 0);
      ctx.lineTo(baseX + 185 + sway, floorY);
      ctx.lineTo(baseX + 25 + sway, floorY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = t.rayColor || "rgba(103, 232, 249, 0.1)";
      ctx.fillRect(baseX + 45 + sway, floorY - 2, 110, 3);
    }

    const farSpan = 460;
    const farStart = Math.floor((cameraX * 0.2) / farSpan) - 1;
    const farEnd = farStart + Math.ceil(viewW / farSpan) + 3;

    for (let idx = farStart; idx <= farEnd; idx++) {
      const sx = idx * farSpan - cameraX * 0.2;
      const h1 = 142 + (Math.abs(idx * 73) % 5) * 24;
      const h2 = 102 + (Math.abs(idx * 41) % 4) * 20;

      ctx.fillStyle = "rgba(8, 28, 54, 0.82)";
      ctx.beginPath();
      ctx.moveTo(sx, floorY);
      ctx.lineTo(sx, floorY - h1);
      ctx.lineTo(sx + 105, floorY - h1 - 30);
      ctx.lineTo(sx + 200, floorY - h2);
      ctx.lineTo(sx + 330, floorY - h2 - 36);
      ctx.lineTo(sx + farSpan, floorY - h1 * 0.8);
      ctx.lineTo(sx + farSpan, floorY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = idx % 2 === 0 ? "rgba(34, 211, 238, 0.24)" : "rgba(217, 70, 239, 0.22)";
      ctx.fillRect(sx + 118, floorY - h1 + 20, 16, 4);
      ctx.fillRect(sx + 142, floorY - h1 + 20, 10, 4);
      ctx.fillRect(sx + 312, floorY - h2 + 16, 14, 4);
    }

    const midSpan = 380;
    const midStart = Math.floor((cameraX * 0.44) / midSpan) - 1;
    const midEnd = midStart + Math.ceil(viewW / midSpan) + 3;

    for (let idx = midStart; idx <= midEnd; idx++) {
      const sx = idx * midSpan - cameraX * 0.44;
      const colH = 190 + (Math.abs(idx * 29) % 3) * 38;
      const topY = floorY - colH;

      ctx.fillStyle = "rgba(11, 34, 64, 0.62)";
      ctx.fillRect(sx + 48, topY, 56, colH);
      ctx.fillStyle = "rgba(15, 48, 86, 0.72)";
      ctx.fillRect(sx + 42, topY, 68, 12);

      ctx.fillStyle = idx % 2 === 0 ? "rgba(34, 211, 238, 0.18)" : "rgba(232, 121, 249, 0.16)";
      ctx.fillRect(sx + 74, topY + 24, 4, colH - 44);

      if (state.loaded) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        for (let y = topY + 12; y < floorY - 28; y += 44) {
          drawTile(ctx, 4, 14, sx + 52, y, 44, 44, false);
        }
        drawTile(ctx, 8, 9, sx + 52, topY + 46, 44, 44, true);
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = 0.32;
      drawSeaweedCluster(ctx, sx + 225, floorY, idx * 17, 1.5);
      ctx.restore();
    }

    for (const p of state.plankton) {
      p.y += p.speedY;
      p.drift += 0.025;
      if (p.y < 10) p.y = floorY - 12;

      const screenX = (((p.x - cameraX * p.parallax) % viewW) + viewW) % viewW;
      const screenY = p.y + Math.sin(p.drift) * 4;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.35 + Math.sin(p.drift * 1.5) * 0.2;
      ctx.beginPath();
      ctx.arc(screenX, screenY, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (Array.isArray(bubbles)) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(186, 230, 253, 0.38)";
      ctx.lineWidth = 1;
      for (const b of bubbles) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawGroundAndDecor(ctx, cameraX, viewW, viewH, floorY, theme, bossGateX) {
    const t = theme || DEFAULT_THEME;
    const tileSize = 46;
    const startCol = Math.floor(cameraX / tileSize) - 1;
    const endCol = startCol + Math.ceil(viewW / tileSize) + 3;
    const rowsNeeded = Math.max(2, Math.ceil((viewH - floorY) / tileSize) + 1);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const sectorSize = 440;
    const startSec = Math.floor((cameraX - 120) / sectorSize);
    const endSec = Math.floor((cameraX + viewW + 120) / sectorSize);

    for (let sec = startSec; sec <= endSec; sec++) {
      if (sec < 0) continue;
      const baseX = sec * sectorSize - cameraX;
      const pattern = sec % 4;

      drawSeaweedCluster(ctx, baseX + 42, floorY, sec * 11 + 1, 1.0);
      drawSeaweedCluster(ctx, baseX + 252, floorY, sec * 11 + 5, 0.88);
      drawSeaweedCluster(ctx, baseX + 402, floorY, sec * 11 + 9, 1.1);
      drawCrystalCluster(ctx, baseX + 190, floorY, sec % 2 === 1);

      if (state.loaded) {
        if (pattern === 0) {
          drawTile(ctx, 11, 10, baseX + 82, floorY - 92, 46, 46, true);
          drawTile(ctx, 11, 11, baseX + 82, floorY - 46, 46, 46, true);
          drawTile(ctx, 13, 13, baseX + 132, floorY - 40, 40, 40, true);
          drawTile(ctx, 4, 13, baseX + 305, floorY - 38, 38, 38, true);
          drawTile(ctx, 7, 13, baseX + 345, floorY - 40, 40, 40, true);
        } else if (pattern === 1) {
          drawTile(ctx, 0, 12, baseX + 94, floorY - 92, 46, 46, true);
          drawTile(ctx, 0, 13, baseX + 94, floorY - 46, 46, 46, true);
          drawTile(ctx, 8, 10, baseX + 278, floorY - 40, 40, 40, true);
          drawVentBubbles(ctx, baseX + 298, floorY - 40, sec);
          drawTile(ctx, 5, 13, baseX + 322, floorY - 38, 38, 38, true);
        } else if (pattern === 2) {
          drawTile(ctx, 1, 12, baseX + 96, floorY - 92, 46, 46, true);
          drawTile(ctx, 1, 13, baseX + 96, floorY - 46, 46, 46, true);
          drawTile(ctx, 13, 13, baseX + 146, floorY - 40, 40, 40, true);
          drawTile(ctx, 4, 13, baseX + 296, floorY - 38, 38, 38, true);
          drawTile(ctx, 12, 13, baseX + 338, floorY - 40, 40, 40, true);
        } else {
          drawTile(ctx, 12, 10, baseX + 100, floorY - 92, 46, 46, true);
          drawTile(ctx, 12, 11, baseX + 100, floorY - 46, 46, 46, true);
          drawTile(ctx, 8, 10, baseX + 286, floorY - 40, 40, 40, true);
          drawVentBubbles(ctx, baseX + 306, floorY - 40, sec + 2);
          drawTile(ctx, 6, 13, baseX + 330, floorY - 38, 38, 38, true);
        }
      }
    }

    const gateScreenX = (typeof bossGateX === "number" ? bossGateX : viewW * 6) - cameraX;
    if (gateScreenX > -80 && gateScreenX < viewW + 80) {
      const pulse = 0.45 + Math.sin(state.time * 5) * 0.25;
      ctx.fillStyle = `rgba(244, 63, 94, ${pulse * 0.22})`;
      ctx.fillRect(gateScreenX - 18, 0, 36, floorY);
      ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
      ctx.fillRect(gateScreenX - 2, 0, 4, floorY);
    }

    const glowGrad = ctx.createLinearGradient(0, floorY - 12, 0, floorY + 4);
    glowGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    glowGrad.addColorStop(1, t.floorGlow || DEFAULT_THEME.floorGlow);
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, floorY - 12, viewW, 16);

    if (state.loaded) {
      for (let c = startCol; c <= endCol; c++) {
        const dx = Math.round(c * tileSize - cameraX);
        const nextDx = Math.round((c + 1) * tileSize - cameraX);
        const dw = Math.max(1, nextDx - dx);

        const topCol = ((c % 2) + 2) % 2 === 0 ? 6 : 7;
        drawTile(ctx, topCol, 1, dx, floorY, dw, tileSize, false);

        for (let r = 1; r < rowsNeeded; r++) {
          const dy = Math.round(floorY + r * tileSize);
          const nextDy = Math.round(floorY + (r + 1) * tileSize);
          const dh = Math.max(1, nextDy - dy);
          const rockCol = (((c + r) % 2) + 2) % 2 === 0 ? 6 : 7;
          drawTile(ctx, rockCol, 2, dx, dy, dw, dh, false);
        }
      }
    } else {
      ctx.fillStyle = "#0b2545";
      ctx.fillRect(0, floorY, viewW, viewH - floorY);
      ctx.fillStyle = "#081b34";
      ctx.fillRect(0, floorY + tileSize, viewW, Math.max(0, viewH - floorY - tileSize));
    }

    const depthGrad = ctx.createLinearGradient(0, floorY + tileSize * 0.5, 0, viewH);
    depthGrad.addColorStop(0, "rgba(2, 8, 18, 0)");
    depthGrad.addColorStop(1, "rgba(2, 8, 18, 0.55)");
    ctx.fillStyle = depthGrad;
    ctx.fillRect(0, floorY + tileSize * 0.5, viewW, viewH - floorY);

    ctx.fillStyle = t.floorLine || DEFAULT_THEME.floorLine;
    ctx.fillRect(0, floorY, viewW, 2);

    ctx.restore();
  }

  function drawPlatforms(ctx, platforms, cameraX, viewW) {
    if (!Array.isArray(platforms)) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    platforms.forEach((p, index) => {
      const screenX = Math.round(p.x - cameraX);
      if (screenX + p.width < -40 || screenX > viewW + 40) return;

      const style = index % 3 === 0 ? "cyan" : index % 3 === 1 ? "magenta" : "hazard";
      const segW = 42;
      const drawH = 34;
      const count = Math.max(1, Math.ceil(p.width / segW));

      const auraColor =
        style === "magenta"
          ? "rgba(217, 70, 239, 0.24)"
          : style === "hazard"
          ? "rgba(251, 191, 36, 0.22)"
          : "rgba(34, 211, 238, 0.26)";

      const aura = ctx.createLinearGradient(0, p.y, 0, p.y + 20);
      aura.addColorStop(0, auraColor);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(screenX + 4, p.y + 4, p.width - 8, 18);

      if (state.loaded) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(screenX, p.y - 3, p.width, drawH + 6);
        ctx.clip();

        for (let i = 0; i < count; i++) {
          const dx = Math.round(screenX + i * segW);
          const nextDx = Math.round(screenX + (i + 1) * segW);
          const dw = Math.max(1, nextDx - dx);

          if (style === "hazard") {
            const tileCol = i % 2 === 0 ? 10 : 11;
            drawTile(ctx, tileCol, 6, dx, p.y - 2, dw, drawH, true);
          } else {
            const tileCol = i % 2 === 0 ? 6 : 7;
            drawTile(ctx, tileCol, 6, dx, p.y - 2, dw, drawH, true);
          }
        }
        ctx.restore();

        if (style === "magenta") {
          ctx.fillStyle = "rgba(232, 121, 249, 0.78)";
          ctx.fillRect(screenX + 2, p.y, p.width - 4, 2);
        }

        if (p.width >= 100) {
          drawTile(ctx, 13, 13, screenX + p.width - 32, p.y - 22, 22, 22, true);
          if (index % 2 === 0) {
            drawSeaweedCluster(ctx, screenX + 18, p.y, index * 7, 0.72);
          }
        }
      } else {
        ctx.fillStyle = "#164e63";
        ctx.fillRect(screenX, p.y, p.width, p.height);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(screenX, p.y, p.width, 3);
      }
    });

    ctx.restore();
  }

  function render(ctx, cameraX, viewW, viewH, floorY, platforms, bubbles, theme, bossGateX) {
    const t = theme || DEFAULT_THEME;
    if (t.universe === "astral") {
      drawAstralBackground(ctx, cameraX, viewW, viewH, floorY, t);
      drawAstralGroundAndDecor(ctx, cameraX, viewW, viewH, floorY, t, bossGateX);
      drawAstralPlatforms(ctx, platforms, cameraX, viewW, t);
      return;
    }

    drawParallaxBackground(ctx, cameraX, viewW, viewH, floorY, bubbles, t);
    drawGroundAndDecor(ctx, cameraX, viewW, viewH, floorY, t, bossGateX);
    drawPlatforms(ctx, platforms, cameraX, viewW);
  }

  return { render };
})();
