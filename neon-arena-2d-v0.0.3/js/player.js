// player.js — Controlador de STREEX, físicas submarinas, armas sincronizadas y progresión

const SHARK_ASSET_CACHE = (() => {
  const cache = {
    started: false,
    sprites: {
      parado: { abajo: null, frente: null, arriba: null },
      correr: {
        abajo: [null, null],
        frente: [null, null],
        arriba: [null, null]
      }
    },
    weapons: {}
  };

  function isValidDrawable(img) {
    if (!img) return false;
    if (img instanceof HTMLCanvasElement) return img.width > 0 && img.height > 0;
    return Boolean(img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
  }

  function cleanAndCropSprite(img, maxDim = 160, options = {}) {
    const rawW = img.naturalWidth || img.width;
    const rawH = img.naturalHeight || img.height;
    if (!rawW || !rawH) return null;

    const scale = Math.max(rawW, rawH) > maxDim ? maxDim / Math.max(rawW, rawH) : 1;
    const w = Math.max(1, Math.round(rawW * scale));
    const h = Math.max(1, Math.round(rawH * scale));

    const rawCanvas = document.createElement("canvas");
    rawCanvas.width = w;
    rawCanvas.height = h;
    const rawCtx = rawCanvas.getContext("2d");
    rawCtx.imageSmoothingEnabled = false;
    rawCtx.drawImage(img, 0, 0, w, h);

    try {
      const imageData = rawCtx.getImageData(0, 0, w, h);
      const data = imageData.data;
      const total = w * h;
      const visited = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const corners = [0, w - 1, (h - 1) * w, (h - 1) * w + (w - 1)];
      let transparentCorners = 0;
      let whiteCorners = 0;

      for (const ci of corners) {
        const p = ci * 4;
        if (data[p + 3] < 25) {
          transparentCorners++;
        } else if (data[p] > 205 && data[p + 1] > 205 && data[p + 2] > 205) {
          whiteCorners++;
        }
      }

      const hasTransparentBg = transparentCorners >= 2;
      const isWhiteBg = !hasTransparentBg && whiteCorners >= 2;

      if (!hasTransparentBg) {
        const isBg = (i) => {
          const p = i * 4;
          if (data[p + 3] < 25) return true;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          if (isWhiteBg) {
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            return r > 195 && g > 195 && b > 195 && sat < 38;
          }
          return r < 38 && g < 38 && b < 38;
        };

        const push = (x, y) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const i = y * w + x;
          if (visited[i]) return;
          visited[i] = 1;
          if (isBg(i)) queue[tail++] = i;
        };

        for (let x = 0; x < w; x++) {
          push(x, 0);
          push(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          push(0, y);
          push(w - 1, y);
        }

        while (head < tail) {
          const i = queue[head++];
          data[i * 4 + 3] = 0;
          const x = i % w;
          const y = (i - x) / w;
          push(x + 1, y);
          push(x - 1, y);
          push(x, y + 1);
          push(x, y - 1);
        }

        if (isWhiteBg) {
          const toClear = [];
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const i = y * w + x;
              const p = i * 4;
              if (data[p + 3] === 0) continue;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const sat = Math.max(r, g, b) - Math.min(r, g, b);
              if (r > 165 && g > 165 && b > 165 && sat < 36) {
                const adjTransparent =
                  data[(i - 1) * 4 + 3] === 0 ||
                  data[(i + 1) * 4 + 3] === 0 ||
                  data[(i - w) * 4 + 3] === 0 ||
                  data[(i + w) * 4 + 3] === 0;
                if (adjTransparent) toClear.push(p);
              }
            }
          }
          for (const p of toClear) data[p + 3] = 0;
        }

        rawCtx.putImageData(imageData, 0, 0);
      }

      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX <= minX || maxY <= minY) {
        return rawCanvas;
      }

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      const cropped = document.createElement("canvas");
      cropped.width = cropW;
      cropped.height = cropH;
      const cropCtx = cropped.getContext("2d");
      cropCtx.imageSmoothingEnabled = false;

      if (options.flipX) {
        cropCtx.translate(cropW, 0);
        cropCtx.scale(-1, 1);
      }

      cropCtx.drawImage(rawCanvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
      return cropped;
    } catch (e) {
      return img;
    }
  }

  function loadFastParallel(baseNames, maxDim, onResolved, options = {}) {
    const names = Array.isArray(baseNames) ? baseNames : [baseNames];
    const primaryUrls = [];
    const fallbackUrls = [];

    if (options.directSrc) {
      primaryUrls.push(options.directSrc);
      primaryUrls.push(`${options.directSrc}?v=19`);
    }

    names.forEach((name) => {
      const cap = name.charAt(0).toUpperCase() + name.slice(1);
      primaryUrls.push(`${name}.png`);
      primaryUrls.push(`${name}.jpg`);
      primaryUrls.push(`${name}.png?v=19`);
      primaryUrls.push(`${name}.jpg?v=19`);
      fallbackUrls.push(`${name}.jpeg`);
      fallbackUrls.push(`${cap}.png`);
      fallbackUrls.push(`${cap}.jpg`);
      primaryUrls.push(`img/${name}.png`);
      primaryUrls.push(`img/${name}.jpg`);
      fallbackUrls.push(`img/${name}.jpeg`);
      fallbackUrls.push(`img/${cap}.png`);
      fallbackUrls.push(`img/${cap}.jpg`);
      fallbackUrls.push(`assets/img/${name}.png`);
      fallbackUrls.push(`assets/img/${name}.jpg`);
    });

    const uniquePrimary = [...new Set(primaryUrls)];
    const uniqueFallback = [...new Set(fallbackUrls)];
    let resolved = false;

    const probeBatch = (urls, onAllFailed) => {
      let pending = urls.length;
      if (pending === 0) {
        if (onAllFailed) onAllFailed();
        return;
      }

      urls.forEach((url) => {
        const img = new Image();
        img.onload = () => {
          if (resolved) return;
          const processed = cleanAndCropSprite(img, maxDim, options);
          if (processed) {
            resolved = true;
            onResolved(processed);
          }
        };
        img.onerror = () => {
          pending--;
          if (!resolved && pending <= 0 && onAllFailed) {
            onAllFailed();
          }
        };
        img.src = url;
      });
    };

    probeBatch(uniquePrimary, () => {
      if (!resolved) probeBatch(uniqueFallback, null);
    });
  }

  function createFallbackWeaponCanvas(wpn) {
    const c = document.createElement("canvas");
    c.width = 38;
    c.height = 18;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const type = (wpn && wpn.type) || "single";
    const body = (wpn && wpn.bodyColor) || "#334155";
    const glow = (wpn && wpn.color) || "#22d3ee";

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(3, 9, 6, 8);
    ctx.fillRect(1, 6, 4, 5);

    if (type === "bomb") {
      ctx.fillStyle = body;
      ctx.fillRect(4, 3, 26, 10);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(28, 2, 7, 12);
      ctx.fillStyle = glow;
      ctx.fillRect(9, 6, 16, 4);
    } else if (type === "shotgun") {
      ctx.fillStyle = body;
      ctx.fillRect(3, 4, 31, 7);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(14, 10, 12, 3);
      ctx.fillStyle = glow;
      ctx.fillRect(7, 6, 22, 3);
    } else if (type === "lightning") {
      ctx.fillStyle = body;
      ctx.fillRect(3, 4, 24, 7);
      ctx.fillStyle = glow;
      ctx.fillRect(8, 6, 24, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(26, 3, 4, 9);
      ctx.fillRect(32, 4, 4, 7);
    } else {
      ctx.fillStyle = body;
      ctx.fillRect(3, 4, 27, 7);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(5, 3, 22, 2);
      ctx.fillStyle = glow;
      ctx.fillRect(8, 6, 17, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(10, 7, 11, 1);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(30, 4, 5, 7);
      ctx.fillStyle = glow;
      ctx.fillRect(34, 5, 2, 5);
    }

    return c;
  }

  function drawableToIconUrl(drawable, fallbackSrc = "ArmaBase.jpg") {
    if (!drawable) return fallbackSrc;
    if (drawable instanceof HTMLImageElement) {
      return drawable.src || fallbackSrc;
    }
    if (drawable instanceof HTMLCanvasElement) {
      if (drawable.dataset && drawable.dataset.dataUrl) {
        return drawable.dataset.dataUrl;
      }
      try {
        const url = drawable.toDataURL("image/png");
        if (drawable.dataset) drawable.dataset.dataUrl = url;
        return url;
      } catch (_) {
        return fallbackSrc;
      }
    }
    return fallbackSrc;
  }

  function ensureWeaponLoaded(wpn) {
    if (!wpn) return null;

    const id = wpn.templateId || wpn.id || "base_blaster";
    const resolvedWpn =
      (typeof GAME_DATA !== "undefined" && GAME_DATA.WEAPONS && GAME_DATA.WEAPONS[id]) || wpn;

    if (!cache.weapons[id]) {
      cache.weapons[id] = {
        canvas: createFallbackWeaponCanvas(resolvedWpn),
        loading: true
      };

      const isBase = id === "base_blaster";
      const candidateNames = isBase
        ? ["ArmaBase", "armabase", "base_blaster", "arma_base"]
        : [id, id.toLowerCase(), `arma_${id.toLowerCase()}`];

      loadFastParallel(
        candidateNames,
        96,
        (loadedCanvas) => {
          cache.weapons[id].canvas = loadedCanvas;
          cache.weapons[id].loading = false;
          wpn.sprite = loadedCanvas;
          resolvedWpn.sprite = loadedCanvas;

          const freshUrl = drawableToIconUrl(loadedCanvas, resolvedWpn.imageSrc || `${id}.png`);
          if (typeof document !== "undefined") {
            document.querySelectorAll(`img[data-wpn-icon="${id}"]`).forEach((imgEl) => {
              imgEl.src = freshUrl;
              imgEl.style.display = "block";
            });
          }
        },
        { directSrc: resolvedWpn.imageSrc || null }
      );
    }

    wpn.sprite = cache.weapons[id].canvas;
    return wpn.sprite;
  }

  function getWeaponIconUrl(wpnOrId) {
    const wpn =
      typeof wpnOrId === "string"
        ? (typeof GAME_DATA !== "undefined" && GAME_DATA.WEAPONS && GAME_DATA.WEAPONS[wpnOrId]) || {
            templateId: wpnOrId
          }
        : wpnOrId;
    const id = (wpn && (wpn.templateId || wpn.id)) || "base_blaster";
    const fallbackSrc = (wpn && wpn.imageSrc) || (id === "base_blaster" ? "ArmaBase.jpg" : `${id}.png`);
    const drawable = ensureWeaponLoaded(wpn);
    return drawableToIconUrl(drawable, fallbackSrc);
  }

  function preloadAll() {
    if (cache.started) return;
    cache.started = true;

    if (typeof GAME_DATA !== "undefined" && GAME_DATA.WEAPONS) {
      Object.values(GAME_DATA.WEAPONS).forEach((w) => ensureWeaponLoaded(w));
    } else {
      ensureWeaponLoaded({ templateId: "base_blaster", imageSrc: "ArmaBase.jpg", color: "#22d3ee", bodyColor: "#334155" });
      ensureWeaponLoaded({ templateId: "ArmaEscopeta", imageSrc: "ArmaEscopeta.png", type: "shotgun", color: "#4ade80", bodyColor: "#14532d" });
      ensureWeaponLoaded({ templateId: "ArmaBombas", imageSrc: "ArmaBombas.png", type: "bomb", color: "#fb923c", bodyColor: "#7c2d12" });
      ensureWeaponLoaded({ templateId: "ArmaRayos", imageSrc: "ArmaRayos.png", type: "lightning", color: "#e879f9", bodyColor: "#4c1d95" });
    }

    loadFastParallel("tiburon_frente", 160, (c) => { cache.sprites.parado.frente = c; });
    loadFastParallel("tiburon_arriba", 160, (c) => { cache.sprites.parado.arriba = c; });
    loadFastParallel("tiburon_abajo", 160, (c) => { cache.sprites.parado.abajo = c; });

    loadFastParallel("tiburon_correr_1", 160, (c) => { cache.sprites.correr.frente[0] = c; });
    loadFastParallel("tiburon_correr_2", 160, (c) => { cache.sprites.correr.frente[1] = c; });

    loadFastParallel("tiburon_correr_arriba_1", 160, (c) => { cache.sprites.correr.arriba[0] = c; });
    loadFastParallel("tiburon_correr_arriba_2", 160, (c) => { cache.sprites.correr.arriba[1] = c; });

    loadFastParallel("tiburon_correr_abajo_1", 160, (c) => { cache.sprites.correr.abajo[0] = c; });
    loadFastParallel("tiburon_correr_abajo_2", 160, (c) => { cache.sprites.correr.abajo[1] = c; });
  }

  preloadAll();

  return {
    sprites: cache.sprites,
    preloadAll,
    ensureWeaponLoaded,
    getWeaponIconUrl,
    isValidDrawable
  };
})();

class Player {
  constructor(x, y) {
    this.width = 42;
    this.height = 58;
    this.radius = 22;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.aimAngle = 0;
    this.isCrouching = false;

    this.level = 1;
    this.xp = 0;
    this.xpToNext = 20;
    this.gold = 15;
    this.skillPoints = 1;
    this.maxDungeonUnlocked = 1;

    this.skills = {
      vitality: 0,
      defense: 0,
      strength: 0,
      agility: 0,
      fireRate: 0
    };

    const baseWeapon = GAME_DATA.createWeaponInstance("base_blaster", 1);
    SHARK_ASSET_CACHE.ensureWeaponLoaded(baseWeapon);
    this.inventory = [baseWeapon];
    this.equippedWeapon = baseWeapon;

    this.swapTimer = 0;
    this.swapDuration = 18;
    this.swapRingColor = "#22d3ee";
    this.upgradeBurstTimer = 0;

    this.onGround = false;
    this.jumpCount = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpHeld = false;
    this.dropThroughTimer = 0;

    this.dashTimer = 0;
    this.invulnTimer = 0;
    this.nextShotAllowedAt = 0;
    this.muzzleFlash = 0;
    this.weaponRecoil = 0;
    this.recoilAngle = 0;

    this.runAnimTime = 0;
    this.lastRunStep = -1;
    this.idleAnimTime = 0;
    this.doubleJumpAnimTimer = 0;
    this.jumpPushRings = [];
    this.squashX = 1;
    this.squashY = 1;
    this.afterimages = [];

    SHARK_ASSET_CACHE.preloadAll();
    this.sprites = SHARK_ASSET_CACHE.sprites;

    this.recalcStats(true);
  }

  get centerX() {
    return this.x + this.width * 0.5;
  }

  get centerY() {
    return this.y + this.height * 0.5;
  }

  unlockDungeon(dungeonId) {
    const id = Math.max(1, Number(dungeonId) || 1);
    if (id > (this.maxDungeonUnlocked || 1)) {
      this.maxDungeonUnlocked = id;
    }
  }

  exportState(playerName, dungeonMeta, score) {
    const dObj =
      typeof dungeonMeta === "object" && dungeonMeta !== null
        ? dungeonMeta
        : { id: Number(dungeonMeta) || 1, name: "Fosa Coralina", sector: 1 };

    const activeId = Number(dObj.id) || 1;
    const unlocked = Math.max(this.maxDungeonUnlocked || 1, activeId);

    return {
      playerName: playerName || "STREEX",
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext,
      gold: this.gold,
      skillPoints: this.skillPoints,
      maxDungeonUnlocked: unlocked,
      skills: { ...this.skills },
      inventory: this.inventory.map((w) => ({
        templateId: w.templateId,
        level: w.level
      })),
      equippedTemplateId: this.equippedWeapon ? this.equippedWeapon.templateId : "base_blaster",
      dungeonId: activeId,
      dungeonName: dObj.name || "Fosa Coralina",
      sector: dObj.sector || 1,
      score: score || 0,
      x: Math.round(this.x)
    };
  }

  importState(saved, floorY) {
    if (!saved) return;

    SHARK_ASSET_CACHE.preloadAll();
    this.sprites = SHARK_ASSET_CACHE.sprites;

    this.level = saved.level || 1;
    this.xp = saved.xp || 0;
    this.xpToNext = saved.xpToNext || 20;
    this.gold = saved.gold !== undefined ? saved.gold : 15;
    this.skillPoints = saved.skillPoints !== undefined ? saved.skillPoints : 1;
    this.maxDungeonUnlocked = Math.max(1, Number(saved.maxDungeonUnlocked || saved.dungeonId) || 1);

    if (saved.skills) {
      this.skills = {
        vitality: saved.skills.vitality || 0,
        defense: saved.skills.defense || 0,
        strength: saved.skills.strength || 0,
        agility: saved.skills.agility || 0,
        fireRate: saved.skills.fireRate || 0
      };
    }

    if (Array.isArray(saved.inventory) && saved.inventory.length > 0) {
      this.inventory = saved.inventory.map((item) => {
        const inst = GAME_DATA.createWeaponInstance(item.templateId || "base_blaster", item.level || 1);
        SHARK_ASSET_CACHE.ensureWeaponLoaded(inst);
        return inst;
      });
      const eq = this.inventory.find((w) => w.templateId === saved.equippedTemplateId);
      this.equippedWeapon = eq || this.inventory[0];
    } else {
      const baseWeapon = GAME_DATA.createWeaponInstance("base_blaster", 1);
      SHARK_ASSET_CACHE.ensureWeaponLoaded(baseWeapon);
      this.inventory = [baseWeapon];
      this.equippedWeapon = baseWeapon;
    }

    if (this.equippedWeapon) {
      SHARK_ASSET_CACHE.ensureWeaponLoaded(this.equippedWeapon);
    }

    if (typeof saved.x === "number") {
      this.x = Math.max(20, saved.x);
    }
    this.y = floorY - this.height;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.recalcStats(true);
  }

  recalcStats(fullHeal = false) {
    this.maxHp = 100 + this.skills.vitality * 20;
    this.defense = 1 + this.skills.defense * 2;
    this.speed = 3.6 + this.skills.agility * 0.3;
    this.jumpForce = 11.6 + this.skills.agility * 0.35;
    this.gravity = 0.56;
    this.maxFallSpeed = 13.5;

    const wpnDamage = this.equippedWeapon ? GAME_DATA.getWeaponDamage(this.equippedWeapon) : 16;
    this.totalDamage = wpnDamage + this.skills.strength * 5;

    const baseRate = this.equippedWeapon ? GAME_DATA.getWeaponFireRate(this.equippedWeapon) : 340;
    this.fireRate = Math.max(95, baseRate - this.skills.fireRate * 18);

    if (fullHeal || this.hp === undefined) {
      this.hp = this.maxHp;
    } else if (this.hp > this.maxHp) {
      this.hp = this.maxHp;
    }
  }

  upgradeSkill(skillKey) {
    if (this.skillPoints <= 0 || !(skillKey in this.skills)) return false;
    this.skills[skillKey]++;
    this.skillPoints--;
    this.upgradeBurstTimer = 24;
    const prevMax = this.maxHp;
    this.recalcStats(false);
    if (skillKey === "vitality") {
      this.hp += this.maxHp - prevMax;
    }
    return true;
  }

  triggerWeaponSwap(weapon) {
    if (weapon) {
      SHARK_ASSET_CACHE.ensureWeaponLoaded(weapon);
    }
    this.equippedWeapon = weapon;
    this.swapTimer = this.swapDuration;
    this.swapRingColor = weapon ? weapon.color : "#22d3ee";
    this.squashX = 0.88;
    this.squashY = 1.14;
    this.recalcStats(false);
    if (typeof SFX !== "undefined" && SFX.swap) SFX.swap();
  }

  equipWeaponByUid(uid) {
    const wpn = this.inventory.find((w) => w.uid === uid);
    if (!wpn) return null;
    if (this.equippedWeapon && this.equippedWeapon.uid === wpn.uid) return wpn;
    this.triggerWeaponSwap(wpn);
    return wpn;
  }

  cycleWeapon() {
    if (this.inventory.length <= 1) return null;
    const idx = this.inventory.findIndex(
      (w) => this.equippedWeapon && w.uid === this.equippedWeapon.uid
    );
    const next = this.inventory[(idx + 1) % this.inventory.length];
    this.triggerWeaponSwap(next);
    return next;
  }

  upgradeWeapon(uid) {
    const wpn = this.inventory.find((w) => w.uid === uid);
    if (!wpn) return false;
    const cost = GAME_DATA.getWeaponUpgradeCost(wpn);
    if (this.gold < cost) return false;
    this.gold -= cost;
    wpn.level++;
    this.upgradeBurstTimer = 24;
    this.recalcStats(false);
    return true;
  }

  addXp(amount) {
    this.xp += amount;
    let leveledUp = false;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.xpToNext = Math.round(this.xpToNext * 1.3 + 4);
      this.skillPoints += 1;
      this.upgradeBurstTimer = 28;
      this.recalcStats(true);
      leveledUp = true;
    }
    return leveledUp;
  }

  triggerAirDash(spawnBubble) {
    this.jumpCount = 3;
    this.dashTimer = 14;
    this.vx = this.facing * (this.speed * 2.85);
    this.vy = 0;
    this.squashX = 1.38;
    this.squashY = 0.72;
    if (typeof SFX !== "undefined" && SFX.dash) SFX.dash();
    if (spawnBubble) {
      for (let i = 0; i < 12; i++) {
        spawnBubble(
          this.x + this.width / 2,
          this.y + this.height * 0.55,
          -this.facing * (2.5 + Math.random() * 3.8),
          (Math.random() - 0.5) * 2.8
        );
      }
    }
  }

  getEffectiveAimAngle() {
    if (this.dashTimer > 0) return -0.15;
    if (this.onGround && this.aimAngle > Math.PI * 0.35) {
      return 0.35;
    }
    return this.aimAngle;
  }

  getAimPoseKey() {
    const eff = this.getEffectiveAimAngle();
    if (eff <= -0.45) return "arriba";
    if (eff >= 0.22) return "abajo";
    return "frente";
  }

  getCurrentSpriteData() {
    const poseKey = this.getAimPoseKey();
    const isRunning = this.onGround && Math.abs(this.vx) > 0.2;
    const runStep = isRunning ? Math.floor(this.runAnimTime) % 4 : 0;

    const standSprite =
      this.sprites.parado[poseKey] ||
      this.sprites.parado.frente ||
      this.sprites.parado.arriba ||
      this.sprites.parado.abajo;

    let chosen = null;

    if (isRunning) {
      const runPair = this.sprites.correr[poseKey] || [null, null];
      const f1 = runPair[0] || this.sprites.correr.frente[0];
      const f2 = runPair[1] || this.sprites.correr.frente[1];

      if (runStep === 0) {
        chosen = f1 || f2 || standSprite;
      } else if (runStep === 2) {
        chosen = standSprite || f2 || f1;
      } else {
        chosen = f2 || f1 || standSprite;
      }
    } else {
      chosen = standSprite;
    }

    return {
      sprite: chosen,
      poseKey,
      isRunning,
      runStep
    };
  }

  getPoseWeaponAnchor(poseKey, wpn, isRunning = false) {
    const type = wpn ? wpn.type : "single";
    const lenBonus = type === "lightning" ? 4 : type === "shotgun" ? 3 : 0;

    if (poseKey === "arriba") {
      return {
        x: isRunning ? 4 : 3,
        y: isRunning ? -39 : -41,
        angle: isRunning ? -0.95 : -1.18,
        drawW: 36 + lenBonus,
        muzzleLocalX: 33 + lenBonus,
        muzzleLocalY: -1
      };
    }

    if (poseKey === "abajo") {
      return {
        x: isRunning ? 0 : -1,
        y: isRunning ? -29 : -30,
        angle: isRunning ? 0.42 : 0.36,
        drawW: 36 + lenBonus,
        muzzleLocalX: 33 + lenBonus,
        muzzleLocalY: 0
      };
    }

    return {
      x: isRunning ? 0 : -2,
      y: isRunning ? -30 : -31,
      angle: 0,
      drawW: 36 + lenBonus,
      muzzleLocalX: 33 + lenBonus,
      muzzleLocalY: -1
    };
  }

  update(input, platforms, minWorldX, maxWorldX, floorY, spawnBubble) {
    this.idleAnimTime += 0.06;
    if (this.swapTimer > 0) this.swapTimer--;
    if (this.upgradeBurstTimer > 0) this.upgradeBurstTimer--;
    if (this.dashTimer > 0) this.dashTimer--;
    if (this.invulnTimer > 0) this.invulnTimer--;
    if (this.dropThroughTimer > 0) this.dropThroughTimer--;
    if (this.muzzleFlash > 0) this.muzzleFlash--;
    if (this.doubleJumpAnimTimer > 0) this.doubleJumpAnimTimer--;
    if (this.weaponRecoil > 0) this.weaponRecoil *= 0.7;
    if (this.recoilAngle > 0) this.recoilAngle *= 0.72;

    this.squashX += (1 - this.squashX) * 0.22;
    this.squashY += (1 - this.squashY) * 0.22;

    if (this.onGround) this.coyoteTimer = 7;
    else if (this.coyoteTimer > 0) this.coyoteTimer--;

    if (input.jump && !this.jumpHeld) this.jumpBufferTimer = 7;
    else if (this.jumpBufferTimer > 0) this.jumpBufferTimer--;

    if (input.turnDir && input.turnDir !== 0 && this.dashTimer <= 0) {
      this.facing = input.turnDir;
    }

    if (input.hasAim && typeof input.aimAngle === "number") {
      this.aimAngle += (input.aimAngle - this.aimAngle) * 0.65;
    } else {
      this.aimAngle += (0 - this.aimAngle) * 0.35;
    }

    this.isCrouching = this.onGround && input.down && Math.abs(this.vx) < 0.4;

    if (this.dashTimer > 0) {
      this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, alpha: 0.6 });
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= 0.065;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.jumpPushRings.length - 1; i >= 0; i--) {
      const ring = this.jumpPushRings[i];
      ring.rx += 2.2;
      ring.ry += 0.6;
      ring.y += 1.4;
      ring.life--;
      if (ring.life <= 0) this.jumpPushRings.splice(i, 1);
    }

    if (this.dashTimer > 0) {
      this.vx = this.facing * (this.speed * 2.85);
      this.vy = 0;
    } else {
      const moveAxis =
        typeof input.moveX === "number" && input.moveX !== 0
          ? input.moveX
          : (input.right ? 1 : 0) - (input.left ? 1 : 0);

      if (Math.abs(moveAxis) > 0.05) {
        this.facing = moveAxis > 0 ? 1 : -1;
        const accel = this.onGround ? 0.38 : 0.27;
        this.vx += (moveAxis * this.speed - this.vx) * accel;
      } else {
        const friction = this.onGround ? 0.72 : 0.88;
        this.vx *= friction;
        if (Math.abs(this.vx) < 0.1) this.vx = 0;
      }
    }

    if (input.down && input.jump && !this.jumpHeld && this.onGround) {
      this.dropThroughTimer = 12;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.y += 4;
    } else if (this.jumpBufferTimer > 0) {
      if (this.onGround || this.coyoteTimer > 0) {
        this.vy = -this.jumpForce;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumpCount = 1;
        this.dashTimer = 0;
        this.squashX = 0.78;
        this.squashY = 1.26;
        if (typeof SFX !== "undefined" && SFX.jump) SFX.jump(1);
      } else if (this.jumpCount === 1) {
        this.vy = -this.jumpForce * 0.96;
        this.jumpCount = 2;
        this.jumpBufferTimer = 0;
        this.dashTimer = 0;
        this.doubleJumpAnimTimer = 16;
        this.squashX = 1.28;
        this.squashY = 0.74;
        this.jumpPushRings.push({
          x: this.x + this.width / 2,
          y: this.y + this.height + 2,
          rx: 8,
          ry: 3,
          life: 14,
          maxLife: 14
        });
        if (typeof SFX !== "undefined" && SFX.jump) SFX.jump(2);
        if (spawnBubble) {
          for (let i = 0; i < 10; i++) {
            spawnBubble(
              this.x + this.width / 2,
              this.y + this.height,
              (Math.random() - 0.5) * 5,
              1.5 + Math.random() * 2.5
            );
          }
        }
      } else if (this.jumpCount === 2) {
        this.jumpBufferTimer = 0;
        this.triggerAirDash(spawnBubble);
      }
    }

    if (!input.jump && this.vy < -4.0 && this.dashTimer <= 0) {
      this.vy *= 0.78;
    }
    this.jumpHeld = input.jump;

    if (this.dashTimer <= 0) {
      this.vy = Math.min(this.vy + this.gravity, this.maxFallSpeed);
    }

    const wasOnGround = this.onGround;
    const prevBottom = this.y + this.height;
    this.x += this.vx;
    this.y += this.vy;

    if (this.x < minWorldX + 4) {
      this.x = minWorldX + 4;
      this.vx = 0;
    } else if (this.x + this.width > maxWorldX - 4) {
      this.x = maxWorldX - 4 - this.width;
      this.vx = 0;
    }

    this.onGround = false;
    for (const p of platforms) {
      const withinX = this.x + this.width * 0.8 > p.x && this.x + this.width * 0.2 < p.x + p.width;
      if (!withinX) continue;
      if (this.vy >= 0 && prevBottom <= p.y + 12 && this.y + this.height >= p.y) {
        if (p.oneWay && this.dropThroughTimer > 0) continue;
        this.y = p.y - this.height;
        this.vy = 0;
        this.onGround = true;
        this.jumpCount = 0;
      }
    }

    if (this.y + this.height >= floorY) {
      this.y = floorY - this.height;
      this.vy = 0;
      this.onGround = true;
      this.jumpCount = 0;
    }

    if (!wasOnGround && this.onGround) {
      this.squashX = 1.22;
      this.squashY = 0.80;
    }

    if (this.onGround && Math.abs(this.vx) > 0.2) {
      const stepRate = 0.075 + Math.abs(this.vx) * 0.038;
      this.runAnimTime += stepRate;
      const currentStep = Math.floor(this.runAnimTime) % 4;
      if (currentStep !== this.lastRunStep) {
        this.lastRunStep = currentStep;
        if (spawnBubble && (currentStep === 1 || currentStep === 2)) {
          spawnBubble(
            this.x + this.width / 2 - this.facing * 8,
            this.y + this.height - 2,
            -this.facing * 1.15,
            -0.75
          );
        }
      }
    } else {
      this.runAnimTime = 0;
      this.lastRunStep = -1;
    }
  }

  shoot(projectiles) {
    const now = Date.now();
    if (now < this.nextShotAllowedAt) return false;

    const wpn = this.equippedWeapon;
    if (!wpn) return false;

    wpn.shotCounter = (wpn.shotCounter || 0) + 1;
    const isPowerShot = wpn.shotCounter >= 3;
    if (isPowerShot) {
      wpn.shotCounter = 0;
    }

    const windupDelay = wpn.shotCounter === 2 ? Math.round(this.fireRate * 0.36) : 0;
    this.nextShotAllowedAt = now + this.fireRate + windupDelay;

    const type = wpn.type || "single";
    this.muzzleFlash = isPowerShot ? 8 : 5;
    this.weaponRecoil = isPowerShot ? 7.5 : (type === "shotgun" || type === "bomb" ? 5.5 : 3.8);
    this.recoilAngle = isPowerShot ? 0.08 : 0.04;
    if (typeof SFX !== "undefined" && SFX.shoot) SFX.shoot(type, isPowerShot);

    const poseKey = this.getAimPoseKey();
    const isRunning = this.onGround && Math.abs(this.vx) > 0.2;
    const anchor = this.getPoseWeaponAnchor(poseKey, wpn, isRunning);

    const shootLocalAngle = anchor.angle;
    const dirX = Math.cos(shootLocalAngle) * this.facing;
    const dirY = Math.sin(shootLocalAngle);
    const aimWorldAngle = Math.atan2(dirY, dirX);

    const crouchScaleY = this.isCrouching ? 0.84 : 1;
    const cosA = Math.cos(anchor.angle);
    const sinA = Math.sin(anchor.angle);
    const tipLocalX = anchor.x + (anchor.muzzleLocalX * cosA - anchor.muzzleLocalY * sinA);
    const tipLocalY = (anchor.y + (anchor.muzzleLocalX * sinA + anchor.muzzleLocalY * cosA)) * crouchScaleY;

    const muzzleX = this.x + this.width / 2 + this.facing * tipLocalX;
    const muzzleY = this.y + this.height + tipLocalY;

    if (type === "bomb") {
      const dmg = Math.round(this.totalDamage * (isPowerShot ? 1.6 : 1));
      const blast = (wpn.blastRadius + wpn.level * 8) * (isPowerShot ? 1.42 : 1.12);
      projectiles.push({
        kind: "bomb",
        isPower: isPowerShot,
        x: muzzleX,
        y: muzzleY,
        vx: dirX * wpn.speed * (isPowerShot ? 1.08 : 1),
        vy: dirY * wpn.speed - 2.7,
        gravity: 0.31,
        radius: isPowerShot ? 11.5 : 8.5,
        blastRadius: blast,
        damage: dmg,
        fuse: 95,
        fromPlayer: true,
        color: isPowerShot ? "#fef08a" : wpn.color
      });
    } else if (type === "lightning") {
      const boltCount = isPowerShot ? 3 : 1;
      const dmg = Math.round(this.totalDamage * (isPowerShot ? 1.45 : 1));
      for (let b = 0; b < boltCount; b++) {
        const spreadOffset = boltCount > 1 ? (b - 1) * 0.16 : 0;
        const randomAngle = aimWorldAngle + spreadOffset + (Math.random() - 0.5) * 0.28;
        projectiles.push({
          kind: "lightning",
          isPower: isPowerShot,
          thickness: isPowerShot ? 6 : 4,
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(randomAngle) * wpn.speed,
          vy: Math.sin(randomAngle) * wpn.speed,
          radius: isPowerShot ? 8 : 6,
          damage: dmg,
          chainLeft: (isPowerShot ? 2 : 1) + Math.floor(wpn.level / 2),
          fromPlayer: true,
          color: isPowerShot ? "#f0abfc" : wpn.color
        });
      }
    } else if (type === "shotgun") {
      const count = isPowerShot ? wpn.pellets + 2 : wpn.pellets;
      const dmg = Math.round(this.totalDamage * (isPowerShot ? 1.38 : 1));
      const pelletR = isPowerShot ? 7.8 : 5.8;
      for (let i = 0; i < count; i++) {
        const offset = i - (count - 1) / 2;
        const ang = aimWorldAngle + offset * (wpn.spread / Math.max(1, count - 1)) + (Math.random() - 0.5) * 0.04;
        const spd = wpn.speed * (0.94 + Math.random() * 0.12);
        projectiles.push({
          kind: "pellet",
          isPower: isPowerShot,
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: pelletR,
          damage: dmg,
          life: 38,
          fromPlayer: true,
          color: isPowerShot ? "#86efac" : wpn.color
        });
      }
      this.vx -= dirX * (isPowerShot ? 2.2 : 1.2);
    } else {
      const dmg = Math.round(this.totalDamage * (isPowerShot ? 1.65 : 1));
      projectiles.push({
        kind: "single",
        isPower: isPowerShot,
        x: muzzleX,
        y: muzzleY,
        vx: dirX * wpn.speed * (isPowerShot ? 1.15 : 1),
        vy: dirY * wpn.speed * (isPowerShot ? 1.15 : 1),
        radius: isPowerShot ? 9.5 : 5.8,
        damage: dmg,
        fromPlayer: true,
        color: isPowerShot ? "#67e8f9" : wpn.color
      });
    }
    return true;
  }

  takeDamage(rawAmount, source = null) {
    if (this.invulnTimer > 0 || this.dashTimer > 0) return 0;
    const mitigated = Math.max(1, Math.round(rawAmount - this.defense * 0.65));
    this.hp = Math.max(0, this.hp - mitigated);
    this.invulnTimer = 55;
    this.vy = -4.6;

    if (source && typeof source.x === "number") {
      const pushDir = this.centerX < source.x ? -1 : 1;
      this.vx = pushDir * 3.8;
    } else {
      this.vx = -this.facing * 3.6;
    }

    return mitigated;
  }

  drawSharkUpgradeSparkles(ctx) {
    const skillSum =
      (this.skills.vitality || 0) +
      (this.skills.defense || 0) +
      (this.skills.strength || 0) +
      (this.skills.agility || 0) +
      (this.skills.fireRate || 0);
    const rank = Math.max(0, (this.level - 1) + skillSum);
    if (rank <= 0 && this.upgradeBurstTimer <= 0) return;

    const cx = this.x + this.width / 2;

    ctx.save();

    if (this.upgradeBurstTimer > 0) {
      const p = 1 - this.upgradeBurstTimer / 28;
      ctx.strokeStyle = "#fef08a";
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, this.y + this.height - 2, 16 + p * 26, 5 + p * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (rank > 0) {
      const count = Math.min(7, 2 + Math.floor(rank / 2));
      const sparkleColor = rank >= 10 ? "#facc15" : rank >= 5 ? "#e879f9" : "#22d3ee";

      for (let i = 0; i < count; i++) {
        const phase = this.idleAnimTime * 1.45 + (i * Math.PI * 2) / count;
        const cycle = (this.idleAnimTime * 0.42 + i * 0.31) % 1;
        const sx = cx + Math.cos(phase) * (16 + (i % 2) * 5);
        const sy = this.y + this.height - 8 - cycle * (this.height + 6);
        const twinkle = 0.35 + Math.sin(phase * 2.2) * 0.35;

        ctx.globalAlpha = Math.max(0.15, twinkle * (1 - cycle * 0.6));
        ctx.fillStyle = i % 2 === 0 ? sparkleColor : "#ffffff";
        ctx.fillRect(Math.round(sx) - 1, Math.round(sy), 3, 1);
        ctx.fillRect(Math.round(sx), Math.round(sy) - 1, 1, 3);
      }
    }

    ctx.restore();
  }

  draw(ctx) {
    for (const ring of this.jumpPushRings) {
      ctx.save();
      ctx.strokeStyle = "#67e8f9";
      ctx.globalAlpha = ring.life / ring.maxLife;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y, ring.rx, ring.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const img of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = img.alpha * 0.52;
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.roundRect(img.x + 4, img.y + 8, this.width - 8, this.height - 14, 10);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();

    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer / 3) % 2 === 0 && this.dashTimer <= 0) {
      ctx.globalAlpha = 0.4;
    }

    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(this.x + this.width / 2, this.y + this.height, this.width * 0.44, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const { sprite: activeSprite, poseKey, isRunning, runStep } = this.getCurrentSpriteData();
    const idleBreath = !isRunning && this.onGround ? Math.sin(this.idleAnimTime) * 0.018 : 0;

    let bounceY = 0;
    let stepSquashX = 1;
    let stepSquashY = 1;
    if (isRunning) {
      if (runStep === 0) {
        bounceY = -2.2;
        stepSquashX = 0.98;
        stepSquashY = 1.02;
      } else if (runStep === 2) {
        bounceY = 0.8;
        stepSquashX = 1.03;
        stepSquashY = 0.97;
      } else {
        bounceY = -0.8;
      }
    }

    let djScaleX = 1;
    let djScaleY = 1;
    if (this.doubleJumpAnimTimer > 0) {
      const p = 1 - this.doubleJumpAnimTimer / 16;
      if (p < 0.4) {
        djScaleX = 1.24;
        djScaleY = 0.76;
      } else {
        djScaleX = 0.82;
        djScaleY = 1.24;
      }
    }

    const crouchScaleX = this.isCrouching ? 1.14 : 1;
    const crouchScaleY = this.isCrouching ? 0.84 : 1;

    const dashLean = this.dashTimer > 0 ? 0.52 : 0;
    const runTilt = isRunning
      ? (Math.abs(this.vx) / Math.max(3.6, this.speed)) * 0.055
      : 0;

    ctx.translate(this.x + this.width / 2, this.y + this.height + bounceY);
    if (this.facing === -1) ctx.scale(-1, 1);
    ctx.rotate(runTilt + dashLean);
    ctx.scale(
      this.squashX * stepSquashX * (1 - idleBreath * 0.4) * djScaleX * crouchScaleX,
      this.squashY * stepSquashY * (1 + idleBreath) * djScaleY * crouchScaleY
    );

    if (activeSprite) {
      ctx.imageSmoothingEnabled = false;
      const drawH = 66;
      const aspect =
        (activeSprite.naturalWidth || activeSprite.width) /
        (activeSprite.naturalHeight || activeSprite.height);
      const drawW = Math.round(drawH * aspect);
      ctx.drawImage(activeSprite, -drawW * 0.48, -drawH, drawW, drawH);
    } else {
      this.drawFallbackStreex(ctx);
    }

    if (this.equippedWeapon) {
      this.drawSynchronizedWeapon(ctx, this.equippedWeapon, poseKey, isRunning, runStep);
    }

    ctx.restore();

    this.drawSharkUpgradeSparkles(ctx);
  }

  drawSynchronizedWeapon(ctx, wpn, poseKey, isRunning, runStep) {
    ctx.save();

    let swapScale = 1;
    let swapAngle = 0;
    let swapOffsetX = 0;
    let swapOffsetY = 0;

    if (this.swapTimer > 0) {
      const progress = 1 - this.swapTimer / this.swapDuration;
      if (progress < 0.35) {
        const t = progress / 0.35;
        swapScale = 1 - t * 0.85;
        swapAngle = t * 0.75;
        swapOffsetX = -t * 10;
        swapOffsetY = t * 6;
      } else {
        const t = (progress - 0.35) / 0.65;
        const overshoot = Math.sin(t * Math.PI) * 0.28;
        swapScale = 0.15 + t * 0.85 + overshoot;
        swapAngle = (1 - t) * -0.55;
        swapOffsetX = (1 - t) * -8;
      }
    }

    const anchor = this.getPoseWeaponAnchor(poseKey, wpn, isRunning);
    const recoil = this.weaponRecoil;
    const stepBobY = isRunning && (runStep === 1 || runStep === 3) ? -0.8 : 0;

    const posX = anchor.x + swapOffsetX - recoil * Math.cos(anchor.angle);
    const posY = anchor.y + stepBobY + swapOffsetY - recoil * Math.sin(anchor.angle);

    ctx.translate(posX, posY);
    ctx.rotate(anchor.angle - this.recoilAngle + swapAngle);
    ctx.scale(swapScale, swapScale);

    if (this.swapTimer > 0) {
      const ringAlpha = this.swapTimer / this.swapDuration;
      ctx.save();
      ctx.strokeStyle = this.swapRingColor;
      ctx.globalAlpha = ringAlpha * 0.85;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(16, 0, (1 - ringAlpha) * 26 + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const weaponDrawable = SHARK_ASSET_CACHE.ensureWeaponLoaded(wpn);

    if (SHARK_ASSET_CACHE.isValidDrawable(weaponDrawable)) {
      ctx.imageSmoothingEnabled = false;
      const drawW = anchor.drawW;
      const wNat = weaponDrawable.naturalWidth || weaponDrawable.width;
      const hNat = weaponDrawable.naturalHeight || weaponDrawable.height;
      const aspect = hNat / wNat;
      const drawH = Math.max(15, Math.round(drawW * aspect));
      ctx.drawImage(weaponDrawable, -6, -drawH * 0.5, drawW, drawH);
    } else {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(-2, 1, 6, 8, 2);
      ctx.fill();

      ctx.fillStyle = wpn.bodyColor || "#334155";
      ctx.beginPath();
      ctx.roundRect(-5, -5, anchor.muzzleLocalX + 4, 9, 2.5);
      ctx.fill();

      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(-3, -6, anchor.muzzleLocalX - 2, 2.5);

      ctx.fillStyle = wpn.color || "#22d3ee";
      ctx.fillRect(2, -2, anchor.muzzleLocalX - 8, 3.5);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(4, -1, anchor.muzzleLocalX - 14, 1.5);

      ctx.fillStyle = "#1e293b";
      ctx.fillRect(anchor.muzzleLocalX - 3, -5, 4, 9);
    }

    const wpnLvl = wpn.level || 1;
    if (wpnLvl > 1) {
      const glintCount = Math.min(4, wpnLvl - 1);
      const glintColor = wpnLvl >= 5 ? "#fef08a" : wpn.color || "#22d3ee";
      ctx.save();
      for (let g = 0; g < glintCount; g++) {
        const t = (this.idleAnimTime * 1.8 + g * 1.6) % (Math.PI * 2);
        const gx = 4 + ((g + 0.5) / glintCount) * (anchor.muzzleLocalX - 8);
        const gy = Math.sin(t + g) * 5.5;
        const alpha = 0.4 + Math.cos(t * 2) * 0.4;
        ctx.globalAlpha = Math.max(0.15, alpha);
        ctx.fillStyle = g % 2 === 0 ? glintColor : "#ffffff";
        ctx.fillRect(Math.round(gx) - 1, Math.round(gy), 3, 1);
        ctx.fillRect(Math.round(gx), Math.round(gy) - 1, 1, 3);
      }
      ctx.restore();
    }

    const tipX = anchor.muzzleLocalX + 1;
    const tipY = anchor.muzzleLocalY;
    ctx.save();
    ctx.strokeStyle = wpn.color || "#22d3ee";
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX + 26, tipY);
    ctx.stroke();
    ctx.restore();

    if (this.muzzleFlash > 0) {
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(tipX, tipY, this.muzzleFlash > 5 ? 9.5 : 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = wpn.color || "#22d3ee";
      ctx.beginPath();
      ctx.arc(tipX, tipY, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawFallbackStreex(ctx) {
    const w = this.width;
    const h = this.height;
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.moveTo(-4, -h + 10);
    ctx.lineTo(-12, -h - 4);
    ctx.lineTo(4, -h + 10);
    ctx.fill();

    ctx.fillStyle = "#2563eb";
    ctx.fillRect(-w / 2 + 4, -h + 8, w - 8, h - 18);

    ctx.fillStyle = "#facc15";
    ctx.fillRect(-w / 2 + 6, -22, w - 12, 11);

    ctx.fillStyle = "#2563eb";
    ctx.fillRect(-13, -11, 9, 11);
    ctx.fillRect(4, -11, 9, 11);

    ctx.fillStyle = "#fff";
    ctx.fillRect(6, -h + 15, 7, 5);
    ctx.fillStyle = "#000";
    ctx.fillRect(10, -h + 16, 3, 3);
  }
}

if (typeof window !== "undefined") {
  window.SHARK_ASSET_CACHE = SHARK_ASSET_CACHE;
  window.Player = Player;
}
