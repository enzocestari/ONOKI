// js/dungeons.js — Catálogo de mazmorras, configuración de etapas y gestor de oleadas

const DUNGEONS_DATA = [
  {
    id: 1,
    slug: "fosa_coralina",
    name: "Fosa Coralina",
    subtitle: "Aguas poco profundas · Nv. 1-3",
    universe: "abyss",
    universeLabel: "OCÉANO ABISAL",
    recommendedLevel: 1,
    unlockDungeonId: 1,
    sectors: 4,
    totalWaves: 4,
    sectorScreens: 1.15,
    maxActiveEnemies: 5,
    spawnCooldownFrames: 95,
    ambientFarmFrames: 240,
    enemyPool: ["crab", "jelly"],
    boss: {
      name: "REY TENAZA NEÓN",
      hp: 320,
      damage: 10,
      points: 900,
      goldCoins: 24,
      xpOrbs: 20
    },
    theme: {
      bgTop: "#041b33",
      bgBottom: "#020c1b",
      accent: "#00f3ff",
      gridColor: "rgba(0, 243, 255, 0.08)"
    },
    rewards: {
      goldMultiplier: 1.0,
      xpMultiplier: 1.0,
      firstClearBonusGold: 150
    },
    waves: [
      { wave: 1, spawnInterval: 1.5, enemies: [{ type: "crab", count: 4 }, { type: "jelly", count: 2 }] },
      { wave: 2, spawnInterval: 1.35, enemies: [{ type: "crab", count: 5 }, { type: "jelly", count: 4 }] },
      { wave: 3, spawnInterval: 1.2, enemies: [{ type: "crab", count: 4 }, { type: "jelly", count: 4 }, { type: "puffer", count: 2 }] },
      { wave: 4, spawnInterval: 1.1, isBossWave: true, enemies: [{ type: "crab", count: 3 }, { type: "jelly", count: 2 }, { type: "king_crab_boss", count: 1 }] }
    ]
  },
  {
    id: 2,
    slug: "arrecife_neon",
    name: "Arrecife Neón",
    subtitle: "Corrientes bioluminiscentes · Nv. 4-6",
    universe: "abyss",
    universeLabel: "OCÉANO ABISAL",
    recommendedLevel: 4,
    unlockDungeonId: 2,
    sectors: 4,
    totalWaves: 4,
    sectorScreens: 1.2,
    maxActiveEnemies: 5,
    spawnCooldownFrames: 88,
    ambientFarmFrames: 225,
    enemyPool: ["crab", "jelly", "puffer"],
    boss: {
      name: "GUARDIÁN ESPINADO",
      hp: 480,
      damage: 14,
      points: 1400,
      goldCoins: 32,
      xpOrbs: 26
    },
    theme: {
      bgTop: "#05263b",
      bgBottom: "#020b18",
      accent: "#22d3ee",
      gridColor: "rgba(34, 211, 238, 0.09)"
    },
    rewards: {
      goldMultiplier: 1.3,
      xpMultiplier: 1.25,
      firstClearBonusGold: 280
    },
    waves: [
      { wave: 1, spawnInterval: 1.4, enemies: [{ type: "jelly", count: 5 }, { type: "puffer", count: 3 }] },
      { wave: 2, spawnInterval: 1.25, enemies: [{ type: "crab", count: 5 }, { type: "eel", count: 3 }] },
      { wave: 3, spawnInterval: 1.15, enemies: [{ type: "puffer", count: 4 }, { type: "eel", count: 4 }, { type: "jelly", count: 4 }] },
      { wave: 4, spawnInterval: 1.0, isBossWave: true, enemies: [{ type: "eel", count: 2 }, { type: "king_crab_boss", count: 1 }] }
    ]
  },
  {
    id: 3,
    slug: "fosa_voltaica",
    name: "Fosa Voltaica",
    subtitle: "Corrientes de alta tensión · Nv. 7-10",
    universe: "abyss",
    universeLabel: "OCÉANO ABISAL",
    recommendedLevel: 7,
    unlockDungeonId: 3,
    sectors: 5,
    totalWaves: 5,
    sectorScreens: 1.25,
    maxActiveEnemies: 6,
    spawnCooldownFrames: 82,
    ambientFarmFrames: 210,
    enemyPool: ["jelly", "puffer", "eel"],
    boss: {
      name: "LEVIATÁN VOLTAICO",
      hp: 720,
      damage: 19,
      points: 2100,
      goldCoins: 42,
      xpOrbs: 34
    },
    theme: {
      bgTop: "#071638",
      bgBottom: "#030714",
      accent: "#38bdf8",
      gridColor: "rgba(56, 189, 248, 0.09)"
    },
    rewards: {
      goldMultiplier: 1.65,
      xpMultiplier: 1.55,
      firstClearBonusGold: 500
    },
    waves: [
      { wave: 1, spawnInterval: 1.35, enemies: [{ type: "jelly", count: 6 }, { type: "eel", count: 4 }] },
      { wave: 2, spawnInterval: 1.2, enemies: [{ type: "crab", count: 4 }, { type: "eel", count: 5 }, { type: "puffer", count: 3 }] },
      { wave: 3, spawnInterval: 1.1, enemies: [{ type: "jelly", count: 6 }, { type: "eel", count: 6 }] },
      { wave: 4, spawnInterval: 1.0, enemies: [{ type: "puffer", count: 4 }, { type: "eel", count: 6 }] },
      { wave: 5, spawnInterval: 0.95, isBossWave: true, enemies: [{ type: "jelly", count: 3 }, { type: "volt_leviathan_boss", count: 1 }] }
    ]
  },
  {
    id: 4,
    slug: "nucleo_abisal",
    name: "Núcleo Abisal",
    subtitle: "Zona extrema abisal · Nv. 11+",
    universe: "abyss",
    universeLabel: "OCÉANO ABISAL",
    recommendedLevel: 11,
    unlockDungeonId: 4,
    sectors: 5,
    totalWaves: 5,
    sectorScreens: 1.3,
    maxActiveEnemies: 6,
    spawnCooldownFrames: 76,
    ambientFarmFrames: 195,
    enemyPool: ["crab", "jelly", "puffer", "eel"],
    boss: {
      name: "OMEGA MEGALODÓN",
      hp: 1050,
      damage: 25,
      points: 3200,
      goldCoins: 56,
      xpOrbs: 44
    },
    theme: {
      bgTop: "#1a0b2e",
      bgBottom: "#06020d",
      accent: "#ff2a85",
      gridColor: "rgba(255, 42, 133, 0.09)"
    },
    rewards: {
      goldMultiplier: 2.35,
      xpMultiplier: 2.15,
      firstClearBonusGold: 1100
    },
    waves: [
      { wave: 1, spawnInterval: 1.15, enemies: [{ type: "eel", count: 6 }, { type: "puffer", count: 4 }] },
      { wave: 2, spawnInterval: 1.05, enemies: [{ type: "crab", count: 5 }, { type: "jelly", count: 5 }] },
      { wave: 3, spawnInterval: 0.95, enemies: [{ type: "eel", count: 6 }, { type: "puffer", count: 4 }] },
      { wave: 4, spawnInterval: 0.9, enemies: [{ type: "eel", count: 6 }, { type: "crab", count: 5 }] },
      { wave: 5, spawnInterval: 0.85, isBossWave: true, enemies: [{ type: "eel", count: 3 }, { type: "abyss_omega_boss", count: 1 }] }
    ]
  }
];

function getDungeonById(dungeonId) {
  if (typeof dungeonId === "number") {
    return DUNGEONS_DATA.find((d) => d.id === dungeonId) || DUNGEONS_DATA[0];
  }
  const asNum = Number(dungeonId);
  if (!Number.isNaN(asNum) && asNum > 0) {
    return DUNGEONS_DATA.find((d) => d.id === asNum) || DUNGEONS_DATA[0];
  }
  return DUNGEONS_DATA.find((d) => d.slug === dungeonId) || DUNGEONS_DATA[0];
}

function isDungeonUnlocked(dungeonId, maxDungeonUnlocked = 1) {
  const dungeon = getDungeonById(dungeonId);
  return (Number(maxDungeonUnlocked) || 1) >= dungeon.unlockDungeonId;
}

const DUNGEON_DATA = {
  DUNGEONS: DUNGEONS_DATA,

  getAll() {
    return DUNGEONS_DATA;
  },

  getDungeon(id) {
    return getDungeonById(id);
  },

  createEnemyConfig(dungeon, sector = 1, forcedType = null) {
    const d = dungeon || DUNGEONS_DATA[0];
    const pool = d.enemyPool || ["crab", "jelly", "puffer", "eel"];
    const kind = forcedType || pool[Math.floor(Math.random() * pool.length)];
    const mult = 1 + (d.id - 1) * 0.42 + (sector - 1) * 0.08;

    const specs = {
      crab: { flying: false, width: 42, height: 34, speed: 1.25, hp: 32, damage: 7, points: 55, preferredDist: 36 },
      jelly: { flying: true, width: 36, height: 40, speed: 1.05, hp: 26, damage: 8, points: 65, preferredDist: 175 },
      puffer: { flying: true, width: 38, height: 38, speed: 0.95, hp: 44, damage: 10, points: 80, preferredDist: 110 },
      eel: { flying: true, width: 48, height: 30, speed: 1.5, hp: 38, damage: 11, points: 90, preferredDist: 45 }
    };

    const s = specs[kind] || specs.crab;

    return {
      kind,
      universe: d.universe || "abyss",
      flying: s.flying,
      enemyLevel: d.id * 2 + sector - 2,
      width: s.width,
      height: s.height,
      speed: s.speed + d.id * 0.05,
      hp: Math.round(s.hp * mult),
      maxHp: Math.round(s.hp * mult),
      damage: Math.max(4, Math.round(s.damage * mult)),
      points: Math.round(s.points * mult),
      goldCount: 1 + Math.floor(d.id / 2),
      xpCount: 1 + Math.floor(d.id / 2),
      aggroRange: 390,
      preferredDist: s.preferredDist
    };
  },

  getDispersedSpawns(dungeon, bossTriggerX, floorY) {
    const d = dungeon || DUNGEONS_DATA[0];
    const count = 4 + d.id;
    const spawns = [];
    for (let i = 0; i < count; i++) {
      const ratio = (i + 1) / (count + 1);
      const x = Math.max(340, ratio * (bossTriggerX - 180));
      const sector = Math.max(1, Math.ceil(ratio * (d.sectors || 4)));
      const cfg = this.createEnemyConfig(d, sector);
      const y = cfg.flying
        ? Math.max(68, floorY - 105 - (i % 3) * 34)
        : floorY - cfg.height;
      spawns.push({ ...cfg, x, y });
    }
    return spawns;
  }
};

class DungeonManager {
  constructor() {
    this.currentDungeon = DUNGEONS_DATA[0];
    this.currentWaveIndex = 0;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.waveActive = false;
    this.dungeonCompleted = false;
    this.difficultyScale = 1;
    this.onWaveStarted = null;
    this.onDungeonCleared = null;
  }

  startDungeon(dungeonId, playerLevel = 1) {
    this.currentDungeon = getDungeonById(dungeonId);
    this.currentWaveIndex = 0;
    this.dungeonCompleted = false;
    const levelDiff = Math.max(0, playerLevel - this.currentDungeon.recommendedLevel);
    this.difficultyScale = 1 + levelDiff * 0.08;
    this.prepareWave(0);
    return this.currentDungeon;
  }

  prepareWave(waveIndex) {
    const waves = this.currentDungeon.waves;
    if (waveIndex >= waves.length) {
      this.waveActive = false;
      this.dungeonCompleted = true;
      this.spawnQueue = [];
      if (typeof this.onDungeonCleared === "function") {
        const nextId = Math.min(DUNGEONS_DATA.length, this.currentDungeon.id + 1);
        this.onDungeonCleared(this.currentDungeon, nextId);
      }
      return null;
    }

    this.currentWaveIndex = waveIndex;
    const waveConfig = waves[waveIndex];
    this.spawnQueue = [];

    for (const group of waveConfig.enemies) {
      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push(group.type);
      }
    }

    const bosses = this.spawnQueue.filter((t) => t.endsWith("_boss"));
    const regulars = this.spawnQueue.filter((t) => !t.endsWith("_boss"));
    for (let i = regulars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [regulars[i], regulars[j]] = [regulars[j], regulars[i]];
    }

    this.spawnQueue = [...regulars, ...bosses];
    this.spawnTimer = 0.35;
    this.waveActive = true;

    if (typeof this.onWaveStarted === "function") {
      this.onWaveStarted(this.getProgressInfo());
    }
    return waveConfig;
  }

  update(dt, activeEnemiesCount, spawnCallback) {
    let safeDt = typeof dt === "number" && !Number.isNaN(dt) ? dt : 1 / 60;
    if (safeDt > 1) safeDt = safeDt / 1000;
    safeDt = Math.min(0.05, Math.max(0, safeDt));

    if (!this.waveActive || this.dungeonCompleted) return;
    const waveConfig = this.currentDungeon.waves[this.currentWaveIndex];
    if (!waveConfig) return;

    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= safeDt;
      if (this.spawnTimer <= 0) {
        const nextEnemyType = this.spawnQueue.shift();
        if (typeof spawnCallback === "function") {
          spawnCallback(nextEnemyType, {
            scale: this.difficultyScale,
            goldMult: this.currentDungeon.rewards.goldMultiplier,
            xpMult: this.currentDungeon.rewards.xpMultiplier
          });
        }
        this.spawnTimer = waveConfig.spawnInterval;
      }
    } else if (activeEnemiesCount === 0) {
      this.prepareWave(this.currentWaveIndex + 1);
    }
  }

  getProgressInfo() {
    return {
      dungeonId: this.currentDungeon.id,
      dungeonName: this.currentDungeon.name,
      sector: Math.min(this.currentWaveIndex + 1, this.currentDungeon.totalWaves),
      currentWave: Math.min(this.currentWaveIndex + 1, this.currentDungeon.totalWaves),
      totalWaves: this.currentDungeon.totalWaves,
      remainingToSpawn: this.spawnQueue.length,
      isBossWave: Boolean(this.currentDungeon.waves[this.currentWaveIndex]?.isBossWave),
      completed: this.dungeonCompleted
    };
  }
}

if (typeof window !== "undefined") {
  window.DUNGEONS_DATA = DUNGEONS_DATA;
  window.DUNGEON_DATA = DUNGEON_DATA;
  window.getDungeonById = getDungeonById;
  window.isDungeonUnlocked = isDungeonUnlocked;
  window.DungeonManager = DungeonManager;
}
