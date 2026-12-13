class GameUI {
  constructor(onPauseToggle) {
    this.onPauseToggle = onPauseToggle || (() => {});
    this.player = null;
    this.selectedMapTanda = null;

    this.el = {
      hpFill: document.getElementById("hpFill"),
      hpNum: document.getElementById("hpNum"),
      lvlNum: document.getElementById("lvlNum"),
      xpFill: document.getElementById("xpFill"),
      mapProgressFill: document.getElementById("mapProgressFill"),
      goldNum: document.getElementById("goldNum"),
      activeWpnLabel: document.getElementById("activeWpnLabel"),
      spBadge: document.getElementById("spBadge"),
      waveNum: document.getElementById("waveNum"),
      scoreNum: document.getElementById("scoreNum"),
      bossHud: document.getElementById("bossHud"),
      bossTitle: document.querySelector("#bossHud .boss-title"),
      bossHpFill: document.getElementById("bossHpFill"),

      modalSkills: document.getElementById("modal-skills"),
      modalWeapons: document.getElementById("modal-weapons"),
      modalShop: document.getElementById("modal-shop"),
      modalMap: document.getElementById("modal-map"),

      spAvailable: document.getElementById("spAvailable"),
      statSummary: document.getElementById("statSummary"),
      skillsList: document.getElementById("skillsList"),

      weaponsGold: document.getElementById("weaponsGold"),
      weaponsList: document.getElementById("weaponsList"),

      shopGold: document.getElementById("shopGold"),
      shopItemsList: document.getElementById("shopItemsList"),

      mapList: document.getElementById("mapList"),

      newSlotsList: document.getElementById("newSlotsList"),
      continueSlotsList: document.getElementById("continueSlotsList"),
      rankingList: document.getElementById("rankingList")
    };

    window.uiSelectDungeonTab = (tanda) => {
      this.selectedMapTanda = tanda;
      this.renderMap();
    };
  }

  bind(player) {
    this.player = player;
  }

  openModal(type) {
    if (!this.player) return;
    this.closeModal(false);

    if (type === "skills") {
      this.renderSkills();
      this.el.modalSkills.classList.remove("hidden");
    } else if (type === "weapons") {
      this.renderWeapons();
      this.el.modalWeapons.classList.remove("hidden");
    } else if (type === "shop") {
      this.renderShop();
      this.el.modalShop.classList.remove("hidden");
    } else if (type === "map" && this.el.modalMap) {
      const activeDungeon = DUNGEON_DATA.getDungeon(window.currentDungeonId || 1);
      this.selectedMapTanda = activeDungeon.tanda || 1;
      this.renderMap();
      this.el.modalMap.classList.remove("hidden");
    }

    this.onPauseToggle(true);
  }

  closeModal(resumeGame = true) {
    this.el.modalSkills.classList.add("hidden");
    this.el.modalWeapons.classList.add("hidden");
    this.el.modalShop.classList.add("hidden");
    if (this.el.modalMap) {
      this.el.modalMap.classList.add("hidden");
    }
    if (resumeGame) {
      this.onPauseToggle(false);
    }
  }

  updateHud(dungeonLabel, score, progressRatio, boss) {
    const p = this.player;
    if (!p) return;

    const hpPct = Math.max(0, Math.min(100, (p.hp / Math.max(1, p.maxHp)) * 100));
    this.el.hpFill.style.width = `${hpPct}%`;
    this.el.hpNum.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;

    this.el.lvlNum.textContent = p.level;
    const xpPct = Math.max(0, Math.min(100, (p.xp / Math.max(1, p.xpToNext)) * 100));
    this.el.xpFill.style.width = `${xpPct}%`;

    const mapPct = Math.max(0, Math.min(100, (progressRatio || 0) * 100));
    this.el.mapProgressFill.style.width = `${mapPct}%`;

    this.el.goldNum.textContent = p.gold;

    if (p.equippedWeapon) {
      this.el.activeWpnLabel.textContent = `${p.equippedWeapon.name} +${p.equippedWeapon.level}`;
      this.el.activeWpnLabel.style.color = p.equippedWeapon.color || "#22d3ee";
    }

    if (p.skillPoints > 0) {
      this.el.spBadge.textContent = `+${p.skillPoints}`;
      this.el.spBadge.classList.remove("hidden");
    } else {
      this.el.spBadge.classList.add("hidden");
    }

    this.el.waveNum.textContent = dungeonLabel;
    this.el.scoreNum.textContent = score;

    if (boss && boss.hp > 0) {
      this.el.bossHud.classList.remove("hidden");
      if (this.el.bossTitle && boss.name) {
        this.el.bossTitle.textContent = `☠ ${boss.name} ☠`;
      }
      const bossPct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
      this.el.bossHpFill.style.width = `${bossPct}%`;
    } else {
      this.el.bossHud.classList.add("hidden");
    }
  }

  renderSkills() {
    const p = this.player;
    if (!p) return;

    this.el.spAvailable.textContent = p.skillPoints;

    this.el.statSummary.innerHTML = `
      <div><span>HP MAX</span><b>${p.maxHp}</b></div>
      <div><span>DAÑO</span><b>${p.totalDamage}</b></div>
      <div><span>DEFENSA</span><b>${p.defense}</b></div>
      <div><span>VELOC.</span><b>${p.speed.toFixed(1)}</b></div>
      <div><span>DISPARO</span><b>${(1000 / p.fireRate).toFixed(1)}/s</b></div>
    `;

    this.el.skillsList.innerHTML = GAME_DATA.SKILLS_LIST.map((sk) => {
      const lvl = p.skills[sk.key] || 0;
      const disabled = p.skillPoints <= 0 ? "disabled" : "";
      return `
        <div class="compact-card">
          <div class="card-info">
            <div class="card-title">${sk.icon} ${sk.name} <span class="lvl-pill">Nv.${lvl}</span></div>
            <div class="card-sub">${sk.desc}</div>
          </div>
          <div class="card-actions">
            <button class="btn-mini btn-cyan" type="button" ${disabled} onclick="window.uiUpgradeSkill('${sk.key}')">+1</button>
          </div>
        </div>
      `;
    }).join("");
  }

  renderWeapons() {
    const p = this.player;
    if (!p) return;

    this.el.weaponsGold.textContent = p.gold;

    this.el.weaponsList.innerHTML = p.inventory.map((wpn) => {
      const isEq = p.equippedWeapon && p.equippedWeapon.uid === wpn.uid;
      const dmg = GAME_DATA.getWeaponDamage(wpn) + p.skills.strength * 5;
      const cost = GAME_DATA.getWeaponUpgradeCost(wpn);
      const canUpgrade = p.gold >= cost;
      const wpnId = wpn.templateId || "base_blaster";
      const iconUrl =
        typeof SHARK_ASSET_CACHE !== "undefined"
          ? SHARK_ASSET_CACHE.getWeaponIconUrl(wpn)
          : wpn.imageSrc || "ArmaBase.jpg";

      return `
        <div class="compact-card ${isEq ? "active-card" : ""}">
          <div class="wpn-thumb">
            <img data-wpn-icon="${wpnId}" src="${iconUrl}" alt="${wpn.name}" />
          </div>
          <div class="card-info">
            <div class="card-title" style="color:${wpn.color}">${wpn.name} <span class="lvl-pill">+${wpn.level}</span></div>
            <div class="card-sub">Daño total: <b>${dmg}</b></div>
          </div>
          <div class="card-actions">
            ${
              isEq
                ? `<span class="eq-badge">EN MANO</span>`
                : `<button class="btn-mini btn-cyan" type="button" onclick="window.uiEquipWeapon('${wpn.uid}')">USAR</button>`
            }
            <button class="btn-mini btn-gold" type="button" ${canUpgrade ? "" : "disabled"} onclick="window.uiUpgradeWeapon('${wpn.uid}')">▲ ${cost}g</button>
          </div>
        </div>
      `;
    }).join("");
  }

  renderShop() {
    const p = this.player;
    if (!p) return;

    this.el.shopGold.textContent = p.gold;
    const potionCost = GAME_DATA.POTION_COST || 15;
    const potionDisabled = p.gold < potionCost || p.hp >= p.maxHp ? "disabled" : "";

    let html = `
      <div class="compact-card">
        <div class="wpn-thumb" style="font-size:16px">🧪</div>
        <div class="card-info">
          <div class="card-title" style="color:#4ade80">Poción Abisal (+60 HP)</div>
          <div class="card-sub">Restaura salud al instante</div>
        </div>
        <div class="card-actions">
          <button class="btn-mini btn-gold" type="button" ${potionDisabled} onclick="window.uiBuyPotion()">${potionCost}g</button>
        </div>
      </div>
    `;

    Object.values(GAME_DATA.WEAPONS).forEach((w) => {
      if (w.price <= 0) return;
      const owned = p.inventory.some((item) => item.templateId === w.id);
      const canBuy = !owned && p.gold >= w.price;
      const iconUrl =
        typeof SHARK_ASSET_CACHE !== "undefined"
          ? SHARK_ASSET_CACHE.getWeaponIconUrl(w)
          : w.imageSrc || `${w.id}.png`;

      html += `
        <div class="compact-card">
          <div class="wpn-thumb">
            <img data-wpn-icon="${w.id}" src="${iconUrl}" alt="${w.name}" />
          </div>
          <div class="card-info">
            <div class="card-title" style="color:${w.color}">${w.name}</div>
            <div class="card-sub">${w.desc}</div>
          </div>
          <div class="card-actions">
            <button class="btn-mini btn-gold" type="button" ${canBuy ? "" : "disabled"} onclick="window.uiBuyWeapon('${w.id}', ${w.price})">
              ${owned ? "COMPRADA" : `${w.price}g`}
            </button>
          </div>
        </div>
      `;
    });

    this.el.shopItemsList.innerHTML = html;
  }

  renderMap() {
    const p = this.player;
    if (!p || !this.el.mapList) return;

    const maxUnlocked = Math.max(1, p.maxDungeonUnlocked || 1);
    const activeId = window.currentDungeonId || 1;
    const activeTanda = this.selectedMapTanda || DUNGEON_DATA.getDungeon(activeId).tanda || 1;
    const tanda2Unlocked = maxUnlocked >= 6;

    const baseList = [...DUNGEON_DATA.DUNGEONS];
    if (maxUnlocked > baseList.length) {
      for (let id = baseList.length + 1; id <= maxUnlocked; id++) {
        baseList.push(DUNGEON_DATA.getDungeon(id));
      }
    }

    const filtered = baseList.filter((d) => (d.tanda || (d.id >= 6 ? 2 : 1)) === activeTanda);

    const tabsHtml = `
      <div style="display:flex;gap:6px;margin-bottom:8px;">
        <button
          class="btn-mini ${activeTanda === 1 ? "btn-cyan" : ""}"
          style="flex:1;padding:6px 8px;${activeTanda === 1 ? "" : "background:#0f172a;color:#94a3b8;border:1px solid #334155;"}"
          type="button"
          onclick="window.uiSelectDungeonTab(1)">
          🌊 TANDA 1 · ABISMO (M1-M5)
        </button>
        <button
          class="btn-mini ${activeTanda === 2 ? "btn-gold" : ""}"
          style="flex:1;padding:6px 8px;${activeTanda === 2 ? "" : "background:#0f172a;color:#c084fc;border:1px solid #581c87;"}"
          type="button"
          onclick="window.uiSelectDungeonTab(2)">
          ${tanda2Unlocked ? "🌌" : "🔒"} TANDA 2 · DIMENSIÓN ASTRAL (M6-M10)
        </button>
      </div>
    `;

    const cardsHtml = filtered
      .map((d) => {
        const unlocked = d.id <= maxUnlocked;
        const isCurrent = d.id === activeId;
        const accent = (d.theme && d.theme.floorLine) || "#22d3ee";
        const bossName = (d.boss && d.boss.name) || "Guardián";
        const uniTag = d.universe === "astral" ? "🌌 ASTRAL" : "🌊 ABISMO";

        let actionHtml = `<button class="btn-mini btn-cyan" type="button" disabled>🔒 BLOQ.</button>`;
        if (isCurrent) {
          actionHtml = `<span class="eq-badge">ACTUAL</span>`;
        } else if (unlocked) {
          actionHtml = `<button class="btn-mini btn-cyan" type="button" onclick="window.uiSelectDungeon(${d.id})">VIAJAR</button>`;
        }

        return `
          <div class="compact-card ${isCurrent ? "active-card" : ""}" style="${unlocked ? "" : "opacity:0.55"}">
            <div class="wpn-thumb" style="border-color:${accent};color:${accent};font-weight:900;font-size:13px">
              M${d.id}
            </div>
            <div class="card-info">
              <div class="card-title" style="color:${unlocked ? "#f8fafc" : "#94a3b8"}">
                ${d.name} <span class="lvl-pill" style="border-color:${accent};color:${accent}">${uniTag}</span>
              </div>
              <div class="card-sub">${d.subtitle} · Jefe: ${bossName}</div>
            </div>
            <div class="card-actions">
              ${actionHtml}
            </div>
          </div>
        `;
      })
      .join("");

    this.el.mapList.innerHTML = tabsHtml + cardsHtml;
  }

  renderSaveSlots(mode) {
    const saves = STORAGE_MANAGER.getSaves();

    if (mode === "new") {
      this.el.newSlotsList.innerHTML = saves.map((slot, idx) => {
        const sub = slot
          ? `Ocupada: ${slot.playerName} · Nv.${slot.level} · Mazmorra ${slot.dungeonId || 1}`
          : "Ranura vacía lista para iniciar";
        return `
          <div class="compact-card">
            <div class="card-info">
              <div class="card-title">RANURA ${idx + 1}</div>
              <div class="card-sub">${sub}</div>
            </div>
            <div class="card-actions">
              <button class="btn-mini btn-cyan" type="button" onclick="window.startNewInSlot(${idx})">
                ${slot ? "SOBRESCRIBIR" : "INICIAR"}
              </button>
            </div>
          </div>
        `;
      }).join("");
    } else {
      this.el.continueSlotsList.innerHTML = saves.map((slot, idx) => {
        if (!slot) {
          return `
            <div class="compact-card">
              <div class="card-info">
                <div class="card-title" style="color:#64748b">RANURA ${idx + 1} · VACÍA</div>
                <div class="card-sub">Sin partida guardada</div>
              </div>
              <div class="card-actions">
                <button class="btn-mini btn-cyan" type="button" disabled>VACÍA</button>
              </div>
            </div>
          `;
        }
        const dNum = slot.dungeonId || 1;
        return `
          <div class="compact-card active-card">
            <div class="card-info">
              <div class="card-title" style="color:#facc15">${slot.playerName} · Nv.${slot.level}</div>
              <div class="card-sub">Mazmorra ${dNum} · Oro: ${slot.gold}g · Pts: ${slot.score}</div>
            </div>
            <div class="card-actions">
              <button class="btn-mini btn-gold" type="button" onclick="window.loadFromSlot(${idx})">CARGAR</button>
            </div>
          </div>
        `;
      }).join("");
    }
  }

  renderRanking() {
    const list = STORAGE_MANAGER.getRanking();
    if (!list.length) {
      this.el.rankingList.innerHTML = `
        <div class="compact-card">
          <div class="card-info">
            <div class="card-title">Aún no hay puntajes registrados</div>
            <div class="card-sub">Completá una partida y guardá tu récord en el ranking.</div>
          </div>
        </div>
      `;
      return;
    }

    this.el.rankingList.innerHTML = list.map((row, idx) => `
      <div class="compact-card ${idx === 0 ? "active-card" : ""}">
        <div class="card-info">
          <div class="card-title">#${idx + 1} ${row.name}</div>
          <div class="card-sub">${row.progress || "Mazmorra 1"}</div>
        </div>
        <div class="card-actions">
          <span class="eq-badge" style="color:#facc15;font-size:12px">${row.score} PTS</span>
        </div>
      </div>
    `).join("");
  }
}
