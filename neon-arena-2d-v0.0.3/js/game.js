(function () {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let floorY = viewH - 96;

  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = viewW;
    canvas.height = viewH;
    floorY = Math.max(260, viewH - 96);
    platforms = WorldRenderer.generatePlatforms(floorY);
  }

  let platforms = [];
  resize();
  window.addEventListener("resize", resize);

  const SAVE_KEY = "streex_abyss_saves_v2";
  const RANK_KEY = "streex_abyss_rank_v2";

  let currentSlot = 0;
  let player = PlayerManager.createDefaultState("STREEX");
  let running = false;
  let lastTime = 0;
  let cameraX = 0;

  let enemies = [];
  let bullets = [];
  let enemyBullets = [];
  let drops = [];
  let floatingTexts = [];
  let boss = null;
  let bossChest = null;
  let bossRespawnTimer = 0;
  let spawnTimer = 0;

  const bubbles = Array.from({ length: 34 }, () => ({
    x: Math.random() * 2000,
    y: Math.random() * 600,
    r: 2 + Math.random() * 4,
    speed: 0.3 + Math.random() * 0.6
  }));

  const input = {
    moveX: 0,
    aimX: 0,
    aimY: 0,
    jump: false,
    fire: false
  };

  function getCurrentDungeon() {
    if (window.DUNGEON_DATA && typeof DUNGEON_DATA.getDungeon === "function") {
      return DUNGEON_DATA.getDungeon(player.dungeonId || 1);
    }
    return GameData.DUNGEONS.find((d) => d.id === player.dungeonId) || GameData.DUNGEONS[0];
  }

  function addFloatingText(x, y, text, color = "#facc15") {
    floatingTexts.push({ x, y, text, color, life: 750 });
  }

  function spawnLootShower(x, y, coinCount, xpCount, spreadForce = 5) {
    for (let i = 0; i < coinCount; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const spd = 2 + Math.random() * spreadForce;
      drops.push({
        type: "coin",
        value: 1,
        x,
        y: y - 16,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 2,
        life: 25000
      });
    }
    for (let i = 0; i < xpCount; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const spd = 2 + Math.random() * spreadForce;
      drops.push({
        type: "xp",
        value: 1,
        x,
        y: y - 16,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 2,
        life: 25000
      });
    }
  }

  function buildEnemyInstance(cfg, x, y, isDispersed = false) {
    const baseY = cfg.flying
      ? Math.max(110, Math.min(floorY - 70, y))
      : floorY;

    return {
      kind: cfg.kind,
      universe: cfg.universe || "abyss",
      enemyLevel: cfg.enemyLevel || 1,
      x,
      y: cfg.flying ? baseY : floorY,
      baseY,
      homeX: x,
      hp: cfg.hp,
      maxHp: cfg.maxHp,
      dmg: cfg.damage,
      vx: cfg.speed || 1.4,
      width: cfg.width || 40,
      height: cfg.height || 34,
      points: cfg.points || 40,
      goldCount: cfg.goldCount || 2,
      xpCount: cfg.xpCount || 2,
      aiStyle: cfg.aiStyle || "charger",
      aggroRange: cfg.aggroRange || 380,
      leashRange: cfg.leashRange || 560,
      preferredDist: cfg.preferredDist || 32,
      flying: !!cfg.flying,
      isDispersed,
      shootTimer: 1100 + Math.random() * 1400,
      phase: Math.random() * Math.PI * 2,
      patrolDir: Math.random() < 0.5 ? 1 : -1
    };
  }

  // Distribuye grupos dispersos por el mapa estilo RPG al entrar a la mazmorra
  function populateDispersedEnemies(dungeon) {
    if (!window.DUNGEON_DATA || typeof DUNGEON_DATA.getDispersedSpawns !== "function") return;
    const bossGateX = WorldRenderer.WORLD_WIDTH - 460;
    const dispersedList = DUNGEON_DATA.getDispersedSpawns(dungeon, bossGateX, floorY);
    dispersedList.forEach((sp) => {
      enemies.push(buildEnemyInstance(sp, sp.x, sp.y, true));
    });
  }

  // Spawn dinámico tipo RPG cerca del jugador sin que se alejen demasiado
  function spawnEnemyAroundPlayer() {
    const dungeon = getCurrentDungeon();
    const maxAllowed = Math.max(12, (dungeon.maxActiveEnemies || 6) + 8);
    if (enemies.length >= maxAllowed) return;

    const side = Math.random() < 0.7 ? 1 : -1;
    let sx = player.x + side * (260 + Math.random() * 240);
    sx = Math.max(120, Math.min(WorldRenderer.WORLD_WIDTH - 260, sx));

    const sectorRatio = Math.max(0, Math.min(1, sx / Math.max(1, WorldRenderer.WORLD_WIDTH)));
    const sectorIndex = Math.max(1, Math.ceil(sectorRatio * (dungeon.sectors || 6)));

    const cfg = window.DUNGEON_DATA
      ? DUNGEON_DATA.createEnemyConfig(dungeon, sectorIndex)
      : {
          kind: Math.random() < 0.45 ? "jelly" : "crab",
          universe: dungeon.universe || "abyss",
          hp: 45,
          maxHp: 45,
          damage: 10,
          speed: 1.5,
          flying: Math.random() < 0.45
        };

    const sy = cfg.flying ? floorY - 95 - Math.random() * 95 : floorY;
    enemies.push(buildEnemyInstance(cfg, sx, sy, false));
  }

  function spawnDungeonBoss() {
    const dungeon = getCurrentDungeon();
    const bCfg = dungeon.boss || {};
    boss = {
      name: bCfg.name || "GUARDIÁN ABISAL",
      universe: dungeon.universe || "abyss",
      x: WorldRenderer.WORLD_WIDTH - 340,
      y: floorY - 95,
      hp: bCfg.hp || dungeon.bossHp || 300,
      maxHp: bCfg.hp || dungeon.bossHp || 300,
      dmg: bCfg.damage || 18,
      points: bCfg.points || 800,
      goldCoins: bCfg.goldCoins || 24,
      xpOrbs: bCfg.xpOrbs || 20,
      shootTimer: 1100,
      phase: 0
    };
    bossChest = null;
  }

  function enterDungeon(dungeonId) {
    player.dungeonId = dungeonId;
    window.currentDungeonId = dungeonId;
    player.x = 160;
    player.y = floorY - 40;
    enemies = [];
    bullets = [];
    enemyBullets = [];
    drops = [];
    bossChest = null;
    bossRespawnTimer = 0;

    const d = getCurrentDungeon();
    populateDispersedEnemies(d);
    for (let i = 0; i < 4; i++) {
      spawnEnemyAroundPlayer();
    }
    spawnDungeonBoss();

    const uniLabel = d.universe === "astral" ? " · Dimensión Astral" : "";
    GameUI.showToast(`Entraste a ${d.name}${uniLabel}`);
  }

  function firePlayerWeapon() {
    const eq = PlayerManager.getEquippedWeapon(player);
    const cd = Math.max(70, eq.def.fireRate / (1 + player.skills.firerate * 0.06));
    if (player.fireCooldown > 0) return;
    player.fireCooldown = cd;

    const dmg = GameData.getWeaponDamage(eq.def, eq.level, player.skills.strength);
    const count = eq.def.count || 1;
    const spread = eq.def.spread || 0;

    for (let i = 0; i < count; i++) {
      const offsetAngle = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
      const angle = player.aimAngle + offsetAngle;
      bullets.push({
        x: player.x + Math.cos(angle) * 24,
        y: player.y - 34 + Math.sin(angle) * 24,
        vx: Math.cos(angle) * eq.def.speed,
        vy: Math.sin(angle) * eq.def.speed,
        dmg,
        color: eq.def.color,
        glow: Math.min(18, 4 + eq.level * 3),
        explosive: !!eq.def.explosive,
        pierce: !!eq.def.pierce,
        life: 1400
      });
    }
    GameAudio.playShoot();
  }

  function openBossChest() {
    if (!bossChest || bossChest.opened) return;
    bossChest.opened = true;
    const d = getCurrentDungeon();
    const coins = (d.boss && d.boss.goldCoins) || d.chestCoins || 25;
    const xp = (d.boss && d.boss.xpOrbs) || d.chestXp || 20;

    GameAudio.playExplosion();
    spawnLootShower(bossChest.x, bossChest.y - 20, coins, xp, 8);
    addFloatingText(bossChest.x, bossChest.y - 65, `¡+${coins} ORO Y +${xp} XP!`, "#fde047");

    // Desbloquea la siguiente mazmorra (hasta M10 y más)
    const nextId = (player.dungeonId || 1) + 1;
    if ((player.maxDungeonUnlocked || 1) < nextId) {
      player.maxDungeonUnlocked = nextId;
      const nextDungeon = window.DUNGEON_DATA ? DUNGEON_DATA.getDungeon(nextId) : null;
      if (nextDungeon && nextId === 6) {
        GameUI.showToast("🌌 ¡Desbloqueaste la Tanda 2: Dimensión Astral!");
      } else if (nextDungeon) {
        GameUI.showToast(`🔓 ¡Desbloqueada Mazmorra ${nextId}: ${nextDungeon.name}!`);
      }
    }

    bossRespawnTimer = 18000;
  }

  function damagePlayer(amount) {
    if (player.invulnTimer > 0) return;
    const reduced = Math.max(2, amount - player.skills.defense * 2);
    player.invulnTimer = 550;

    if (player.shield > 0) {
      const absorbed = Math.min(player.shield, reduced);
      player.shield -= absorbed;
      const rem = reduced - absorbed;
      if (rem > 0) player.hp -= rem;
      addFloatingText(player.x, player.y - 68, `-${reduced}`, "#22d3ee");
    } else {
      player.hp -= reduced;
      addFloatingText(player.x, player.y - 68, `-${reduced}`, "#fb7185");
    }

    if (player.hp <= 0) {
      player.hp = 0;
      running = false;
      saveScoreToRanking();
      GameUI.openModal(
        "FIN DE LA EXPLORACIÓN",
        `
        <p style="margin-bottom:12px;font-size:13px;">Puntaje alcanzado: <strong style="color:#38bdf8;">${player.score}</strong> · Nivel: <strong>${player.level}</strong></p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="btn-primary" id="btnRevive">REAPARECER EN MAZMORRA</button>
          <button class="btn-secondary" id="btnBackTitle">INICIO</button>
        </div>
      `
      );
      document.getElementById("btnRevive").onclick = () => {
        player.hp = player.maxHp;
        player.shield = player.maxShield;
        player.x = 160;
        player.y = floorY - 40;
        GameUI.closeModal();
        running = true;
        lastTime = performance.now();
        requestAnimationFrame(loop);
      };
      document.getElementById("btnBackTitle").onclick = () => {
        GameUI.closeModal();
        GameUI.el.hud.style.display = "none";
        GameUI.el.startMenu.style.display = "flex";
      };
    }
  }

  function update(dt) {
    PlayerManager.update(player, dt, input, floorY, platforms, WorldRenderer.WORLD_WIDTH);

    if (input.fire) {
      firePlayerWeapon();
    }

    const targetCam = Math.max(0, Math.min(WorldRenderer.WORLD_WIDTH - viewW, player.x - viewW * 0.34));
    cameraX += (targetCam - cameraX) * 0.14;

    bubbles.forEach((b) => {
      b.y -= b.speed;
      if (b.y < -10) b.y = viewH + 10;
    });

    // Respawn continuo RPG cerca del jugador
    spawnTimer += dt;
    if (spawnTimer >= 1800) {
      spawnTimer = 0;
      spawnEnemyAroundPlayer();
    }

    // Proyectiles del jugador
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx;
      b.y += b.vy;
      b.life -= dt;
      if (b.life <= 0) {
        bullets.splice(i, 1);
        continue;
      }

      if (bossChest && !bossChest.opened && Math.hypot(b.x - bossChest.x, b.y - (bossChest.y - 20)) < 38) {
        openBossChest();
        bullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        const hitRadius = Math.max(24, (e.width || 36) * 0.65);
        if (Math.hypot(b.x - e.x, b.y - (e.y - 18)) < hitRadius) {
          e.hp -= b.dmg;
          addFloatingText(e.x, e.y - 38, `${b.dmg}`, "#fff");
          hit = true;
          if (e.hp <= 0) {
            GameAudio.playExplosion();
            player.score += e.points || 35;
            const cDrop = (e.goldCount || 2) + 3 + Math.floor(Math.random() * 4);
            const xDrop = (e.xpCount || 2) + 3 + Math.floor(Math.random() * 4);
            spawnLootShower(e.x, e.y, cDrop, xDrop, 4.5);
            enemies.splice(j, 1);
          }
          if (!b.pierce) break;
        }
      }

      if (!hit && boss && boss.hp > 0 && Math.hypot(b.x - boss.x, b.y - boss.y) < 62) {
        boss.hp -= b.dmg;
        addFloatingText(boss.x, boss.y - 54, `${b.dmg}`, "#fda4af");
        hit = true;
        if (boss.hp <= 0) {
          boss.hp = 0;
          GameAudio.playExplosion();
          player.score += boss.points || 800;
          bossChest = {
            x: boss.x,
            y: floorY,
            opened: false
          };
          GameUI.showToast(`¡${boss.name} derrotado! Abrí el Cofre`);
          boss = null;
        }
      }

      if (hit && !b.pierce) {
        bullets.splice(i, 1);
      }
    }

    // IA RPG de los enemigos (patrulla, agro, distancia preferida y correa)
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.phase += dt * 0.0045;
      const dist = player.x - e.x;
      const absDist = Math.abs(dist);

      // Si un enemigo de spawn dinámico quedó muy lejos atrás, se recicla cerca de STREEX
      if (!e.isDispersed && absDist > (e.leashRange || 620) * 1.45) {
        enemies.splice(i, 1);
        continue;
      }

      if (absDist <= (e.aggroRange || 400)) {
        // En combate: persigue o mantiene distancia óptima según su estilo RPG
        if (e.aiStyle === "hover_shooter" || e.aiStyle === "strafe_ranged") {
          const pref = e.preferredDist || 185;
          if (absDist > pref + 25) {
            e.x += Math.sign(dist) * e.vx;
          } else if (absDist < pref - 35) {
            e.x -= Math.sign(dist) * (e.vx * 0.8);
          }
          e.y = e.baseY + Math.sin(e.phase * 1.8) * 22;
        } else if (e.aiStyle === "blink_stalker") {
          const dashBoost = Math.sin(e.phase * 3) > 0.85 ? 2.2 : 1.0;
          if (absDist > 28) e.x += Math.sign(dist) * e.vx * dashBoost;
          e.y = e.baseY + Math.cos(e.phase * 2) * 16;
        } else {
          // charger, puffer_guard, ambusher, shield_warden, berserker
          if (absDist > (e.preferredDist || 24)) {
            e.x += Math.sign(dist) * e.vx;
          }
          if (e.flying) {
            const targetH = Math.max(115, Math.min(floorY - 26, player.y - 12));
            e.y += (targetH - e.y) * 0.035 + Math.sin(e.phase * 2) * 1.2;
          }
        }
      } else {
        // Patrulla tranquila alrededor de su punto de origen
        const offsetFromHome = e.x - (e.homeX || e.x);
        if (offsetFromHome > 75) e.patrolDir = -1;
        if (offsetFromHome < -75) e.patrolDir = 1;
        e.x += e.patrolDir * (e.vx * 0.45);
        if (e.flying) {
          e.y = e.baseY + Math.cos(e.phase * 1.4) * 14;
        }
      }

      // Daño por contacto
      if (Math.hypot(player.x - e.x, (player.y - 28) - (e.y - 16)) < 34) {
        damagePlayer(e.dmg);
      }

      // Ataque a distancia en rango de agro
      e.shootTimer -= dt;
      if (e.shootTimer <= 0 && absDist < (e.aggroRange || 420)) {
        const isRanged = e.aiStyle === "hover_shooter" || e.aiStyle === "strafe_ranged" || e.aiStyle === "shield_warden";
        e.shootTimer = (isRanged ? 1650 : 2400) + Math.random() * 900;
        const ang = Math.atan2((player.y - 28) - (e.y - 16), dist);
        const spd = e.universe === "astral" ? 5.3 : 4.5;
        enemyBullets.push({
          x: e.x,
          y: e.y - 16,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          dmg: e.dmg,
          astral: e.universe === "astral",
          life: 2400
        });
      }
    }

    // Jefe de Mazmorra
    if (boss && boss.hp > 0) {
      boss.phase += dt * 0.003;
      boss.y = floorY - 105 + Math.sin(boss.phase) * 32;
      boss.shootTimer -= dt;
      if (boss.shootTimer <= 0 && Math.abs(player.x - boss.x) < 760) {
        boss.shootTimer = boss.universe === "astral" ? 1150 : 1350;
        const fan = boss.universe === "astral" ? [-0.32, -0.16, 0, 0.16, 0.32] : [-0.22, 0, 0.22];
        fan.forEach((offset) => {
          const ang = Math.atan2((player.y - 28) - boss.y, player.x - boss.x) + offset;
          enemyBullets.push({
            x: boss.x - 20,
            y: boss.y,
            vx: Math.cos(ang) * 5.8,
            vy: Math.sin(ang) * 5.8,
            dmg: boss.dmg,
            astral: boss.universe === "astral",
            life: 2800
          });
        });
      }
    } else if (!boss && bossRespawnTimer > 0) {
      bossRespawnTimer -= dt;
      if (bossRespawnTimer <= 0) {
        spawnDungeonBoss();
        GameUI.showToast("¡El Jefe de la mazmorra ha reaparecido!");
      }
    }

    // Proyectiles enemigos
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.x += eb.vx;
      eb.y += eb.vy;
      eb.life -= dt;
      if (eb.life <= 0) {
        enemyBullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(eb.x - player.x, eb.y - (player.y - 30)) < 24) {
        damagePlayer(eb.dmg);
        enemyBullets.splice(i, 1);
      }
    }

    // Cofre del Jefe al acercarse
    if (bossChest && !bossChest.opened && Math.hypot(player.x - bossChest.x, player.y - bossChest.y) < 55) {
      openBossChest();
    }

    // Monedas (+1g) y Orbes XP (+1 XP) individuales
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.life -= dt;
      if (d.life <= 0) {
        drops.splice(i, 1);
        continue;
      }
      d.vy += 0.35;
      d.x += d.vx;
      d.y += d.vy;
      if (d.y >= floorY - 6) {
        d.y = floorY - 6;
        d.vy *= -0.35;
        d.vx *= 0.78;
      }

      const dist = Math.hypot(player.x - d.x, (player.y - 24) - d.y);
      if (dist < 110) {
        d.x += (player.x - d.x) * 0.14;
        d.y += ((player.y - 24) - d.y) * 0.14;
      }

      if (dist < 28) {
        if (d.type === "coin") {
          player.gold += 1;
          GameAudio.playPickup(920);
          addFloatingText(d.x, d.y - 10, "+1g", "#facc15");
        } else {
          player.xp += 1;
          GameAudio.playPickup(680);
          if (player.xp >= player.xpNext) {
            player.xp -= player.xpNext;
            player.level += 1;
            player.xpNext = Math.round(player.xpNext * 1.35);
            player.skillPoints += 1;
            player.hp = player.maxHp;
            player.shield = player.maxShield;
            addFloatingText(player.x, d.y - 30, "¡SUBISTE DE NIVEL!", "#38bdf8");
          }
        }
        drops.splice(i, 1);
      }
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      floatingTexts[i].y -= 0.65;
      floatingTexts[i].life -= dt;
      if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1);
    }

    GameUI.updateHUD(player, getCurrentDungeon(), boss);
  }

  function render() {
    const dungeon = getCurrentDungeon();
    WorldRenderer.render(ctx, cameraX, viewW, viewH, floorY, platforms, bubbles, dungeon, bossChest);

    // Drops individuales
    drops.forEach((d) => {
      const sx = Math.round(d.x - cameraX);
      const sy = Math.round(d.y);
      ctx.save();
      if (d.type === "coin") {
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Enemigos detallados (Universo 1 y Universo 2)
    enemies.forEach((e) => {
      if (window.EnemyRenderer) {
        EnemyRenderer.drawEnemy(ctx, e, cameraX);
      }
    });

    // Jefe detallado
    if (boss && boss.hp > 0 && window.EnemyRenderer) {
      EnemyRenderer.drawBoss(ctx, boss, cameraX);
    }

    // Jugador
    PlayerManager.render(ctx, player, cameraX);

    // Balas jugador
    bullets.forEach((b) => {
      const sx = Math.round(b.x - cameraX);
      const sy = Math.round(b.y);
      ctx.save();
      ctx.shadowColor = b.color;
      ctx.shadowBlur = b.glow;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(sx, sy, b.explosive ? 6.5 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Balas enemigas diferenciadas por universo
    enemyBullets.forEach((eb) => {
      const sx = Math.round(eb.x - cameraX);
      const sy = Math.round(eb.y);
      ctx.save();
      ctx.fillStyle = eb.astral ? "#e879f9" : "#fb7185";
      ctx.shadowColor = eb.astral ? "#c084fc" : "#f43f5e";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(sx, sy, eb.astral ? 5.5 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Textos flotantes
    floatingTexts.forEach((ft) => {
      const sx = Math.round(ft.x - cameraX);
      ctx.fillStyle = ft.color;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, sx, ft.y);
    });
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(40, now - lastTime);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function loadSaves() {
    try {
      return JSON.parse(localStorage.getItem(SAVE_KEY)) || [null, null, null];
    } catch {
      return [null, null, null];
    }
  }

  function saveToSlot(slotIdx) {
    const saves = loadSaves();
    saves[slotIdx] = {
      ...player,
      savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saves));
    GameUI.showToast(`Partida guardada en Ranura ${slotIdx + 1}`);
  }

  function saveScoreToRanking() {
    try {
      const ranks = JSON.parse(localStorage.getItem(RANK_KEY)) || [];
      ranks.push({ name: player.name, score: player.score, level: player.level });
      ranks.sort((a, b) => b.score - a.score);
      localStorage.setItem(RANK_KEY, JSON.stringify(ranks.slice(0, 10)));
    } catch {}
  }

  function startSession(slotIdx, loadedData) {
    currentSlot = slotIdx;
    player = loadedData
      ? Object.assign(PlayerManager.createDefaultState(), loadedData)
      : PlayerManager.createDefaultState("STREEX");
    PlayerManager.recalcStats(player);

    GameUI.el.startMenu.style.display = "none";
    GameUI.el.hud.style.display = "block";
    enterDungeon(player.dungeonId || 1);

    running = true;
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function openSlotSelector(isNew) {
    const saves = loadSaves();
    let html = `<div style="display:flex;flex-direction:column;gap:8px;">`;
    for (let i = 0; i < 3; i++) {
      const s = saves[i];
      const ownedWeapons = s ? s.weaponSlots.filter(Boolean).length : 0;
      html += `
        <div class="card-item">
          <div class="item-info">
            <h4>RANURA ${i + 1}: ${s ? s.name : "VACÍA"}</h4>
            <p>${s ? `Nv.${s.level} · Mazmorra ${s.dungeonId || 1} · ${s.gold}g · ${ownedWeapons}/6 armas` : "Disponible para nueva partida"}</p>
          </div>
          <button class="mini-btn gold" data-slot="${i}" ${!isNew && !s ? "disabled" : ""}>
            ${isNew ? (s ? "Sobrescribir" : "Iniciar") : "Cargar"}
          </button>
        </div>
      `;
    }
    html += `</div>`;
    GameUI.openModal(isNew ? "NUEVA PARTIDA · ELEGÍ RANURA" : "CONTINUAR PARTIDA", html);

    GameUI.el.modalBody.querySelectorAll("[data-slot]").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.slot);
        GameUI.closeModal();
        startSession(idx, isNew ? null : saves[idx]);
      };
    });
  }

  document.getElementById("btnMenuNew").onclick = () => openSlotSelector(true);
  document.getElementById("btnMenuContinue").onclick = () => openSlotSelector(false);
  document.getElementById("btnMenuRank").onclick = () => {
    const ranks = JSON.parse(localStorage.getItem(RANK_KEY) || "[]");
    const html = ranks.length
      ? ranks
          .map(
            (r, i) =>
              `<div class="card-item"><div class="item-info"><h4>#${i + 1} ${r.name}</h4><p>Nivel ${r.level}</p></div><strong>${r.score} PTS</strong></div>`
          )
          .join("")
      : `<p style="font-size:12px;color:#94a3b8;">Todavía no hay puntajes registrados.</p>`;
    GameUI.openModal("🏆 RANKING LOCAL", html);
  };

  document.getElementById("btnMenuAudio").onclick = (e) => {
    const m = GameAudio.toggleMute();
    e.target.textContent = m ? "🔇 SONIDO: OFF" : "🔊 SONIDO: ON";
  };

  document.getElementById("btnMute").onclick = (e) => {
    const m = GameAudio.toggleMute();
    e.target.textContent = m ? "🔇" : "🔊";
  };

  document.getElementById("btnFullscreen").onclick = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  document.getElementById("btnCloseModal").onclick = () => GameUI.closeModal();

  document.getElementById("btnOpenSkills").onclick = () => {
    GameUI.renderSkillsModal(player, (skillId) => {
      if (player.skillPoints <= 0) return;
      player.skillPoints -= 1;
      player.skills[skillId] = (player.skills[skillId] || 0) + 1;
      PlayerManager.recalcStats(player);
      if (skillId === "vitality") player.hp = Math.min(player.maxHp, player.hp + 20);
      if (skillId === "shield") player.shield = player.maxShield;
    });
  };

  document.getElementById("btnOpenWeapons").onclick = () => {
    GameUI.renderWeaponsModal(
      player,
      (slotIdx) => {
        if (player.weaponSlots[slotIdx]) {
          player.equippedSlot = slotIdx;
          GameUI.showToast("Arma equipada");
        }
      },
      (slotIdx) => {
        const slot = player.weaponSlots[slotIdx];
        if (!slot) return;
        const def = GameData.WEAPON_CATALOG.find((w) => w.id === slot.id);
        const cost = GameData.getWeaponUpgradeCost(def, slot.level);
        if (player.gold >= cost) {
          player.gold -= cost;
          slot.level += 1;
          GameAudio.playPickup(1050);
          GameUI.showToast(`${def.name} subió a +${slot.level}`);
        }
      }
    );
  };

  document.getElementById("btnOpenShop").onclick = () => {
    GameUI.renderShopModal(
      player,
      () => {
        if (player.gold >= 40 && player.hp < player.maxHp) {
          player.gold -= 40;
          player.hp = Math.min(player.maxHp, player.hp + 60);
          GameAudio.playPickup(820);
          GameUI.showToast("+60 HP recuperados");
        }
      },
      (weaponId) => {
        const def = GameData.WEAPON_CATALOG.find((w) => w.id === weaponId);
        const freeIdx = player.weaponSlots.findIndex((s) => s === null);
        if (def && freeIdx !== -1 && player.gold >= def.buyCost) {
          player.gold -= def.buyCost;
          player.weaponSlots[freeIdx] = { id: def.id, level: 1 };
          player.equippedSlot = freeIdx;
          GameAudio.playPickup(980);
          GameUI.showToast(`¡${def.name} guardada en Ranura ${freeIdx + 1}!`);
        }
      }
    );
  };

  document.getElementById("btnOpenMap").onclick = () => {
    GameUI.renderMapModal(player, (dungeonId) => {
      enterDungeon(dungeonId);
    });
  };

  document.getElementById("btnQuickSave").onclick = () => saveToSlot(currentSlot);

  const joyZone = document.getElementById("joystickZone");
  let joyTouchId = null;
  let joyOrigin = { x: 0, y: 0 };

  joyZone.addEventListener("touchstart", (e) => {
    const t = e.changedTouches[0];
    joyTouchId = t.identifier;
    joyOrigin = { x: t.clientX, y: t.clientY };
  });

  joyZone.addEventListener("touchmove", (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        const dx = t.clientX - joyOrigin.x;
        const dy = t.clientY - joyOrigin.y;
        const maxR = 45;
        input.moveX = Math.max(-1, Math.min(1, dx / maxR));
        input.aimX = dx / maxR;
        input.aimY = dy / maxR;
      }
    }
  });

  function resetJoy(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        joyTouchId = null;
        input.moveX = 0;
        input.aimX = 0;
        input.aimY = 0;
      }
    }
  }
  joyZone.addEventListener("touchend", resetJoy);
  joyZone.addEventListener("touchcancel", resetJoy);

  const btnFire = document.getElementById("btnFire");
  btnFire.addEventListener("touchstart", () => {
    input.fire = true;
    btnFire.classList.add("pressed");
  });
  btnFire.addEventListener("touchend", () => {
    input.fire = false;
    btnFire.classList.remove("pressed");
  });

  const btnJump = document.getElementById("btnJump");
  btnJump.addEventListener("touchstart", () => {
    input.jump = true;
    btnJump.classList.add("pressed");
  });
  btnJump.addEventListener("touchend", () => {
    input.jump = false;
    btnJump.classList.remove("pressed");
  });

  document.getElementById("btnDash").addEventListener("touchstart", () => {
    PlayerManager.triggerDash(player);
  });

  document.getElementById("btnSwapWeapon").addEventListener("touchstart", () => {
    const ownedIndices = player.weaponSlots
      .map((s, idx) => (s ? idx : -1))
      .filter((idx) => idx !== -1);
    if (ownedIndices.length > 1) {
      const pos = ownedIndices.indexOf(player.equippedSlot);
      player.equippedSlot = ownedIndices[(pos + 1) % ownedIndices.length];
      const eq = PlayerManager.getEquippedWeapon(player);
      GameUI.showToast(`Equipada: ${eq.def.name}`);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") input.moveX = -1;
    if (e.key === "ArrowRight" || e.key === "d") input.moveX = 1;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === " ") input.jump = true;
    if (e.key === "j" || e.key === "z") input.fire = true;
    if (e.key === "Shift" || e.key === "k") PlayerManager.triggerDash(player);
  });

  window.addEventListener("keyup", (e) => {
    if ((e.key === "ArrowLeft" || e.key === "a") && input.moveX < 0) input.moveX = 0;
    if ((e.key === "ArrowRight" || e.key === "d") && input.moveX > 0) input.moveX = 0;
    if ((e.key === "ArrowUp" || e.key === "w" || e.key === " ") && input.jump) input.jump = false;
    if ((e.key === "j" || e.key === "z") && input.fire) input.fire = false;
  });
})();
