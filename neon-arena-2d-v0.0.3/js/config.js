export const CONFIG = {
  GROUND_HEIGHT: 76,
  GRAVITY: 0.62,
  PLAYER: {
    WIDTH: 40,
    HEIGHT: 40,
    CROUCH_HEIGHT: 22,
    BASE_SPEED: 5.0,
    JUMP_FORCE: -13.2,
    MAX_JUMPS: 2,
    DASH_SPEED: 14.5,
    DASH_DURATION: 10,    // frames
    DASH_COOLDOWN: 85,    // frames (~1.4s)
    BASE_HP: 100,
    BASE_DAMAGE: 18,
    BASE_COOLDOWN: 230,   // ms entre disparos
    COLOR: "#38bdf8"
  },
  PROJECTILE: {
    RADIUS: 6,
    SPEED: 11.5,
    COLOR: "#fbbf24"
  }
};

export const UPGRADES_CONFIG = [
  {
    id: "damage",
    name: "⚔️ Potencia de Fuego",
    desc: "+8 de daño por proyectil",
    baseCost: 25,
    costMult: 1.55,
    maxLevel: 20
  },
  {
    id: "multishot",
    name: "🔫 Cañón Múltiple",
    desc: "Nvl.1: Disparo doble | Nvl.2: Abanico triple",
    baseCost: 120,
    costMult: 3.2,
    maxLevel: 2
  },
  {
    id: "fireRate",
    name: "⚡ Cadencia Rápida",
    desc: "Dispara un 12% más rápido por nivel",
    baseCost: 35,
    costMult: 1.6,
    maxLevel: 10
  },
  {
    id: "maxHp",
    name: "❤️ Blindaje Vital",
    desc: "+25 de Vida máxima permanente",
    baseCost: 30,
    costMult: 1.5,
    maxLevel: 15
  },
  {
    id: "mobility",
    name: "👟 Propulsores",
    desc: "+8% velocidad y recarga de Dash más rápida",
    baseCost: 40,
    costMult: 1.65,
    maxLevel: 8
  },
  {
    id: "magnet",
    name: "🧲 Imán de Monedas",
    desc: "Atrae monedas desde mayor distancia",
    baseCost: 30,
    costMult: 1.6,
    maxLevel: 8
  }
];
