import { CONFIG, UPGRADES_CONFIG } from "./config.js";
import { SoundFX } from "./audio.js";
import { InputHandler } from "./input.js";
import { Player } from "./player.js";
import { Enemy } from "./enemy.js";
import { World } from "./world.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Persistencia en localStorage
const SAVE_KEY = "neon_arena_2d_save_v1";
const savedData = loadSave();

const audio = new SoundFX();
const input = new InputHandler();
const world = new World();
const player = new Player(80, 200, savedData.upgrades);

let width = 0;
let height = 0;
let groundY = 0;

// Estado de partida
let gameState = "MENU"; // 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER'
let wave = 1;
let score = 0;
let enemiesToSpawn = [];
let spawnCooldown = 0;
let enemies = [];
let projectiles = [];
let lastTimestamp = 0;

function loadSave() {
  const defaultSave = {
    coins: 0,
    bestWave: 1,
    upgrades: {
      damage: 0,
      multishot: 0,
      fireRate: 0,
      maxHp: 0,
      mobility: 0,
      magnet: 0
    }
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave;
    const parsed = JSON.parse(raw);
    return {
      ...defaultSave,
      ...parsed,
      upgrades: { ...defaultSave.upgrades, ...(parsed.upgrades || {}) }
    };
  } catch {
    return defaultSave;
  }
}

function writeSave() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(savedData));
}

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
  groundY = height - CONFIG.GROUND_HEIGHT;
  world.buildPlatforms(width, groundY);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// Generación de oleadas
function startWave(waveNum) {
  wave = waveNum;
  enemiesToSpawn = [];
  spawnCooldown = 30;

  if (wave % 5 === 0) {
    // Oleada de Jefe + escoltas
    enemiesToSpawn.push("boss");
    enemiesToSpawn.push("walker", "flyer");
    world.addFloatingText(width / 2, height * 0.35, `👑 ¡OLEADA DE JEFE ${wave}!`, "#fda4af");
  } else {
    const count = 4 + wave * 2;
    for (let i = 0; i < count; i++) {
      const roll = Math.random();
      if (wave >= 3 && roll < 0.28) enemiesToSpawn.push("flyer");
      else if (wave >= 2 && roll < 0.58) enemiesToSpawn.push("jumper");
      else enemiesToSpawn.push("walker");
    }
    world.addFloatingText(width / 2, height * 0.35, `⚔️ OLEADA ${wave}`, "#c4b5fd");
  }
}

function spawnNextEnemy() {
  if (enemiesToSpawn.length === 0) return;
  const type = enemiesToSpawn.shift();
  const fromLeft = Math.random() < 0.5;
  const spawnX = fromLeft ? 10 : width - 85;
  const spawnY = type === "flyer" ? 90 : groundY - 80;
  enemies.push(new Enemy(spawnX, spawnY, type, wave));
}

function startNewRun() {
  audio.init();
  enemies = [];
  projectiles = [];
  world.collectibles = [];
  world.particles = [];
  world.floatingTexts = [];
  score = 0;
  player.reset(width * 0.5 - player.width / 2, groundY - player.height);
  startWave(1);
  gameState = "PLAYING";

  document.getElementById("startOverlay").classList.add("hidden");
  document.getElementById("gameOverOverlay").classList.add("hidden");
  document.getElementById("shopOverlay").classList.add("hidden");
}

// Lógica de colisiones
function checkCollisions() {
  // 1. Proyectiles del jugador vs Enemigos
  for (const p of projectiles) {
    if (!p.active || p.isEnemy) continue;
    for (const e of enemies) {
      if (!e.active) continue;
      const hitX = p.x + p.radius > e.x && p.x - p.radius < e.x + e.width;
      const hitY = p.y + p.radius > e.y && p.y - p.radius < e.y + e.height;

      if (hitX && hitY) {
        p.active = false;
        e.hp -= p.damage;
        e.hitFlash = 4;
        audio.hit();
        world.spawnParticles(p.x, p.y, p.color, 5);
        world.addFloatingText(e.x + e.width / 2, e.y - 6, `-${p.damage}`, "#fde047");

        if (e.hp <= 0) {
          e.active = false;
          score += e.scoreReward;
          audio.explosion();
          world.triggerShake(e.isBoss ? 10 : 4, e.isBoss ? 18 : 7);
          world.spawnParticles(e.x + e.width / 2, e.y + e.height / 2, e.color, e.isBoss ? 32 : 14);
          world.spawnLoot(e.x + e.width / 2, e.y + e.height / 2, e.coinReward, e.isBoss);
        }
        break;
      }
    }
  }

  // 2. Proyectiles enemigos vs Jugador
  for (const p of projectiles) {
    if (!p.active || !p.isEnemy) continue;
    const hitX = p.x + p.radius > player.x && p.x - p.radius < player.x + player.width;
    const hitY = p.y + p.radius > player.y && p.y - p.radius < player.y + player.height;
    if (hitX && hitY) {
      p.active = false;
      if (player.takeDamage(p.damage, audio, world)) {
        triggerGameOver();
        return;
      }
    }
  }

  // 3. Cuerpo de enemigos vs Jugador
  for (const e of enemies) {
    if (!e.active) continue;
    const overlap =
      player.x < e.x + e.width &&
      player.x + player.width > e.x &&
      player.y < e.y + e.height &&
      player.y + player.height > e.y;

    if (overlap) {
      if (player.takeDamage(e.damage, audio, world)) {
        triggerGameOver();
        return;
      }
    }
  }

  // 4. Jugador vs Monedas y Power-Ups
  for (const c of world.collectibles) {
    if (!c.active) continue;
    const overlap =
      player.x < c.x + c.radius &&
      player.x + player.width > c.x - c.radius &&
      player.y < c.y + c.radius &&
      player.y + player.height > c.y - c.radius;

    if (overlap) {
      c.active = false;
      if (c.type === "coin") {
        savedData.coins += c.value;
        score += c.value * 10;
        audio.coin();
        world.addFloatingText(player.x + 20, player.y - 12, `+${c.value}🪙`, "#fbbf24");
      } else {
        audio.powerup();
        if (c.type === "heal") {
          const heal = Math.floor(player.maxHp * 0.35);
          player.hp = Math.min(player.maxHp, player.hp + heal);
          world.addFloatingText(player.x + 20, player.y - 14, `+${heal} HP`, "#4ade80");
        } else if (c.type === "triple") {
          player.tripleShotTimer = 480; // ~8 segundos
          world.addFloatingText(player.x + 20, player.y - 14, "🔥 DISPARO TRIPLE", "#fb923c");
        } else if (c.type === "shield") {
          player.hasShield = true;
          world.addFloatingText(player.x + 20, player.y - 14, "🛡️ ESCUDO ACTIVO", "#38bdf8");
        }
      }
    }
  }
}

function triggerGameOver() {
  gameState = "GAMEOVER";
  if (wave > savedData.bestWave) savedData.bestWave = wave;
  writeSave();
  document.getElementById("finalStatsText").textContent =
    `Oleada alcanzada: ${wave} (Récord: ${savedData.bestWave}) • Puntos: ${score}`;
  document.getElementById("gameOverOverlay").classList.remove("hidden");
}

// Renderizado de tienda de mejoras
function renderShop() {
  document.getElementById("shopCoinsText").textContent = savedData.coins;
  const list = document.getElementById("upgradesList");
  list.innerHTML = "";

  UPGRADES_CONFIG.forEach((u) => {
    const lvl = savedData.upgrades[u.id];
    const isMax = lvl >= u.maxLevel;
    const cost = Math.floor(u.baseCost * Math.pow(u.costMult, lvl));

    const item = document.createElement("div");
    item.className = "upg-item";
    item.innerHTML = `
      <div class="upg-info">
        <h4>${u.name} <span style="color:#fbbf24;">(${lvl}/${u.maxLevel})</span></h4>
        <p>${u.desc}</p>
      </div>
      <button class="upg-buy-btn" ${isMax || savedData.coins < cost ? "disabled" : ""}>
        ${isMax ? "MÁX" : `🪙 ${cost}`}
      </button>
    `;

    item.querySelector("button").addEventListener("click", () => {
      if (isMax || savedData.coins < cost) return;
      savedData.coins -= cost;
      savedData.upgrades[u.id]++;
      player.recalcStats();
      if (u.id === "maxHp") player.hp += 25;
      audio.powerup();
      writeSave();
      renderShop();
      updateHUD();
    });

    list.appendChild(item);
  });
}

function updateHUD() {
  document.getElementById("hpBarFill").style.width = `${(player.hp / player.maxHp) * 100}%`;
  document.getElementById("hpBarText").textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
  document.getElementById("waveBadge").textContent = `Oleada ${wave}`;
  document.getElementById("coinsText").textContent = savedData.coins;
  document.getElementById("scoreText").textContent = score;

  document.getElementById("shieldBadge").classList.toggle("hidden", !player.hasShield);
  document.getElementById("tripleBadge").classList.toggle("hidden", player.tripleShotTimer <= 0);
  document.getElementById("dashBtn").classList.toggle("cooldown", player.dashCooldown > 0);

  // Barra de Jefe si hay uno activo
  const boss = enemies.find((e) => e.isBoss && e.active);
  const bossHud = document.getElementById("bossHud");
  if (boss) {
    bossHud.classList.remove("hidden");
    document.getElementById("bossBarFill").style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
  } else {
    bossHud.classList.add("hidden");
  }
}

// Eventos de botones de interfaz
document.getElementById("startGameBtn").addEventListener("click", startNewRun);
document.getElementById("restartGameBtn").addEventListener("click", startNewRun);

let previousStateBeforeShop = "MENU";
function openShop() {
  previousStateBeforeShop = gameState === "PLAYING" ? "PAUSED" : gameState;
  gameState = "PAUSED";
  renderShop();
  document.getElementById("shopOverlay").classList.remove("hidden");
}

document.getElementById("openShopBtn").addEventListener("click", openShop);
document.getElementById("startShopBtn").addEventListener("click", openShop);
document.getElementById("gameOverShopBtn").addEventListener("click", openShop);

document.getElementById("closeShopBtn").addEventListener("click", () => {
  document.getElementById("shopOverlay").classList.add("hidden");
  if (previousStateBeforeShop === "PAUSED") {
    gameState = "PLAYING";
    lastTimestamp = performance.now();
  } else {
    gameState = previousStateBeforeShop;
  }
});

document.getElementById("soundToggleBtn").addEventListener("click", (e) => {
  const on = audio.toggle();
  e.target.textContent = on ? "🔊" : "🔇";
});

// Bucle principal a 60 FPS normalizados
function gameLoop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min((timestamp - lastTimestamp) / 16.667, 2.2);
  lastTimestamp = timestamp;

  ctx.clearRect(0, 0, width, height);

  ctx.save();
  if (world.shakeTime > 0 && gameState === "PLAYING") {
    const sx = (Math.random() - 0.5) * world.shakePower;
    const sy = (Math.random() - 0.5) * world.shakePower;
    ctx.translate(sx, sy);
  }

  world.draw(ctx, width, height, groundY, timestamp);

  if (gameState === "PLAYING") {
    // Aparición escalonada de enemigos en la oleada
    if (enemiesToSpawn.length > 0) {
      spawnCooldown -= dt;
      if (spawnCooldown <= 0) {
        spawnNextEnemy();
        spawnCooldown = Math.max(28, 75 - wave * 3);
      }
    } else if (enemies.length === 0) {
      // Oleada completada
      writeSave();
      startWave(wave + 1);
    }

    player.update(dt, input, width, groundY, world.platforms, projectiles, audio, world);
    enemies.forEach((e) => e.update(dt, width, groundY, world.platforms, player, projectiles));
    projectiles.forEach((p) => p.update(dt, width, height));
    world.update(dt, groundY, player, player.magnetRange);

    checkCollisions();

    enemies = enemies.filter((e) => e.active);
    projectiles = projectiles.filter((p) => p.active);
    updateHUD();
  }

  if (gameState === "PLAYING" || gameState === "PAUSED") {
    enemies.forEach((e) => e.draw(ctx));
    player.draw(ctx);
    projectiles.forEach((p) => p.draw(ctx));
  }

  ctx.restore();
  input.endFrame();
  requestAnimationFrame(gameLoop);
}

updateHUD();
requestAnimationFrame(gameLoop);
