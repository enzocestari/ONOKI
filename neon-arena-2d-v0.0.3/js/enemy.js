// js/enemy.js — Sistema de enemigos, renderizado HD en assets/img/, animaciones y jefes

const ENEMY_SPRITE_SPECS = {
  crab: {
    sources: ["assets/img/crab.png", "assets/img/astral_crab.png"],
    nativeFacing: -1,
    drawW: 64,
    drawH: 54,
    anchorBottom: true,
    auraColor: "rgba(56, 189, 248, 0.28)"
  },
  astral_crab: {
    sources: ["assets/img/astral_crab.png"],
    nativeFacing: -1,
    drawW: 64,
    drawH: 54,
    anchorBottom: true,
    auraColor: "rgba(192, 132, 252, 0.34)"
  },
  jelly: {
    sources: ["assets/img/jelly.png", "assets/img/astral_jelly.png"],
    nativeFacing: -1,
    drawW: 54,
    drawH: 60,
    anchorBottom: false,
    auraColor: "rgba(232, 121, 249, 0.30)"
  },
  jellyfish: {
    sources: ["assets/img/jelly.png", "assets/img/astral_jelly.png"],
    nativeFacing: -1,
    drawW: 54,
    drawH: 60,
    anchorBottom: false,
    auraColor: "rgba(232, 121, 249, 0.30)"
  },
  puffer: {
    sources: ["assets/img/puffer.png", "assets/img/astral_puffer.png"],
    nativeFacing: -1,
    drawW: 58,
    drawH: 58,
    anchorBottom: false,
    auraColor: "rgba(250, 204, 21, 0.28)"
  },
  eel: {
    sources: ["assets/img/eel.png", "assets/img/astral_eel.png"],
    nativeFacing: -1,
    drawW: 74,
    drawH: 50,
    anchorBottom: false,
    auraColor: "rgba(34, 211, 238, 0.30)"
  },
  angler: {
    sources: ["assets/img/eel.png", "assets/img/astral_eel.png"],
    nativeFacing: -1,
    drawW: 74,
    drawH: 50,
    anchorBottom: false,
    auraColor: "rgba(34, 211, 238, 0.30)"
  }
};

const ENEMY_SPRITE_CACHE = {};

function loadSpriteWithFallbacks(key, spec) {
  const entry = { img: null, loaded: false, failed: false, spec };
  const sources = Array.isArray(spec.sources) ? spec.sources : [spec.src];
  let idx = 0;

  function tryNext() {
    if (idx >= sources.length) {
      entry.failed = true;
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0) {
        entry.img = img;
        entry.loaded = true;
      } else {
        idx++;
        tryNext();
      }
    };
    img.onerror = () => {
      idx++;
      tryNext();
    };
    img.src = sources[idx];
  }

  tryNext();
  ENEMY_SPRITE_CACHE[key] = entry;
}

function preloadEnemySprites() {
  Object.entries(ENEMY_SPRITE_SPECS).forEach(([key, spec]) => {
    if (!ENEMY_SPRITE_CACHE[key]) {
      loadSpriteWithFallbacks(key, spec);
    }
  });
}

preloadEnemySprites();

const ENEMY_CATALOG = {
  crab: {
    id: "crab",
    name: "Cangrejo Acorazado",
    ai: "ground_patrol",
    radius: 22,
    maxHp: 55,
    speed: 115,
    damage: 12,
    xp: 18,
    gold: 10,
    energyDrop: 12,
    color: "#38bdf8",
    glowColor: "rgba(56, 189, 248, 0.55)",
    isBoss: false
  },
  astral_crab: {
    id: "astral_crab",
    name: "Cangrejo Astral",
    ai: "ground_patrol",
    radius: 23,
    maxHp: 85,
    speed: 130,
    damage: 18,
    xp: 28,
    gold: 16,
    energyDrop: 15,
    color: "#c084fc",
    glowColor: "rgba(192, 132, 252, 0.6)",
    isBoss: false
  },
  jelly: {
    id: "jelly",
    name: "Medusa Voltaica",
    ai: "float_wave",
    radius: 20,
    maxHp: 42,
    speed: 95,
    damage: 15,
    xp: 22,
    gold: 13,
    energyDrop: 16,
    color: "#e879f9",
    glowColor: "rgba(232, 121, 249, 0.6)",
    isBoss: false
  },
  jellyfish: {
    id: "jellyfish",
    name: "Medusa Voltaica",
    ai: "float_wave",
    radius: 20,
    maxHp: 42,
    speed: 95,
    damage: 15,
    xp: 22,
    gold: 13,
    energyDrop: 16,
    color: "#e879f9",
    glowColor: "rgba(232, 121, 249, 0.6)",
    isBoss: false
  },
  puffer: {
    id: "puffer",
    name: "Pez Globo Tóxico",
    ai: "expand_burst",
    radius: 24,
    maxHp: 75,
    speed: 85,
    damage: 20,
    xp: 30,
    gold: 18,
    energyDrop: 20,
    color: "#facc15",
    glowColor: "rgba(250, 204, 21, 0.55)",
    isBoss: false
  },
  eel: {
    id: "eel",
    name: "Anguila Eléctrica",
    ai: "hunter_dash",
    radius: 23,
    maxHp: 85,
    speed: 165,
    damage: 22,
    xp: 38,
    gold: 24,
    energyDrop: 22,
    color: "#22d3ee",
    glowColor: "rgba(34, 211, 238, 0.6)",
    isBoss: false
  },
  angler: {
    id: "angler",
    name: "Cazador Abisal",
    ai: "hunter_dash",
    radius: 23,
    maxHp: 85,
    speed: 165,
    damage: 22,
    xp: 38,
    gold: 24,
    energyDrop: 22,
    color: "#22d3ee",
    glowColor: "rgba(34, 211, 238, 0.6)",
    isBoss: false
  },
  cyber_shark: {
    id: "cyber_shark",
    name: "Tiburón Cibernético",
    ai: "hunter_dash",
    radius: 30,
    maxHp: 150,
    speed: 205,
    damage: 30,
    xp: 65,
    gold: 42,
    energyDrop: 30,
    color: "#ff2a85",
    glowColor: "rgba(255, 42, 133, 0.65)",
    isBoss: false
  },
  king_crab_boss: {
    id: "king_crab_boss",
    name: "REY TENAZA NEÓN",
    ai: "boss_pattern",
    radius: 52,
    maxHp: 650,
    speed: 130,
    damage: 32,
    xp: 240,
    gold: 180,
    energyDrop: 60,
    color: "#ff7b00",
    glowColor: "rgba(255, 123, 0, 0.75)",
    isBoss: true
  },
  volt_leviathan_boss: {
    id: "volt_leviathan_boss",
    name: "LEVIATÁN VOLTAICO",
    ai: "boss_pattern",
    radius: 58,
    maxHp: 1250,
    speed: 155,
    damage: 42,
    xp: 480,
    gold: 350,
    energyDrop: 80,
    color: "#38bdf8",
    glowColor: "rgba(56, 189, 248, 0.8)",
    isBoss: true
  },
  abyss_omega_boss: {
    id: "abyss_omega_boss",
    name: "OMEGA MEGALODÓN",
    ai: "boss_pattern",
    radius: 66,
    maxHp: 2400,
    speed: 185,
    damage: 55,
    xp: 950,
    gold: 750,
    energyDrop: 100,
    color: "#ff2a85",
    glowColor: "rgba(255, 42, 133, 0.85)",
    isBoss: true
  }
};

const EnemyRenderer = {
  preloadAll: preloadEnemySprites,

  drawHealthBar(ctx, cx, topY, hp, maxHp, isBoss = false) {
    if (!isBoss && hp >= maxHp) return;
    const barW = isBoss ? 114 : 40;
    const barH = isBoss ? 8 : 4.5;
    const barX = cx - barW * 0.5;
    const barY = topY - (isBoss ? 14 : 10);
    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));

    ctx.save();
    ctx.fillStyle = "rgba(2, 10, 24, 0.88)";
    ctx.beginPath();
    ctx.roundRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3, 3);
    ctx.fill();

    ctx.fillStyle = isBoss ? "#f43f5e" : "#22d3ee";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * ratio, barH, 2);
    ctx.fill();
    ctx.restore();
  },

  drawFallbackVector(ctx, e, cx, cy, halfW, halfH, phase, isHit) {
    const kind = e.type || e.kind || "crab";
    const facing = e.facing || -1;

    ctx.save();
    ctx.translate(cx, cy);

    if (kind === "jelly" || kind === "jellyfish") {
      // Campana bioluminiscente translúcida
      const bellGrad = ctx.createRadialGradient(0, -6, 2, 0, -4, halfW);
      bellGrad.addColorStop(0, isHit ? "#ffffff" : "#f5d0fe");
      bellGrad.addColorStop(0.55, isHit ? "#e0f2fe" : "#c026d3");
      bellGrad.addColorStop(1, "rgba(112, 26, 117, 0.85)");

      ctx.fillStyle = bellGrad;
      ctx.strokeStyle = "#f0abfc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -3, halfW * 0.92, Math.PI, 0, false);
      ctx.quadraticCurveTo(0, 3, -halfW * 0.92, -3);
      ctx.fill();
      ctx.stroke();

      // Núcleo brillante
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, -8, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Tentáculos ondulantes
      for (let i = -2; i <= 2; i++) {
        const wave = Math.sin(phase * 1.4 + i * 1.1) * 5;
        ctx.beginPath();
        ctx.moveTo(i * 5, 0);
        ctx.quadraticCurveTo(i * 5 + wave, 10, i * 5 - wave, 20);
        ctx.strokeStyle = i % 2 === 0 ? "#22d3ee" : "#e879f9";
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    } else if (kind === "puffer") {
      const puffScale = e.inflateTimer > 0 ? 1.25 : 1;
      ctx.scale(puffScale, puffScale);

      // Espinas radiales
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      for (let s = 0; s < 10; s++) {
        const ang = (s * Math.PI * 2) / 10 + phase * 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (halfW * 0.8), Math.sin(ang) * (halfH * 0.8));
        ctx.lineTo(Math.cos(ang) * (halfW + 6), Math.sin(ang) * (halfH + 6));
        ctx.stroke();
      }

      const bodyGrad = ctx.createRadialGradient(-4, -4, 3, 0, 0, halfW);
      bodyGrad.addColorStop(0, isHit ? "#ffffff" : "#fef08a");
      bodyGrad.addColorStop(0.65, isHit ? "#fef9c3" : "#eab308");
      bodyGrad.addColorStop(1, "#854d0e");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(0, 0, halfW * 0.92, 0, Math.PI * 2);
      ctx.fill();

      // Ojo cibernético
      ctx.fillStyle = "#090d16";
      ctx.beginPath();
      ctx.arc(facing * 6, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.arc(facing * 7, -5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "eel" || kind === "angler") {
      ctx.scale(facing, 1);
      const wave = Math.sin(phase * 2.2) * 5;

      // Cuerpo serpentino eléctrico
      ctx.strokeStyle = isHit ? "#ffffff" : "#0284c7";
      ctx.lineWidth = 13;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-halfW * 1.15, wave);
      ctx.quadraticCurveTo(-halfW * 0.3, -wave, halfW * 0.85, 0);
      ctx.stroke();

      // Línea de energía dorsal
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-halfW * 1.05, wave - 2);
      ctx.quadraticCurveTo(-halfW * 0.3, -wave - 2, halfW * 0.7, -2);
      ctx.stroke();

      // Ojo brillante
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(halfW * 0.65, -2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cangrejo blindado de respaldo
      const clawLift = Math.sin(phase * 1.6) * 4;
      ctx.fillStyle = isHit ? "#ffffff" : "#1e3a8a";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.arc(-halfW * 1.0, -6 + clawLift, halfW * 0.34, 0, Math.PI * 2);
      ctx.arc(halfW * 1.0, -6 - clawLift, halfW * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 2, halfW * 1.05, halfH * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(-8, -4, 5, 4);
      ctx.fillRect(3, -4, 5, 4);
    }

    ctx.restore();
  },

  drawEnemy(ctx, e, camOffset = 0) {
    if (!e) return;
    const kind = e.type || e.kind || "crab";
    const w = e.width || (e.radius ? e.radius * 2 : 42);
    const h = e.height || (e.radius ? e.radius * 2 : 34);
    const left = typeof e.width === "number" ? e.x - camOffset : e.x - w * 0.5 - camOffset;
    const top = typeof e.height === "number" ? e.y : e.y - h * 0.5;
    const cx = left + w * 0.5;
    const cy = top + h * 0.5;

    const phase = e.phase || e.animTime || 0;
    const isHit = (e.hitFlash || 0) > 0 || (e.hitFlashTimer || 0) > 0;
    const facing = e.facing || -1;

    const spriteEntry = ENEMY_SPRITE_CACHE[kind];

    if (spriteEntry && spriteEntry.loaded && !spriteEntry.failed && spriteEntry.img) {
      const spec = spriteEntry.spec;
      let scaleX = facing === spec.nativeFacing ? 1 : -1;
      let scaleY = 1;
      let bobY = 0;

      if (kind === "crab" || kind === "astral_crab") {
        bobY = Math.abs(Math.sin(phase * 1.8)) * -2.2;
        scaleY = 1 + Math.sin(phase * 3.6) * 0.035;

        // Sombra de contacto en el piso para que el cangrejo quede asentado
        ctx.save();
        ctx.fillStyle = "rgba(2, 8, 20, 0.55)";
        ctx.beginPath();
        ctx.ellipse(cx, top + h + 1, spec.drawW * 0.36, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (kind === "jelly" || kind === "jellyfish") {
        scaleX *= 1 + Math.sin(phase * 1.6) * 0.07;
        scaleY = 1 - Math.sin(phase * 1.6) * 0.07;
      } else if (kind === "puffer") {
        const inflateBonus = e.inflateTimer > 0 ? 1 + (1 - e.inflateTimer / 46) * 0.42 : 1;
        const pulse = 1 + Math.sin(phase * 1.4) * 0.05;
        scaleX *= inflateBonus * pulse;
        scaleY = inflateBonus * pulse;
      } else if (kind === "eel" || kind === "angler") {
        if (e.state === "lunge" || e.isCharging) {
          scaleX *= 1.24;
          scaleY = 0.84;
        } else if (e.state === "charge") {
          scaleX *= 0.86;
          scaleY = 1.15;
        } else {
          bobY = Math.sin(phase * 2.1) * 2.5;
        }
      }

      const drawW = spec.drawW;
      const drawH = spec.drawH;
      const anchorY = spec.anchorBottom ? top + h - drawH * 0.5 + 4 : cy;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Resplandor ambiental sutil bajo el sprite
      if (spec.auraColor) {
        const glow = ctx.createRadialGradient(cx, anchorY + bobY, 4, cx, anchorY + bobY, drawW * 0.56);
        glow.addColorStop(0, spec.auraColor);
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, anchorY + bobY, drawW * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(cx, anchorY + bobY);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(spriteEntry.img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);

      // Destello rápido compatible con todos los celulares al recibir daño
      if (isHit) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.72;
        ctx.drawImage(spriteEntry.img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      }

      ctx.restore();
    } else {
      this.drawFallbackVector(ctx, e, cx, cy, w * 0.5, h * 0.5, phase, isHit);
    }

    this.drawHealthBar(ctx, cx, top, e.hp, e.maxHp, false);
  },

  drawBoss(ctx, boss, camOffset = 0) {
    if (!boss) return;
    const w = boss.width || (boss.radius ? boss.radius * 2 : 108);
    const h = boss.height || (boss.radius ? boss.radius * 2 : 112);
    const left = typeof boss.width === "number" ? boss.x - camOffset : boss.x - w * 0.5 - camOffset;
    const top = typeof boss.height === "number" ? boss.y : boss.y - h * 0.5;
    const cx = left + w * 0.5;
    const cy = top + h * 0.5;
    const phase = boss.phase || boss.animTime || 0;
    const isHit = (boss.hitFlash || 0) > 0 || (boss.hitFlashTimer || 0) > 0;
    const isAstral = boss.universe === "astral";

    ctx.save();
    ctx.translate(cx, cy);

    const auraGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, w * 0.68);
    auraGrad.addColorStop(0, isAstral ? "rgba(192, 132, 252, 0.35)" : "rgba(244, 63, 94, 0.35)");
    auraGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.68, 0, Math.PI * 2);
    ctx.fill();

    for (let t = -3; t <= 3; t++) {
      const wave = Math.sin(phase * 1.4 + t * 0.9) * 10;
      ctx.strokeStyle = isAstral ? "#a855f7" : "#e11d48";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(t * 11, h * 0.14);
      ctx.quadraticCurveTo(t * 13 + wave, h * 0.34, t * 10 - wave, h * 0.48);
      ctx.stroke();
    }

    ctx.fillStyle = isHit ? "#ffffff" : isAstral ? "#3b0764" : "#4c0519";
    ctx.strokeStyle = isAstral ? "#e879f9" : "#fb7185";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -6, w * 0.44, h * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isAstral ? "#38bdf8" : "#facc15";
    ctx.beginPath();
    ctx.roundRect(-w * 0.24, -14, w * 0.48, 13, 6);
    ctx.fill();

    ctx.fillStyle = "#090d16";
    ctx.fillRect(-16, -11, 10, 7);
    ctx.fillRect(6, -11, 10, 7);

    ctx.restore();

    this.drawHealthBar(ctx, cx, top, boss.hp, boss.maxHp, true);
  }
};

function getPlayerCenter(player, fallbackX, fallbackY) {
  if (!player) return { x: fallbackX, y: fallbackY };
  const w = typeof player.width === "number" ? player.width : 0;
  const h = typeof player.height === "number" ? player.height : 0;
  return {
    x: player.x + w * 0.5,
    y: player.y + h * 0.5
  };
}

function normalizeBounds(bounds = {}) {
  const minX = typeof bounds.minX === "number" ? bounds.minX : 0;
  const maxX =
    typeof bounds.maxX === "number"
      ? bounds.maxX
      : minX + (typeof bounds.width === "number" ? bounds.width : 1280);
  const height = typeof bounds.height === "number" ? bounds.height : 720;
  const floorY = typeof bounds.floorY === "number" ? bounds.floorY : height - 60;
  return { minX, maxX, width: maxX - minX, height, floorY };
}

class Enemy {
  constructor(type, x, y, options = {}) {
    const base = ENEMY_CATALOG[type] || ENEMY_CATALOG.crab;
    const scale = options.scale || 1;
    const goldMult = options.goldMult || 1;
    const xpMult = options.xpMult || 1;

    this.uid = `${type}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.type = base.id;
    this.kind = base.id;
    this.name = base.name;
    this.ai = base.ai;
    this.isBoss = base.isBoss;

    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = base.radius;
    this.baseRadius = base.radius;

    this.maxHp = Math.round(base.maxHp * scale);
    this.hp = this.maxHp;
    this.speed = base.speed * (1 + (scale - 1) * 0.25);
    this.damage = Math.round(base.damage * scale);

    this.xpReward = Math.round(base.xp * xpMult);
    this.goldReward = Math.round(base.gold * goldMult);
    this.energyDrop = base.energyDrop;

    this.color = base.color;
    this.glowColor = base.glowColor;

    this.alive = true;
    this.facing = -1;
    this.animTime = Math.random() * Math.PI * 2;
    this.hitFlashTimer = 0;
    this.attackCooldown = 1.2 + Math.random();
    this.dashTimer = 0;
    this.isCharging = false;
    this.chargeDirX = 0;
    this.chargeDirY = 0;
    this.knockbackX = 0;
    this.knockbackY = 0;
  }

  get left() { return this.x - this.radius; }
  get top() { return this.y - this.radius; }
  get width() { return this.radius * 2; }
  get height() { return this.radius * 2; }

  update(dt, player, rawBounds) {
    let safeDt = typeof dt === "number" && !Number.isNaN(dt) ? dt : 1 / 60;
    if (safeDt > 1) safeDt = safeDt / 1000;
    safeDt = Math.min(0.05, Math.max(0, safeDt));
    if (!this.alive) return;

    const bounds = normalizeBounds(rawBounds);
    this.animTime += safeDt * 5;
    if (this.hitFlashTimer > 0) this.hitFlashTimer -= safeDt;
    if (this.attackCooldown > 0) this.attackCooldown -= safeDt;

    const target = getPlayerCenter(player, bounds.minX + bounds.width * 0.5, bounds.floorY * 0.5);
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;

    this.facing = dx >= 0 ? 1 : -1;

    switch (this.ai) {
      case "ground_patrol": {
        const floorTarget = bounds.floorY - this.radius;
        this.y += (floorTarget - this.y) * Math.min(1, safeDt * 6);
        const speedMult = dist < 240 ? 1.45 : 1.0;
        this.vx = this.facing * this.speed * speedMult;
        this.vy = Math.sin(this.animTime * 2) * 18;
        break;
      }
      case "float_wave": {
        this.vx = (dx / dist) * this.speed * 0.85;
        this.vy = (dy / dist) * this.speed * 0.65 + Math.cos(this.animTime * 1.4) * 55;
        break;
      }
      case "expand_burst": {
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
        if (dist < 140) {
          this.radius = this.baseRadius * 1.42;
          this.vx *= 0.6;
          this.vy *= 0.6;
        } else {
          this.radius += (this.baseRadius - this.radius) * Math.min(1, safeDt * 8);
        }
        break;
      }
      case "hunter_dash": {
        if (this.dashTimer > 0) {
          this.dashTimer -= safeDt;
          this.vx = this.chargeDirX * this.speed * 2.4;
          this.vy = this.chargeDirY * this.speed * 2.4;
          this.isCharging = true;
        } else {
          this.isCharging = false;
          if (dist < 310 && this.attackCooldown <= 0) {
            this.chargeDirX = dx / dist;
            this.chargeDirY = dy / dist;
            this.dashTimer = 0.32;
            this.attackCooldown = 2.1;
          } else {
            this.vx = (dx / dist) * this.speed;
            this.vy = (dy / dist) * this.speed;
          }
        }
        break;
      }
      case "boss_pattern": {
        const enraged = this.hp < this.maxHp * 0.5;
        const speedBoost = enraged ? 1.25 : 1.0;
        if (this.dashTimer > 0) {
          this.dashTimer -= safeDt;
          this.vx = this.chargeDirX * this.speed * 2.65 * speedBoost;
          this.vy = this.chargeDirY * this.speed * 2.65 * speedBoost;
          this.isCharging = true;
        } else {
          this.isCharging = false;
          this.vx = (dx / dist) * this.speed * 0.9 * speedBoost;
          this.vy = (dy / dist) * this.speed * 0.9 * speedBoost + Math.sin(this.animTime) * 42;
          if (this.attackCooldown <= 0) {
            this.chargeDirX = dx / dist;
            this.chargeDirY = dy / dist;
            this.dashTimer = 0.48;
            this.attackCooldown = enraged ? 2.0 : 2.8;
          }
        }
        break;
      }
      default: {
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
      }
    }

    this.x += (this.vx + this.knockbackX) * safeDt;
    this.y += (this.vy + this.knockbackY) * safeDt;
    this.knockbackX *= Math.pow(0.05, safeDt);
    this.knockbackY *= Math.pow(0.05, safeDt);

    const pad = this.radius + 8;
    const minX = bounds.minX + pad;
    const maxX = Math.max(minX, bounds.maxX - pad);
    const minY = pad + 40;
    const maxY = Math.max(minY, bounds.floorY - this.radius);

    this.x = Math.max(minX, Math.min(maxX, this.x));
    this.y = Math.max(minY, Math.min(maxY, this.y));
  }

  takeDamage(amount, knockbackDirX = 0, knockbackDirY = 0) {
    if (!this.alive) return null;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.12;
    const resist = this.isBoss ? 0.2 : 1.0;
    this.knockbackX += knockbackDirX * 260 * resist;
    this.knockbackY += knockbackDirY * 260 * resist;

    if (this.hp <= 0) {
      this.alive = false;
      return {
        killed: true,
        type: this.type,
        isBoss: this.isBoss,
        x: this.x,
        y: this.y,
        xp: this.xpReward,
        gold: this.goldReward,
        energy: this.energyDrop
      };
    }
    return { killed: false, remainingHp: this.hp };
  }

  draw(ctx) {
    if (!this.alive) return;
    if (this.isBoss) EnemyRenderer.drawBoss(ctx, this, 0);
    else EnemyRenderer.drawEnemy(ctx, this, 0);
  }
}

class EnemyManager {
  constructor() {
    this.enemies = [];
  }
  clear() { this.enemies = []; }
  spawn(type, rawBounds = {}, scaleOptions = {}) {
    const bounds = normalizeBounds(rawBounds);
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? bounds.minX + 36 : bounds.maxX - 36;
    const minY = 90;
    const maxY = Math.max(minY + 40, bounds.floorY - 40);
    const y = minY + Math.random() * (maxY - minY);
    const enemy = new Enemy(type, x, y, scaleOptions);
    this.enemies.push(enemy);
    return enemy;
  }
  update(dt, player, rawBounds, onPlayerHit) {
    const bounds = normalizeBounds(rawBounds);
    for (const enemy of this.enemies) {
      enemy.update(dt, player, bounds);
      if (enemy.alive && player && typeof player.takeDamage === "function") {
        const pCenter = getPlayerCenter(player, player.x, player.y);
        const playerRadius = player.radius || Math.min(player.width || 24, player.height || 24) * 0.48;
        const dist = Math.hypot(pCenter.x - enemy.x, pCenter.y - enemy.y);
        if (dist < playerRadius + enemy.radius) {
          const dealt = player.takeDamage(enemy.damage, enemy);
          if (dealt > 0 && typeof onPlayerHit === "function") onPlayerHit(dealt, enemy);
        }
      }
    }
    this.enemies = this.enemies.filter((e) => e.alive);
  }
  draw(ctx) {
    for (const enemy of this.enemies) enemy.draw(ctx);
  }
}

if (typeof window !== "undefined") {
  window.ENEMY_CATALOG = ENEMY_CATALOG;
  window.EnemyRenderer = EnemyRenderer;
  window.Enemy = Enemy;
  window.EnemyManager = EnemyManager;
}
