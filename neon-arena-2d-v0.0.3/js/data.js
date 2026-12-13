window.GAME_DATA = (() => {
  const SKILLS_LIST = [
    {
      key: "vitality",
      name: "Vitalidad",
      icon: "❤️",
      desc: "+20 HP máximo por nivel"
    },
    {
      key: "strength",
      name: "Fuerza",
      icon: "💥",
      desc: "+5 daño base a todas las armas"
    },
    {
      key: "defense",
      name: "Defensa",
      icon: "🛡️",
      desc: "+2 armadura (reduce daño recibido)"
    },
    {
      key: "agility",
      name: "Agilidad",
      icon: "⚡",
      desc: "+velocidad de nado y altura de salto"
    },
    {
      key: "fireRate",
      name: "Cadencia",
      icon: "🔥",
      desc: "Dispara más rápido con cualquier arma"
    }
  ];

  const POTION_COST = 15;

  const WEAPONS = {
    base_blaster: {
      id: "base_blaster",
      name: "Blaster Base",
      type: "single",
      color: "#22d3ee",
      bodyColor: "#334155",
      baseDamage: 16,
      damagePerLevel: 6,
      fireRate: 340,
      speed: 10.5,
      price: 0,
      upgradeBaseCost: 15,
      imageSrc: "ArmaBase.jpg",
      desc: "Pulso plasma equilibrado. Cada 3 tiros lanza carga."
    },
    ArmaEscopeta: {
      id: "ArmaEscopeta",
      name: "Escopeta Coral",
      type: "shotgun",
      color: "#4ade80",
      bodyColor: "#14532d",
      baseDamage: 12,
      damagePerLevel: 5,
      fireRate: 550,
      speed: 9.8,
      pellets: 4,
      spread: 0.34,
      price: 35,
      upgradeBaseCost: 22,
      imageSrc: "ArmaEscopeta.png",
      desc: "Ráfaga de 4 perdigones abisales de corto alcance."
    },
    ArmaBombas: {
      id: "ArmaBombas",
      name: "Lanzabombas",
      type: "bomb",
      color: "#fb923c",
      bodyColor: "#7c2d12",
      baseDamage: 38,
      damagePerLevel: 13,
      fireRate: 670,
      speed: 7.8,
      blastRadius: 72,
      price: 65,
      upgradeBaseCost: 30,
      imageSrc: "ArmaBombas.png",
      desc: "Proyectil parabólico explosivo con daño de área."
    },
    ArmaRayos: {
      id: "ArmaRayos",
      name: "Cañón Tesla",
      type: "lightning",
      color: "#e879f9",
      bodyColor: "#4c1d95",
      baseDamage: 24,
      damagePerLevel: 8,
      fireRate: 420,
      speed: 12.2,
      price: 100,
      upgradeBaseCost: 40,
      imageSrc: "ArmaRayos.png",
      desc: "Rayo eléctrico rápido que salta entre enemigos."
    }
  };

  let uidCounter = 1;

  function resolveTemplate(templateId) {
    if (WEAPONS[templateId]) return WEAPONS[templateId];
    if (templateId === "shotgun") return WEAPONS.ArmaEscopeta;
    if (templateId === "bomb") return WEAPONS.ArmaBombas;
    if (templateId === "lightning") return WEAPONS.ArmaRayos;
    return WEAPONS.base_blaster;
  }

  function createWeaponInstance(templateId, level = 1) {
    const tpl = resolveTemplate(templateId);
    return {
      uid: `wpn_${Date.now()}_${uidCounter++}`,
      templateId: tpl.id,
      name: tpl.name,
      type: tpl.type,
      color: tpl.color,
      bodyColor: tpl.bodyColor,
      baseDamage: tpl.baseDamage,
      damagePerLevel: tpl.damagePerLevel,
      fireRate: tpl.fireRate,
      speed: tpl.speed,
      pellets: tpl.pellets || 1,
      spread: tpl.spread || 0,
      blastRadius: tpl.blastRadius || 60,
      level: Math.max(1, level),
      shotCounter: 0,
      imageSrc: tpl.imageSrc
    };
  }

  function getWeaponDamage(wpn) {
    if (!wpn) return 16;
    const tpl = resolveTemplate(wpn.templateId);
    const lvl = Math.max(1, wpn.level || 1);
    return Math.round((tpl.baseDamage || 16) + (lvl - 1) * (tpl.damagePerLevel || 6));
  }

  function getWeaponFireRate(wpn) {
    if (!wpn) return 340;
    const tpl = resolveTemplate(wpn.templateId);
    const lvl = Math.max(1, wpn.level || 1);
    return Math.max(110, Math.round((tpl.fireRate || 340) - (lvl - 1) * 10));
  }

  function getWeaponUpgradeCost(wpn) {
    const tpl = resolveTemplate(wpn ? wpn.templateId : "base_blaster");
    const lvl = Math.max(1, (wpn && wpn.level) || 1);
    return Math.round((tpl.upgradeBaseCost || 15) * Math.pow(1.38, lvl - 1));
  }

  return {
    SKILLS_LIST,
    POTION_COST,
    WEAPONS,
    createWeaponInstance,
    getWeaponDamage,
    getWeaponFireRate,
    getWeaponUpgradeCost
  };
})();

window.SFX = (() => {
  let audioCtx = null;

  function ensureCtx() {
    if (SFX.muted) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freqStart, freqEnd, duration, type = "sine", vol = 0.14, delay = 0) {
    const ctx = ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const SFX = {
    muted: false,

    init() {
      ensureCtx();
    },

    shoot(type = "single", isPower = false) {
      if (type === "bomb") {
        tone(220, 75, 0.16, "triangle", isPower ? 0.2 : 0.14);
      } else if (type === "lightning") {
        tone(980, 320, 0.11, "sawtooth", isPower ? 0.16 : 0.11);
      } else if (type === "shotgun") {
        tone(310, 65, 0.14, "square", isPower ? 0.18 : 0.12);
      } else {
        tone(isPower ? 760 : 580, isPower ? 210 : 180, 0.09, "triangle", isPower ? 0.17 : 0.11);
      }
    },

    jump(stage = 1) {
      if (stage === 2) {
        tone(340, 680, 0.13, "sine", 0.13);
      } else {
        tone(230, 470, 0.11, "sine", 0.12);
      }
    },

    dash() {
      tone(520, 140, 0.16, "sine", 0.16);
      tone(880, 240, 0.14, "triangle", 0.09, 0.01);
    },

    swap() {
      tone(420, 640, 0.08, "triangle", 0.11);
    },

    coin() {
      tone(920, 1320, 0.08, "sine", 0.12);
      tone(1320, 1560, 0.09, "sine", 0.1, 0.05);
    },

    explosion() {
      tone(150, 34, 0.32, "sawtooth", 0.22);
      tone(95, 28, 0.36, "triangle", 0.2);
    },

    levelUp() {
      tone(440, 554, 0.1, "triangle", 0.15, 0);
      tone(554, 659, 0.1, "triangle", 0.15, 0.09);
      tone(659, 880, 0.18, "triangle", 0.17, 0.18);
    },

    bossRoar() {
      tone(130, 46, 0.55, "sawtooth", 0.22);
      tone(92, 38, 0.6, "square", 0.14, 0.06);
    }
  };

  return SFX;
})();

window.STORAGE_MANAGER = (() => {
  const SAVES_KEY = "streex_abyss_saves_v2";
  const RANK_KEY = "streex_abyss_ranking_v2";

  function getSaves() {
    try {
      const raw = localStorage.getItem(SAVES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return [parsed[0] || null, parsed[1] || null, parsed[2] || null];
    } catch (_) {
      return [null, null, null];
    }
  }

  function saveSlot(slotIndex, data) {
    const saves = getSaves();
    saves[slotIndex] = {
      ...data,
      savedAt: new Date().toLocaleDateString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      })
    };
    try {
      localStorage.setItem(SAVES_KEY, JSON.stringify(saves));
    } catch (_) {}
  }

  function getRanking() {
    try {
      const raw = localStorage.getItem(RANK_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function addScore(name, score, progressText) {
    const cleanName = (name || "STREEX").trim().toUpperCase().slice(0, 12) || "STREEX";
    const list = getRanking();
    list.push({
      name: cleanName,
      score: Math.round(score || 0),
      progress: typeof progressText === "string" ? progressText : `Mazmorra ${progressText || 1}`
    });
    list.sort((a, b) => b.score - a.score);
    const top8 = list.slice(0, 8);
    try {
      localStorage.setItem(RANK_KEY, JSON.stringify(top8));
    } catch (_) {}
    return top8;
  }

  return {
    getSaves,
    saveSlot,
    getRanking,
    addScore
  };
})();
