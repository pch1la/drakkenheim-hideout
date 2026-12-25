/**
 * Drakkenheim Hideout — ApplicationV2 интерфейс (Обзор, Схрон, 7 Станций,
 * GM-конструктор рецептов, Бестиарий, Доска маршрутов, Экспорт/Импорт JSON).
 */

import {
  MODULE_ID,
  MATERIAL_GROUPS,
  DEFAULT_STATIONS,
  STATION_ORDER,
  TIER_LABELS,
  SECURITY_RATINGS
} from "./data-preset.mjs";

import {
  escapeHtml,
  isImageIconPath,
  resolveMaterialItemImg,
  resolveMaterialLibraryTarget,
  getHideoutState,
  getAllMaterials,
  getMaterialMap,
  canUserUpgrade,
  isBaseModeEnabled,
  canUserAccessStash,
  computeDeleriumStatus,
  resolveRecipeItemUuid,
  checkResourceAvailability,
  dispatchHideoutAction
} from "./state-manager.mjs";

const { ApplicationV2 } = foundry.applications.api;

function getDragData(event) {
  try {
    const fn = foundry.applications?.ux?.TextEditor?.implementation?.getDragEventData
      ?? TextEditor?.getDragEventData;
    return fn ? fn(event) : JSON.parse(event.dataTransfer?.getData("text/plain") || "{}");
  } catch {
    return {};
  }
}

async function confirmDialog(title, contentHtml) {
  const DialogV2 = foundry.applications?.api?.DialogV2;
  if (DialogV2?.confirm) {
    return await DialogV2.confirm({
      window: { title },
      content: contentHtml,
      yes: { label: "Подтвердить", icon: "fa-solid fa-check" },
      no: { label: "Отмена", icon: "fa-solid fa-xmark" },
      rejectClose: false
    });
  }
  return window.confirm(`${title}\n\n${contentHtml.replace(/<[^>]+>/g, " ")}`);
}

function getSelectableActors() {
  if (!game.actors) return [];
  const chars = game.actors
    .filter((a) => a.type === "character")
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  if (game.user.isGM) return chars;
  return chars.filter((a) => a.isOwner);
}

function renderMaterialIconHtml(mat, fallbackColor = "", isMini = false) {
  const icon = String(mat?.icon || "").trim();
  const cls = isMini ? "dh-mat-mini-img" : "dh-mat-img";
  if (isImageIconPath(icon)) {
    return `<img class="${cls}" src="${escapeHtml(icon)}" alt="${escapeHtml(mat?.name || "")}">`;
  }
  if (icon) {
    return `<i class="${escapeHtml(icon)}"${fallbackColor ? ` style="color:${fallbackColor};"` : ""}></i>`;
  }
  if (isImageIconPath(mat?.img)) {
    return `<img class="${cls}" src="${escapeHtml(mat.img)}" alt="${escapeHtml(mat?.name || "")}">`;
  }
  return `<i class="fa-solid fa-cube"${fallbackColor ? ` style="color:${fallbackColor};"` : ""}></i>`;
}

async function openMaterialEditor(material = null) {
  const existing = foundry.applications?.instances?.get("drakkenheim-material-editor");
  if (existing) {
    try { await existing.close(); } catch {}
  }
  const editor = new MaterialEditorApp({ material });
  editor.render({ force: true });
  return editor;
}

// =============================================================================
// ГЛАВНОЕ ОКНО УБЕЖИЩА (ApplicationV2)
// =============================================================================

export class DrakkenheimHideoutApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "drakkenheim-hideout-app",
    classes: ["drakkenheim-hideout"],
    window: {
      title: "Убежище партии — Драккенхейм",
      icon: "fa-solid fa-dungeon",
      resizable: true
    },
    position: {
      width: 1020,
      height: 740
    }
  };

  constructor(options = {}) {
    super(options);
    this._view = "dashboard";        // "dashboard" | "stash" | "station:<id>"
    this._selectedActorId = null;
    this._recipeTierTabs = {};       // stationId -> 1 | 2 | 3
    this._craftDest = "actor";       // "actor" | "stash"
    this._matFilter = "all";         // "all" | "craft" | "organic" | "trophy" | "drakkenheim"
    this._matSearch = "";
    this._removeOnDrop = true;
    this._editingRecipe = null;      // null | recipe draft object
    this._showBestiaryForm = false;
    this._showRouteForm = false;
    this._savedScrollTop = 0;
  }

  navigateTo(view) {
    this._view = view;
    this._editingRecipe = null;
    this._savedScrollTop = 0;
    this.render({ force: true });
  }

  openStation(stationId) {
    if (!DEFAULT_STATIONS[stationId]) {
      ui.notifications.warn(`Станция «${stationId}» не найдена.`);
      return;
    }
    this._view = `station:${stationId}`;
    this._editingRecipe = null;
    this._savedScrollTop = 0;
    this.render({ force: true });
  }

  _resolveActorId() {
    const actors = getSelectableActors();
    if (this._selectedActorId && actors.some((a) => a.id === this._selectedActorId)) {
      return this._selectedActorId;
    }
    if (!game.user.isGM && game.user.character && actors.some((a) => a.id === game.user.character.id)) {
      this._selectedActorId = game.user.character.id;
      return this._selectedActorId;
    }
    const controlled = canvas?.tokens?.controlled?.[0]?.actor;
    if (controlled && actors.some((a) => a.id === controlled.id)) {
      this._selectedActorId = controlled.id;
      return this._selectedActorId;
    }
    this._selectedActorId = actors[0]?.id ?? "";
    return this._selectedActorId;
  }

  async _prepareContext() {
    const state = getHideoutState();
    const actors = getSelectableActors();
    const selectedActorId = this._resolveActorId();
    const selectedActor = actors.find((a) => a.id === selectedActorId) ?? null;
    const rad = computeDeleriumStatus(state);
    const perimeterTier = state.stations.perimeter?.tier ?? 0;
    const security = SECURITY_RATINGS[perimeterTier] ?? SECURITY_RATINGS[0];

    return {
      isGM: game.user.isGM,
      state,
      actors,
      selectedActor,
      selectedActorId,
      rad,
      security,
      perimeterTier,
      baseMode: isBaseModeEnabled(),
      stashOpen: canUserAccessStash(),
      canUpgrade: canUserUpgrade(),
      allMaterials: getAllMaterials(state),
      matMap: getMaterialMap(state)
    };
  }

  // ---------------------------------------------------------------------------
  // РЕНДЕР: ЛЕВАЯ ПАНЕЛЬ + ШАПКА + КОНТЕНТ
  // ---------------------------------------------------------------------------
  async _renderHTML(ctx) {
    const contentEl = this.element?.querySelector(".dh-main-scroll");
    if (contentEl) this._savedScrollTop = contentEl.scrollTop;

    const root = document.createElement("div");
    root.className = "dh-shell";

    const activeStationId = this._view.startsWith("station:") ? this._view.slice(8) : null;

    // Боковая навигация
    const navStationsHtml = STATION_ORDER.map((sid) => {
      const meta = DEFAULT_STATIONS[sid];
      const tier = ctx.state.stations[sid]?.tier ?? 0;
      const isActive = activeStationId === sid;
      return `
        <button type="button" class="dh-nav-item ${isActive ? "is-active" : ""}" data-nav="station:${sid}">
          <span class="dh-nav-icon" style="color:${meta.accent};"><i class="${meta.icon}"></i></span>
          <span class="dh-nav-label">${escapeHtml(meta.shortName)}</span>
          <span class="dh-tier-chip tier-${tier}">Т${tier}</span>
        </button>`;
    }).join("");

    // Селектор актёра
    const actorSelectHtml = ctx.actors.length
      ? `<select class="dh-actor-select" data-action="select-actor" title="Активный персонаж (для получения предметов, действий и синхронизации золота)">
          ${ctx.actors.map((a) => `<option value="${a.id}" ${a.id === ctx.selectedActorId ? "selected" : ""}>${escapeHtml(a.name)}</option>`).join("")}
         </select>`
      : `<span class="dh-no-actor">Нет персонажей</span>`;

    // Основной контент выбранного экрана
    let mainHtml = "";
    if (this._view === "dashboard") {
      mainHtml = this._renderDashboard(ctx);
    } else if (this._view === "stash") {
      mainHtml = this._renderStash(ctx);
    } else if (activeStationId && DEFAULT_STATIONS[activeStationId]) {
      mainHtml = this._renderStation(ctx, activeStationId);
    } else {
      mainHtml = this._renderDashboard(ctx);
    }

    // Модальный конструктор рецепта (если открыт ГМом)
    const recipeModalHtml = (ctx.isGM && this._editingRecipe)
      ? this._renderRecipeEditorModal(ctx, this._editingRecipe)
      : "";

    root.innerHTML = `
      <aside class="dh-sidebar">
        <div class="dh-brand">
          <div class="dh-brand-crest"><i class="fa-solid fa-dungeon"></i></div>
          <div class="dh-brand-text">
            <div class="dh-brand-title">УБЕЖИЩЕ</div>
            <div class="dh-brand-sub">Драккенхейм</div>
          </div>
        </div>

        <nav class="dh-nav">
          <button type="button" class="dh-nav-item ${this._view === "dashboard" ? "is-active" : ""}" data-nav="dashboard">
            <span class="dh-nav-icon"><i class="fa-solid fa-compass"></i></span>
            <span class="dh-nav-label">Обзор базы</span>
          </button>
          <button type="button" class="dh-nav-item ${this._view === "stash" ? "is-active" : ""}" data-nav="stash">
            <span class="dh-nav-icon"><i class="fa-solid fa-boxes-stacked"></i></span>
            <span class="dh-nav-label">Общий Схрон</span>
            <span class="dh-count-pill">${ctx.state.stashItems.length}</span>
          </button>

          <div class="dh-nav-divider">Станции и верстаки</div>
          ${navStationsHtml}
        </nav>

        <div class="dh-sidebar-foot">
          ${ctx.isGM ? `
            <button type="button" class="dh-mode-btn ${ctx.baseMode ? "is-base" : "is-raid"}" data-action="toggle-base-mode" title="Переключить режим База / Руины">
              <i class="fa-solid ${ctx.baseMode ? "fa-house-chimney" : "fa-skull-crossbones"}"></i>
              <span>${ctx.baseMode ? "Режим Базы" : "Отряд в руинах"}</span>
            </button>
            <button type="button" class="dh-foot-btn" data-action="open-config">
              <i class="fa-solid fa-file-code"></i> JSON Экспорт / Импорт
            </button>
          ` : `
            <div class="dh-mode-pill ${ctx.baseMode ? "is-base" : "is-raid"}">
              <i class="fa-solid ${ctx.baseMode ? "fa-house-chimney" : "fa-skull-crossbones"}"></i>
              <span>${ctx.baseMode ? "Отряд на базе" : "Отряд в руинах"}</span>
            </div>
          `}
        </div>
      </aside>

      <div class="dh-main">
        <header class="dh-topbar">
          <div class="dh-topbar-left">
            <div class="dh-base-title-wrap">
              <h1 class="dh-base-name">${escapeHtml(ctx.state.baseName)}</h1>
              ${ctx.isGM ? `<button type="button" class="dh-icon-btn" data-action="rename-base" title="Переименовать базу"><i class="fa-solid fa-pen"></i></button>` : ""}
            </div>
          </div>

          <div class="dh-topbar-metrics">
            <div class="dh-metric-pill ${ctx.security.cls}" title="${escapeHtml(ctx.security.desc)}">
              <i class="fa-solid fa-shield-halved"></i>
              <span>${ctx.security.short}</span>
            </div>
            <div class="dh-metric-pill is-gold" title="Общая Казна убежища">
              <i class="fa-solid fa-coins"></i>
              <span class="dh-num">${ctx.state.treasuryGp} зм</span>
            </div>
            <div class="dh-metric-pill rad-${ctx.rad.level}" title="${escapeHtml(ctx.rad.message)}">
              <i class="fa-solid fa-radiation"></i>
              <span class="dh-num">${ctx.rad.shards} оск. / ${ctx.rad.crystals} кр.</span>
            </div>
            <div class="dh-actor-box">
              <i class="fa-solid fa-user-shield"></i>
              ${actorSelectHtml}
            </div>
          </div>
        </header>

        <div class="dh-main-scroll">
          ${mainHtml}
        </div>
      </div>

      ${recipeModalHtml}
    `;

    return root;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
    const scroller = content.querySelector(".dh-main-scroll");
    if (scroller && this._savedScrollTop > 0) {
      scroller.scrollTop = this._savedScrollTop;
    }
  }

  // ---------------------------------------------------------------------------
  // ЭКРАН 1: ОБЗОР БАЗЫ (ДАШБОРД)
  // ---------------------------------------------------------------------------
  _renderDashboard(ctx) {
    const { state, rad, security, selectedActor } = ctx;
    const actorGp = selectedActor ? Math.max(0, Number(selectedActor.system?.currency?.gp ?? 0)) : 0;

    const stationCardsHtml = STATION_ORDER.map((sid) => {
      const meta = DEFAULT_STATIONS[sid];
      const tier = state.stations[sid]?.tier ?? 0;
      const tierInfo = tier > 0 ? meta.tiers[tier] : null;
      const pips = [1, 2, 3].map((n) => `<span class="dh-pip ${tier >= n ? "is-on" : ""}" style="${tier >= n ? `background:${meta.accent}; border-color:${meta.accent};` : ""}"></span>`).join("");

      return `
        <div class="dh-station-card tier-${tier}" data-nav="station:${sid}">
          <div class="dh-sc-top">
            <div class="dh-sc-emblem" style="border-color:${meta.accent}66; color:${meta.accent};">
              <i class="${meta.icon}"></i>
            </div>
            <div class="dh-sc-head">
              <div class="dh-sc-name">${escapeHtml(meta.name)}</div>
              <div class="dh-sc-sub">${escapeHtml(meta.subtitle)}</div>
            </div>
            <div class="dh-sc-tier">
              <span class="dh-tier-chip tier-${tier}">Т${tier}</span>
              <div class="dh-pips">${pips}</div>
            </div>
          </div>
          <div class="dh-sc-body">
            ${tierInfo
              ? `<div class="dh-sc-tier-name">${escapeHtml(tierInfo.name)}</div>
                 <div class="dh-sc-passive">${escapeHtml(tierInfo.passive)}</div>`
              : `<div class="dh-sc-unbuilt">Ещё не построена. Нажмите, чтобы увидеть требования Тира 1.</div>`}
          </div>
        </div>`;
    }).join("");

    const logHtml = state.activityLog?.length
      ? state.activityLog.slice(0, 8).map((line) => `<li>${escapeHtml(line)}</li>`).join("")
      : `<li class="dh-muted">Журнал убежища пока пуст.</li>`;

    return `
      <div class="dh-dashboard">
        ${rad.level === "danger" ? `
          <div class="dh-rad-alert">
            <i class="fa-solid fa-radiation"></i>
            <div>
              <strong>ОПАСНЫЙ ФОН ДЕЛЕРИУМА В СХРОНЕ!</strong>
              <div>${escapeHtml(rad.message)}</div>
            </div>
            <button type="button" class="dh-btn btn-octarine" data-nav="station:vault">К Свинцовому схрону</button>
          </div>` : ""}

        <div class="dh-kpi-grid">
          <!-- Карточка 1: Защита дома -->
          <div class="dh-kpi-card">
            <div class="dh-kpi-head">
              <span><i class="fa-solid fa-shield-halved"></i> Уровень защиты дома</span>
              <span class="dh-sec-badge ${security.cls}">${security.label}</span>
            </div>
            <div class="dh-kpi-desc">${escapeHtml(security.desc)}</div>
            <button type="button" class="dh-btn btn-subtle" data-nav="station:perimeter">
              Управлять периметром →
            </button>
          </div>

          <!-- Карточка 2: Казна базы -->
          <div class="dh-kpi-card kpi-gold">
            <div class="dh-kpi-head">
              <span><i class="fa-solid fa-coins"></i> Казна базы</span>
              <span class="dh-kpi-big dh-num">${state.treasuryGp} зм</span>
            </div>
            <div class="dh-treasury-controls">
              <input type="number" min="1" step="1" value="50" name="treasuryAmount" placeholder="Сумма зм">
              <button type="button" class="dh-btn btn-gold" data-action="treasury-deposit" title="Положить золото в Казну">+ Внести</button>
              <button type="button" class="dh-btn btn-danger-soft" data-action="treasury-withdraw" title="Забрать золото из Казны">− Забрать</button>
            </div>
            <label class="dh-check-inline">
              <input type="checkbox" name="syncActorGold" ${selectedActor ? "checked" : "disabled"}>
              <span>Связать с кошельком ${selectedActor ? `<b>${escapeHtml(selectedActor.name)}</b> (${actorGp} зм)` : "персонажа"}</span>
            </label>
          </div>

          <!-- Карточка 3: Фон делериума -->
          <div class="dh-kpi-card kpi-delerium rad-${rad.level}">
            <div class="dh-kpi-head">
              <span><i class="fa-solid fa-gem"></i> Фон делериума в Схроне</span>
              <span class="dh-tier-chip tier-${rad.vaultTier}">Схрон Т${rad.vaultTier}</span>
            </div>
            <div class="dh-rad-numbers">
              <div><span>Пыль:</span> <strong class="dh-num">${rad.dust}</strong></div>
              <div><span>Осколки:</span> <strong class="dh-num">${rad.shards} / ${Number.isFinite(rad.maxShards) ? rad.maxShards : "∞"}</strong></div>
              <div><span>Кристаллы:</span> <strong class="dh-num">${rad.crystals} / ${Number.isFinite(rad.maxCrystals) ? rad.maxCrystals : "∞"}</strong></div>
            </div>
            <div class="dh-kpi-desc">${escapeHtml(rad.message)}</div>
          </div>
        </div>

        <div class="dh-section-head">
          <h2><i class="fa-solid fa-hammer"></i> Станции убежища (7 верстаков)</h2>
          <span class="dh-muted">Кликните по любой станции для действий, крафта и улучшений</span>
        </div>

        <div class="dh-stations-grid">
          ${stationCardsHtml}
        </div>

        <div class="dh-log-panel">
          <div class="dh-log-title"><i class="fa-solid fa-scroll"></i> Последние события базы</div>
          <ul>${logHtml}</ul>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // ЭКРАН 2: ОБЩИЙ СХРОН (МАТЕРИАЛЫ + DRAG & DROP ПРЕДМЕТОВ D&D)
  // ---------------------------------------------------------------------------
  _renderStash(ctx) {
    const { state, isGM, stashOpen, allMaterials, selectedActor } = ctx;
    const query = this._matSearch.trim().toLowerCase();

    const groupsHtml = MATERIAL_GROUPS
      .filter((g) => this._matFilter === "all" || this._matFilter === g.id)
      .map((g) => {
        const mats = allMaterials.filter((m) => {
          if (m.group !== g.id) return false;
          if (!query) return true;
          return m.name.toLowerCase().includes(query) || (m.short || "").toLowerCase().includes(query);
        });
        if (!mats.length) return "";

        const cards = mats.map((m) => {
          const count = state.materials[m.id] ?? 0;
          const metaTooltip = [
            m.short || "",
            `Цена: ${m.priceGp ?? 0} зм • Вес: ${m.weight ?? 0.5} фнт`,
            m.itemUuid ? `Item UUID: ${m.itemUuid}` : "Не привязан к библиотеке"
          ].filter(Boolean).join("\n");

          return `
            <div class="dh-mat-card ${count > 0 ? "has-stock" : ""}" title="${escapeHtml(metaTooltip)}">
              <div class="dh-mat-icon" style="color:${g.color};">
                ${renderMaterialIconHtml(m, g.color)}
              </div>
              <div class="dh-mat-info">
                <div class="dh-mat-name">
                  <span>${escapeHtml(m.name)}</span>
                  ${m.itemUuid ? `<span class="dh-mat-link-dot" title="Привязан Item: ${escapeHtml(m.itemUuid)}"><i class="fa-solid fa-link"></i></span>` : ""}
                </div>
                <div class="dh-mat-desc">${escapeHtml(m.short || "")}</div>
              </div>
              <div class="dh-mat-controls">
                <button type="button" class="dh-step-btn" data-action="mat-step" data-mat="${m.id}" data-delta="-1" ${(!stashOpen || count <= 0) ? "disabled" : ""} title="Убрать 1">−</button>
                <span class="dh-mat-qty dh-num">${count}</span>
                <button type="button" class="dh-step-btn" data-action="mat-step" data-mat="${m.id}" data-delta="1" ${!stashOpen ? "disabled" : ""} title="Добавить 1">+</button>
                ${isGM ? `<button type="button" class="dh-step-btn is-plus5" data-action="mat-step" data-mat="${m.id}" data-delta="5" title="Добавить +5">+5</button>` : ""}
                <button type="button" class="dh-step-btn is-spawn" data-action="mat-spawn" data-mat="${m.id}"
                  ${(!isGM && (!stashOpen || count <= 0 || !selectedActor)) ? "disabled" : ""}
                  title="${isGM ? "Выдать предмет из библиотеки (для инвентаря/рюкзака)" : "Забрать 1 шт. как предмет на лист персонажа"}">
                  <i class="fa-solid fa-box-open"></i>
                </button>
                ${isGM ? `<button type="button" class="dh-step-btn is-edit" data-action="mat-edit" data-mat="${m.id}" title="Редактировать материал"><i class="fa-solid fa-pen"></i></button>` : ""}
              </div>
            </div>`;
        }).join("");

        return `
          <div class="dh-mat-group">
            <div class="dh-mat-group-head" style="border-left-color:${g.color};">
              <span style="color:${g.color};"><i class="${g.icon}"></i> <strong>${g.title}</strong></span>
              <span class="dh-muted">${g.subtitle}</span>
            </div>
            <div class="dh-mat-grid">${cards}</div>
          </div>`;
      }).join("");

    const stashItemsHtml = state.stashItems.length
      ? state.stashItems.map((it) => `
          <div class="dh-stash-item" draggable="${it.uuid ? "true" : "false"}" data-stash-id="${it.id}" data-uuid="${escapeHtml(it.uuid || "")}">
            <img src="${it.img || "icons/svg/item-bag.svg"}" alt="${escapeHtml(it.name)}">
            <div class="dh-si-info">
              <div class="dh-si-name">${escapeHtml(it.name)}</div>
              <div class="dh-si-meta">
                <span>Кол-во: <b class="dh-num">${it.qty}</b></span>
                ${it.priceGp ? `<span>• ~${it.priceGp} зм</span>` : ""}
              </div>
            </div>
            <div class="dh-si-actions">
              <button type="button" class="dh-mini-btn btn-ok" data-action="stash-take" data-id="${it.id}" data-qty="1" ${(!stashOpen || !selectedActor) ? "disabled" : ""} title="Забрать 1 шт. персонажу ${escapeHtml(selectedActor?.name || "")}">
                <i class="fa-solid fa-hand-holding"></i> Взять 1
              </button>
              ${it.qty > 1 ? `
                <button type="button" class="dh-mini-btn" data-action="stash-take" data-id="${it.id}" data-qty="${it.qty}" ${(!stashOpen || !selectedActor) ? "disabled" : ""} title="Забрать все (${it.qty})">
                  Все
                </button>` : ""}
              <button type="button" class="dh-mini-btn" data-action="stash-chat" data-id="${it.id}" title="Показать в чат">
                <i class="fa-solid fa-comment"></i>
              </button>
              <button type="button" class="dh-mini-btn btn-del" data-action="stash-del" data-id="${it.id}" ${!stashOpen ? "disabled" : ""} title="Удалить из Схрона">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </div>`).join("")
      : `<div class="dh-empty-box">В предметном хранилище пока пусто. Перетащите сюда любой предмет D&D!</div>`;

    return `
      <div class="dh-stash-view">
        ${!stashOpen ? `
          <div class="dh-lock-banner">
            <i class="fa-solid fa-lock"></i>
            <div><strong>Схрон заблокирован (Режим вылазки).</strong> Вы можете просматривать запасы, но вносить, забирать предметы и крафтить можно только вернувшись на базу.</div>
          </div>` : ""}

        <!-- Блок 1: Контейнер предметов D&D (Drag & Drop) -->
        <div class="dh-panel-block">
          <div class="dh-section-head">
            <h2><i class="fa-solid fa-chest"></i> Хранилище предметов D&D (${state.stashItems.length})</h2>
            <label class="dh-check-inline">
              <input type="checkbox" data-action="toggle-remove-on-drop" ${this._removeOnDrop ? "checked" : ""}>
              <span>Забирать предмет с листа персонажа при перетаскивании сюда</span>
            </label>
          </div>

          <div class="dh-dropzone ${!stashOpen ? "is-locked" : ""}" data-role="stash-dropzone">
            <i class="fa-solid fa-arrow-down-to-bracket"></i>
            <div>
              <strong>Перетащите сюда любые предметы (Drag & Drop)</strong>
              <div class="dh-muted">Поддерживаются предметы с листов персонажей, из рюкзаков и компендиумов. Лут-материалы Убежища автоматически зачислятся в счётчики ниже!</div>
            </div>
          </div>

          <div class="dh-stash-items-list">
            ${stashItemsHtml}
          </div>
        </div>

        <!-- Блок 2: 17+ крафтовых материалов -->
        <div class="dh-panel-block">
          <div class="dh-section-head">
            <h2><i class="fa-solid fa-cubes"></i> Крафтовые материалы (${allMaterials.length} видов)</h2>
            <div class="dh-mat-toolbar">
              <input type="search" class="dh-search-input" data-action="mat-search" value="${escapeHtml(this._matSearch)}" placeholder="Поиск материала...">
              ${isGM ? `
                <button type="button" class="dh-btn btn-octarine" data-action="sync-materials-library" title="Проверить все материалы, создать недостающие Item в библиотеке и сохранить их UUID">
                  <i class="fa-solid fa-arrows-rotate"></i> Синхронизировать с библиотекой
                </button>
                <button type="button" class="dh-btn btn-gold" data-action="new-material">
                  <i class="fa-solid fa-plus"></i> Новый материал
                </button>` : ""}
            </div>
          </div>

          <div class="dh-filter-pills">
            <button type="button" class="dh-pill ${this._matFilter === "all" ? "is-active" : ""}" data-mat-filter="all">Все группы</button>
            ${MATERIAL_GROUPS.map((g) => `
              <button type="button" class="dh-pill ${this._matFilter === g.id ? "is-active" : ""}" data-mat-filter="${g.id}">
                <i class="${g.icon}"></i> ${g.title.split(":")[0]}
              </button>`).join("")}
          </div>

          ${groupsHtml || `<div class="dh-empty-box">Материалы по фильтру не найдены.</div>`}
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // ЭКРАН 3: МЕНЮ ОТДЕЛЬНОЙ СТАНЦИИ (1 ИЗ 7)
  // ---------------------------------------------------------------------------
  _renderStation(ctx, stationId) {
    const { state, isGM, stashOpen, canUpgrade, selectedActor, matMap } = ctx;
    const meta = DEFAULT_STATIONS[stationId];
    const st = state.stations[stationId];
    const currentTier = st.tier;

    // Пассивные бонусы открытых тиров
    const passivesHtml = currentTier > 0
      ? [1, 2, 3].filter((t) => t <= currentTier).map((t) => `
          <li><span class="dh-tier-chip tier-${t}">Т${t}</span> <strong>${escapeHtml(meta.tiers[t].name)}:</strong> ${escapeHtml(meta.tiers[t].passive)}</li>
        `).join("")
      : `<li class="dh-muted">Станция ещё не построена (Тир 0). Улучшите её до Тира 1, чтобы открыть базовые возможности и крафт.</li>`;

    // Блок улучшения до следующего тира
    let upgradeHtml = "";
    if (currentTier < 3) {
      const nextTier = currentTier + 1;
      const cfg = meta.tiers[nextTier];
      const check = checkResourceAvailability(state, cfg.materials, cfg.gold);
      const specNeeded = Boolean(cfg.specialCondition);
      const specOk = !specNeeded || Boolean(st.specialUnlocked[nextTier]);
      const canClickUpgrade = canUpgrade && stashOpen && check.ok && specOk;

      const matChips = check.items.map((i) => `
        <span class="dh-res-chip ${i.ok ? "is-ok" : "is-miss"}">
          ${renderMaterialIconHtml(i, "", true)} ${escapeHtml(i.name)}: <b class="dh-num">${i.have}/${i.needed}</b>
        </span>`).join("");

      upgradeHtml = `
        <div class="dh-upgrade-box">
          <div class="dh-up-head">
            <div>
              <div class="dh-up-kicker">Улучшение станции → Тир ${nextTier}</div>
              <div class="dh-up-title">${escapeHtml(cfg.name)}</div>
            </div>
            <button type="button" class="dh-btn btn-gold dh-up-btn" data-action="upgrade-station" data-station="${stationId}" ${canClickUpgrade ? "" : "disabled"}>
              <i class="fa-solid fa-arrow-up-right-dots"></i> Улучшить до Тира ${nextTier}
            </button>
          </div>
          <div class="dh-up-passive"><strong>Откроет:</strong> ${escapeHtml(cfg.passive)}</div>
          <div class="dh-res-row">
            <span class="dh-res-chip ${check.goldOk ? "is-ok" : "is-miss"}">
              <i class="fa-solid fa-coins"></i> Казна: <b class="dh-num">${check.goldHave}/${check.goldNeeded} зм</b>
            </span>
            ${matChips}
          </div>
          ${specNeeded ? `
            <div class="dh-special-req ${specOk ? "is-ok" : "is-miss"}">
              <span><i class="fa-solid ${specOk ? "fa-check-circle" : "fa-scroll"}"></i> Особое условие: <strong>${escapeHtml(cfg.specialCondition)}</strong></span>
              ${isGM ? `
                <button type="button" class="dh-mini-btn" data-action="toggle-special" data-station="${stationId}" data-tier="${nextTier}">
                  ${specOk ? "Снять отметку" : "Отметить выполненным (ГМ)"}
                </button>` : `<span class="dh-muted">${specOk ? "Выполнено" : "Отмечается ГМом"}</span>`}
            </div>` : ""}
          ${!canUpgrade ? `<div class="dh-muted" style="margin-top:5px; font-size:11px;">Улучшение станций разрешено только Мастеру (настраивается в Module Settings).</div>` : ""}
        </div>`;
    } else {
      upgradeHtml = `
        <div class="dh-upgrade-box is-maxed">
          <i class="fa-solid fa-crown"></i>
          <div><strong>Максимальный Тир 3 достигнут!</strong> Все легендарные возможности станции «${escapeHtml(meta.name)}» полностью разблокированы.</div>
        </div>`;
    }

    // Блок базовых взаимодействий
    const actionsHtml = (meta.actions || []).map((act) => {
      const locked = currentTier < act.minTier;
      let displayGold = act.costGold || 0;
      let displayMats = { ...(act.costMaterials || {}) };
      if (act.special === "medbay_detox" && currentTier >= 3) {
        displayGold = 0;
        displayMats = { herbs: 1 };
      }

      const check = checkResourceAvailability(state, displayMats, displayGold);
      const costBadges = [
        ...(displayGold > 0 ? [`<span class="dh-res-chip ${check.goldOk ? "is-ok" : "is-miss"}"><i class="fa-solid fa-coins"></i> ${displayGold} зм</span>`] : []),
        ...check.items.map((i) => `<span class="dh-res-chip ${i.ok ? "is-ok" : "is-miss"}">${escapeHtml(i.name)} ×${i.needed}</span>`)
      ].join("");

      if (act.special === "vault_flashback") {
        return `
          <div class="dh-action-card ${locked ? "is-locked" : ""}">
            <div class="dh-ac-top">
              <div class="dh-ac-title"><i class="${act.icon}"></i> ${escapeHtml(act.name)}</div>
              ${locked ? `<span class="dh-lock-tag">Требуется Т${act.minTier}</span>` : (currentTier >= 3 ? `<span class="dh-discount-tag">Скидка 50% (Т3)</span>` : "")}
            </div>
            <div class="dh-ac-desc">${escapeHtml(act.desc)}</div>
            <div class="dh-flashback-row">
              <input type="number" min="1" value="50" name="fbGold" placeholder="Цена зм" ${locked ? "disabled" : ""}>
              <input type="text" name="fbNote" placeholder="Что припасли заранее..." ${locked ? "disabled" : ""}>
              <button type="button" class="dh-btn btn-gold" data-action="run-station-action" data-station="${stationId}" data-act="${act.id}" ${locked ? "disabled" : ""}>Списать</button>
            </div>
          </div>`;
      }

      return `
        <div class="dh-action-card ${locked ? "is-locked" : ""}">
          <div class="dh-ac-top">
            <div class="dh-ac-title"><i class="${act.icon}"></i> ${escapeHtml(act.name)}</div>
            ${locked ? `<span class="dh-lock-tag">Требуется Т${act.minTier}</span>` : ""}
          </div>
          <div class="dh-ac-desc">${escapeHtml(act.desc)}</div>
          ${costBadges ? `<div class="dh-res-row">${costBadges}</div>` : ""}
          <button type="button" class="dh-btn ${act.special === "open_stash" ? "btn-octarine" : "btn-action"}"
            data-action="run-station-action" data-station="${stationId}" data-act="${act.id}"
            ${(locked || (!check.ok && !["open_stash", "vault_radiation", "cartography_briefing", "perimeter_check"].includes(act.special))) ? "disabled" : ""}>
            <i class="${act.icon}"></i> Выполнить
          </button>
        </div>`;
    }).join("");

    // Спец-панели Картографии (Бестиарий + Доска маршрутов)
    let cartographyBoardsHtml = "";
    if (stationId === "cartography") {
      const bestiaryList = state.bestiary.length
        ? state.bestiary.map((b) => `
            <div class="dh-note-card">
              <div class="dh-note-top">
                <strong>${escapeHtml(b.name)}</strong>
                <button type="button" class="dh-icon-btn" data-action="bestiary-del" data-id="${b.id}" title="Удалить"><i class="fa-solid fa-trash"></i></button>
              </div>
              ${b.vulnerabilities ? `<div><span class="dh-muted">Уязвимости:</span> ${escapeHtml(b.vulnerabilities)}</div>` : ""}
              ${b.trophy ? `<div><span class="dh-muted">Трофей:</span> ${escapeHtml(b.trophy)}</div>` : ""}
              ${b.notes ? `<div class="dh-muted">${escapeHtml(b.notes)}</div>` : ""}
            </div>`).join("")
        : `<div class="dh-empty-box">Пока нет записей о препарированных тварях.</div>`;

      const routeStatusLabels = { safe: "Безопасно", caution: "Осторожно", danger: "Опасно" };
      const routesList = state.routes.length
        ? state.routes.map((r) => `
            <div class="dh-note-card route-${r.status}">
              <div class="dh-note-top">
                <strong>${escapeHtml(r.name)}</strong>
                <span class="dh-route-badge st-${r.status}">${routeStatusLabels[r.status] || r.status}</span>
                <button type="button" class="dh-icon-btn" data-action="route-del" data-id="${r.id}" title="Удалить"><i class="fa-solid fa-trash"></i></button>
              </div>
              ${r.patrols ? `<div><span class="dh-muted">Патрули:</span> ${escapeHtml(r.patrols)}</div>` : ""}
              ${r.notes ? `<div class="dh-muted">${escapeHtml(r.notes)}</div>` : ""}
            </div>`).join("")
        : `<div class="dh-empty-box">Точки выхода и маршруты ещё не нанесены.</div>`;

      cartographyBoardsHtml = `
        <div class="dh-carto-boards">
          <div class="dh-panel-block">
            <div class="dh-section-head">
              <h3><i class="fa-solid fa-book-skull"></i> Журнал «Знание о монстрах»</h3>
              <button type="button" class="dh-mini-btn btn-ok" data-action="toggle-bestiary-form">+ Добавить тварь</button>
            </div>
            ${this._showBestiaryForm ? `
              <div class="dh-inline-form stack" data-role="bestiary-form">
                <input type="text" name="bName" placeholder="Название монстра (напр.: Мутант-дрег)">
                <input type="text" name="bVuln" placeholder="Изученные уязвимости / повадки">
                <input type="text" name="bTrophy" placeholder="Какой трофей добывается">
                <input type="text" name="bNotes" placeholder="Заметки">
                <button type="button" class="dh-btn btn-ok" data-action="submit-bestiary">Сохранить в бестиарий</button>
              </div>` : ""}
            <div class="dh-notes-list">${bestiaryList}</div>
          </div>

          <div class="dh-panel-block">
            <div class="dh-section-head">
              <h3><i class="fa-solid fa-route"></i> Доска маршрутов и точек выхода</h3>
              <button type="button" class="dh-mini-btn btn-ok" data-action="toggle-route-form">+ Добавить маршрут</button>
            </div>
            ${this._showRouteForm ? `
              <div class="dh-inline-form stack" data-role="route-form">
                <input type="text" name="rName" placeholder="Маршрут / точка экстракта">
                <select name="rStatus">
                  <option value="safe">Безопасно</option>
                  <option value="caution">Осторожно</option>
                  <option value="danger">Опасно</option>
                </select>
                <input type="text" name="rPatrols" placeholder="Статус патрулей фракций">
                <input type="text" name="rNotes" placeholder="Заметки по проходу">
                <button type="button" class="dh-btn btn-ok" data-action="submit-route">Сохранить маршрут</button>
              </div>` : ""}
            <div class="dh-notes-list">${routesList}</div>
          </div>
        </div>`;
    }

    // Блок крафта и рецептов
    const stationRecipes = state.recipes.filter((r) => r.stationId === stationId);
    const activeTierTab = this._recipeTierTabs[stationId] ?? Math.max(1, currentTier);
    const tierCounts = {
      1: stationRecipes.filter((r) => r.tier === 1).length,
      2: stationRecipes.filter((r) => r.tier === 2).length,
      3: stationRecipes.filter((r) => r.tier === 3).length
    };
    const visibleRecipes = stationRecipes.filter((r) => r.tier === activeTierTab);

    const recipesHtml = visibleRecipes.length
      ? visibleRecipes.map((rec) => {
          const tierLocked = currentTier < rec.tier;
          const bpLocked = Boolean(rec.requiresBlueprint && !rec.blueprintUnlocked);
          const check = checkResourceAvailability(state, rec.materials, rec.gold);
          const resolvedUuid = resolveRecipeItemUuid(rec);

          // Если чертёж скрыт для игрока
          if (bpLocked && !isGM) {
            return `
              <div class="dh-recipe-card is-blueprint-locked">
                <div class="dh-rc-sealed">
                  <i class="fa-solid fa-scroll"></i>
                  <div>
                    <div class="dh-rc-name">Засекреченный чертёж (Тир ${rec.tier})</div>
                    <div class="dh-muted">Требуется найти чертёж или формулу в руинах Драккенхейма (открывается ГМом).</div>
                  </div>
                </div>
              </div>`;
          }

          const matChips = check.items.map((i) => `
            <span class="dh-res-chip ${i.ok ? "is-ok" : "is-miss"}">
              ${escapeHtml(i.name)}: <b class="dh-num">${i.have}/${i.needed}</b>
            </span>`).join("");

          const canCraft = !tierLocked && (!bpLocked || isGM) && stashOpen && check.ok && (this._craftDest === "stash" || Boolean(selectedActor));

          return `
            <div class="dh-recipe-card ${tierLocked ? "is-tier-locked" : ""} ${bpLocked ? "is-bp-gm" : ""}">
              <div class="dh-rc-head">
                <img class="dh-rc-icon" src="${rec.icon || "icons/svg/item-bag.svg"}" alt="${escapeHtml(rec.name)}">
                <div class="dh-rc-titles">
                  <div class="dh-rc-name">
                    ${escapeHtml(rec.name)}
                    ${rec.qtyProduced > 1 ? `<span class="dh-qty-tag">×${rec.qtyProduced}</span>` : ""}
                    ${rec.isCustom ? `<span class="dh-custom-tag">Кастом</span>` : ""}
                    ${resolvedUuid ? `<span class="dh-link-tag" title="Привязан Item UUID: ${escapeHtml(resolvedUuid)}"><i class="fa-solid fa-link"></i> UUID</span>` : ""}
                  </div>
                  ${rec.craftMeta ? `<div class="dh-rc-meta"><i class="fa-regular fa-clock"></i> ${escapeHtml(rec.craftMeta)}</div>` : ""}
                </div>
                <div class="dh-rc-right">
                  ${tierLocked ? `<span class="dh-lock-tag">Требуется Тир ${rec.tier}</span>` : ""}
                  ${isGM ? `
                    <div class="dh-rc-gm-tools">
                      ${rec.requiresBlueprint ? `
                        <button type="button" class="dh-mini-btn ${rec.blueprintUnlocked ? "btn-ok" : "btn-warn"}" data-action="toggle-bp" data-id="${rec.id}" title="Переключить доступность чертежа">
                          <i class="fa-solid ${rec.blueprintUnlocked ? "fa-lock-open" : "fa-lock"}"></i> ${rec.blueprintUnlocked ? "Чертёж открыт" : "Открыть чертёж"}
                        </button>` : ""}
                      <button type="button" class="dh-icon-btn" data-action="edit-recipe" data-id="${rec.id}" title="Редактировать рецепт"><i class="fa-solid fa-pen"></i></button>
                      <button type="button" class="dh-icon-btn is-del" data-action="delete-recipe" data-id="${rec.id}" title="Удалить рецепт"><i class="fa-solid fa-trash"></i></button>
                    </div>` : ""}
                </div>
              </div>

              <div class="dh-rc-effect">${escapeHtml(rec.effect || "")}</div>

              <div class="dh-rc-footer">
                <div class="dh-res-row">
                  ${check.goldNeeded > 0 ? `<span class="dh-res-chip ${check.goldOk ? "is-ok" : "is-miss"}"><i class="fa-solid fa-coins"></i> <b class="dh-num">${check.goldHave}/${check.goldNeeded} зм</b></span>` : ""}
                  ${matChips || `<span class="dh-muted">Без затрат материалов</span>`}
                </div>
                <button type="button" class="dh-btn btn-craft" data-action="craft-recipe" data-id="${rec.id}" ${canCraft ? "" : "disabled"}>
                  <i class="fa-solid fa-hammer"></i> Скрафтить
                </button>
              </div>
            </div>`;
        }).join("")
      : `<div class="dh-empty-box">В этом тире пока нет рецептов.${isGM ? " Нажмите «+ Добавить рецепт», чтобы создать кастомный!" : ""}</div>`;

    return `
      <div class="dh-station-view">
        <!-- Шапка станции -->
        <div class="dh-st-hero" style="border-left-color:${meta.accent};">
          <div class="dh-st-emblem" style="color:${meta.accent}; border-color:${meta.accent}80;">
            <i class="${meta.icon}"></i>
          </div>
          <div class="dh-st-info">
            <div class="dh-st-title-row">
              <h2>${escapeHtml(meta.name)}</h2>
              <span class="dh-tier-chip tier-${currentTier}">${TIER_LABELS[currentTier]}</span>
              ${isGM ? `
                <div class="dh-gm-tier-set" title="ГМ: быстро установить тир станции">
                  <span>ГМ Тир:</span>
                  ${[0, 1, 2, 3].map((t) => `<button type="button" class="dh-t-btn ${currentTier === t ? "is-active" : ""}" data-action="gm-set-tier" data-station="${stationId}" data-tier="${t}">${t}</button>`).join("")}
                </div>` : ""}
            </div>
            <p class="dh-st-desc">${escapeHtml(meta.description)}</p>
            <ul class="dh-passives-list">${passivesHtml}</ul>
          </div>
        </div>

        <!-- Улучшение станции -->
        ${upgradeHtml}

        <!-- Базовые взаимодействия -->
        <div class="dh-panel-block">
          <div class="dh-section-head">
            <h3><i class="fa-solid fa-bolt"></i> Базовые взаимодействия</h3>
          </div>
          <div class="dh-actions-grid">
            ${actionsHtml}
          </div>
        </div>

        <!-- Доп. доски Картографии -->
        ${cartographyBoardsHtml}

        <!-- Крафт и рецепты -->
        <div class="dh-panel-block">
          <div class="dh-craft-bar">
            <div class="dh-tier-tabs">
              ${[1, 2, 3].map((t) => `
                <button type="button" class="dh-tier-tab ${activeTierTab === t ? "is-active" : ""} ${currentTier < t ? "is-locked" : ""}" data-action="select-recipe-tier" data-station="${stationId}" data-tier="${t}">
                  ${currentTier < t ? '<i class="fa-solid fa-lock"></i> ' : ""}Тир ${t} <span class="dh-tab-cnt">${tierCounts[t]}</span>
                </button>`).join("")}
            </div>

            <div class="dh-craft-right">
              <select class="dh-dest-select" data-action="select-craft-dest" title="Куда доставлять скрафченные предметы">
                <option value="actor" ${this._craftDest === "actor" ? "selected" : ""}>Выдать: ${selectedActor ? escapeHtml(selectedActor.name) : "Персонажу"}</option>
                <option value="stash" ${this._craftDest === "stash" ? "selected" : ""}>Положить в Общий Схрон</option>
              </select>
              ${isGM ? `
                <button type="button" class="dh-btn btn-octarine" data-action="new-recipe" data-station="${stationId}">
                  <i class="fa-solid fa-plus"></i> Добавить рецепт
                </button>` : ""}
            </div>
          </div>

          <div class="dh-recipes-list">
            ${recipesHtml}
          </div>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // GM-КОНСТРУКТОР РЕЦЕПТОВ (МОДАЛЬНОЕ ОКНО ПОВЕРХ СТАНЦИИ)
  // ---------------------------------------------------------------------------
  _renderRecipeEditorModal(ctx, draft) {
    const mats = ctx.allMaterials;
    const matMap = ctx.matMap;
    const chosenChips = Object.entries(draft.materials || {}).map(([mId, qty]) => {
      const m = matMap.get(mId);
      return `
        <span class="dh-res-chip is-edit">
          ${escapeHtml(m?.name || mId)} ×${qty}
          <button type="button" data-action="ed-remove-mat" data-mat="${mId}">×</button>
        </span>`;
    }).join("");

    return `
      <div class="dh-modal-backdrop">
        <div class="dh-modal" data-role="recipe-editor">
          <div class="dh-modal-head">
            <h3><i class="fa-solid fa-wand-magic-sparkles"></i> ${draft.id ? "Редактировать рецепт" : "Конструктор кастомного рецепта"}</h3>
            <button type="button" class="dh-icon-btn" data-action="ed-close"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div class="dh-modal-body">
            <div class="dh-form-grid">
              <label class="span-2">Название рецепта
                <input type="text" name="edName" value="${escapeHtml(draft.name || "")}" placeholder="Напр.: Граната из жёлчного пузыря">
              </label>
              <label>Тир станции
                <select name="edTier">
                  <option value="1" ${draft.tier == 1 ? "selected" : ""}>Тир 1</option>
                  <option value="2" ${draft.tier == 2 ? "selected" : ""}>Тир 2</option>
                  <option value="3" ${draft.tier == 3 ? "selected" : ""}>Тир 3</option>
                </select>
              </label>
              <label>Тип создаваемого предмета (dnd5e)
                <select name="edItemType">
                  <option value="consumable" ${draft.itemType === "consumable" ? "selected" : ""}>Расходник (consumable)</option>
                  <option value="equipment" ${draft.itemType === "equipment" ? "selected" : ""}>Снаряжение / Броня (equipment)</option>
                  <option value="weapon" ${draft.itemType === "weapon" ? "selected" : ""}>Оружие (weapon)</option>
                  <option value="loot" ${draft.itemType === "loot" ? "selected" : ""}>Лут / Артефакт (loot)</option>
                  <option value="tool" ${draft.itemType === "tool" ? "selected" : ""}>Инструмент (tool)</option>
                </select>
              </label>
              <label>Кол-во при крафте
                <input type="number" min="1" max="99" name="edQty" value="${draft.qtyProduced || 1}">
              </label>
              <label>Золото из Казны (зм)
                <input type="number" min="0" step="1" name="edGold" value="${draft.gold || 0}">
              </label>
              <label class="span-2">Время / Проверка (информационно)
                <input type="text" name="edCraftMeta" value="${escapeHtml(draft.craftMeta || "")}" placeholder="Напр.: 4 часа • Инструменты алхимика (СЛ 13)">
              </label>
              <label class="span-2">Описание эффекта / баффа
                <textarea name="edEffect" rows="3" placeholder="Опишите механику предмета или баффа...">${escapeHtml(draft.effect || "")}</textarea>
              </label>
              <label class="span-2">Привязанный Item UUID (опционально — можно перетащить Item прямо в это поле!)
                <input type="text" name="edUuid" data-role="uuid-drop" value="${escapeHtml(draft.linkedItemUuid || "")}" placeholder="Перетащите предмет из Foundry или оставьте пустым для автогенерации">
              </label>
              <label class="span-2">Путь к иконке
                <input type="text" name="edIcon" value="${escapeHtml(draft.icon || "icons/svg/item-bag.svg")}">
              </label>
            </div>

            <div class="dh-ed-checks">
              <label class="dh-check-inline">
                <input type="checkbox" name="edReqBp" ${draft.requiresBlueprint ? "checked" : ""}>
                <span>Требуется чертёж (скрыт от игроков до открытия)</span>
              </label>
              <label class="dh-check-inline">
                <input type="checkbox" name="edBpUnlocked" ${draft.blueprintUnlocked ? "checked" : ""}>
                <span>Чертёж уже открыт</span>
              </label>
            </div>

            <div class="dh-ed-mats">
              <div class="dh-ed-label">Требуемые материалы из Схрона:</div>
              <div class="dh-ed-mat-picker">
                <select name="edMatSelect">
                  ${mats.map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join("")}
                </select>
                <input type="number" min="1" max="99" value="1" name="edMatQty">
                <button type="button" class="dh-btn btn-ok" data-action="ed-add-mat">+ Добавить</button>
              </div>
              <div class="dh-res-row">${chosenChips || `<span class="dh-muted">Материалы не выбраны</span>`}</div>
            </div>
          </div>

          <div class="dh-modal-foot">
            <button type="button" class="dh-btn btn-subtle" data-action="ed-close">Отмена</button>
            <button type="button" class="dh-btn btn-gold" data-action="ed-save"><i class="fa-solid fa-floppy-disk"></i> Сохранить рецепт</button>
          </div>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // ПРИВЯЗКА СОБЫТИЙ
  // ---------------------------------------------------------------------------
  _onRender() {
    const el = this.element;
    const state = getHideoutState();

    // Навигация (сайбар + карточки станций + кнопки перехода)
    el.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._view = btn.dataset.nav;
        this._editingRecipe = null;
        this._savedScrollTop = 0;
        this.render({ force: false });
      });
    });

    // Выбор активного персонажа
    el.querySelector("[data-action='select-actor']")?.addEventListener("change", (e) => {
      this._selectedActorId = e.currentTarget.value;
      this.render({ force: false });
    });

    // ГМ: переименовать базу
    el.querySelector("[data-action='rename-base']")?.addEventListener("click", async () => {
      const nextName = window.prompt("Новое название убежища:", state.baseName);
      if (nextName && nextName.trim()) {
        await dispatchHideoutAction("setBaseName", { name: nextName.trim() });
      }
    });

    // ГМ: переключить Режим Базы / В руинах
    el.querySelector("[data-action='toggle-base-mode']")?.addEventListener("click", async () => {
      if (!game.user.isGM) return;
      const next = !isBaseModeEnabled();
      await game.settings.set(MODULE_ID, "isBaseMode", next);
      ui.notifications.info(next ? "Включён «Режим Базы»: Схрон и крафт открыты." : "Включён режим «В руинах»: Схрон закрыт (если выбрано в настройках).");
      this.render({ force: false });
    });

    // ГМ: открыть JSON Экспорт/Импорт
    el.querySelector("[data-action='open-config']")?.addEventListener("click", () => {
      new HideoutConfigApp().render({ force: true });
    });

    // Казна: внести / забрать золото
    const handleTreasury = async (sign) => {
      const amt = Math.abs(Math.round(Number(el.querySelector("[name='treasuryAmount']")?.value) || 0));
      if (!amt) return ui.notifications.warn("Введите сумму в золотых.");
      const syncActorGold = Boolean(el.querySelector("[name='syncActorGold']")?.checked);
      await dispatchHideoutAction("treasuryAdjust", {
        delta: sign * amt,
        actorId: this._resolveActorId(),
        syncActorGold
      });
    };
    el.querySelector("[data-action='treasury-deposit']")?.addEventListener("click", () => handleTreasury(1));
    el.querySelector("[data-action='treasury-withdraw']")?.addEventListener("click", () => handleTreasury(-1));

    // Схрон: фильтры и поиск материалов
    el.querySelectorAll("[data-mat-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._matFilter = btn.dataset.matFilter;
        this.render({ force: false });
      });
    });

    el.querySelector("[data-action='mat-search']")?.addEventListener("input", (e) => {
      this._matSearch = e.currentTarget.value;
      // Перерисовываем аккуратно с сохранением фокуса
      const pos = e.currentTarget.selectionStart;
      this.render({ force: false }).then(() => {
        const inp = this.element?.querySelector("[data-action='mat-search']");
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      });
    });

    el.querySelector("[data-action='toggle-remove-on-drop']")?.addEventListener("change", (e) => {
      this._removeOnDrop = e.currentTarget.checked;
    });

    el.querySelectorAll("[data-action='mat-step']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await dispatchHideoutAction("materialAdjust", {
          matId: btn.dataset.mat,
          delta: Number(btn.dataset.delta),
          actorId: this._resolveActorId()
        });
      });
    });

    el.querySelectorAll("[data-action='mat-spawn']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const isGM = game.user.isGM;
        const actorId = this._resolveActorId();
        await dispatchHideoutAction("spawnMaterialItem", {
          matId: btn.dataset.mat,
          qty: 1,
          actorId: isGM ? actorId : actorId,
          deductFromStash: !isGM
        });
      });
    });

    el.querySelector("[data-action='new-material']")?.addEventListener("click", () => {
      openMaterialEditor(null);
    });

    el.querySelectorAll("[data-action='mat-edit']").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mat = getMaterialMap(state).get(btn.dataset.mat);
        if (!mat) return;
        openMaterialEditor(mat);
      });
    });

    el.querySelector("[data-action='sync-materials-library']")?.addEventListener("click", async () => {
      const target = resolveMaterialLibraryTarget();
      const total = getAllMaterials(state).length;
      const ok = await confirmDialog(
        "Синхронизация с библиотекой",
        `<p>Проверить все <strong>${total}</strong> материалов (17 базовых и кастомные), создать недостающие или обновить существующие <code>Item</code> в <strong>${escapeHtml(target.label)}</strong> (папка «Материалы для крафта») и сохранить их UUID в настройках модуля?</p>`
      );
      if (ok) {
        await dispatchHideoutAction("syncMaterialsLibrary", {});
      }
    });

    // Схрон: Drag & Drop предметов
    const dropzone = el.querySelector("[data-role='stash-dropzone']");
    if (dropzone) {
      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("is-dragover");
      });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
      dropzone.addEventListener("drop", async (e) => {
        e.preventDefault();
        dropzone.classList.remove("is-dragover");
        const data = getDragData(e);
        if (data?.type !== "Item" || !data.uuid) {
          ui.notifications.warn("Перетащите сюда стандартный предмет D&D (Item).");
          return;
        }
        const doc = await fromUuid(data.uuid);
        if (!doc || doc.documentName !== "Item") {
          ui.notifications.warn("Не удалось прочитать перетащенный предмет.");
          return;
        }
        const sourceActorId = doc.parent?.documentName === "Actor" ? doc.parent.id : null;
        await dispatchHideoutAction("stashAddItem", {
          itemObj: doc.toObject(),
          droppedUuid: data.uuid,
          sourceActorId,
          sourceItemId: sourceActorId ? doc.id : null,
          removeFromSource: Boolean(this._removeOnDrop && sourceActorId)
        });
      });
    }

    // Схрон: действия с предметами
    el.querySelectorAll(".dh-stash-item[draggable='true']").forEach((card) => {
      card.addEventListener("dragstart", (e) => {
        const uuid = card.dataset.uuid;
        if (uuid) e.dataTransfer.setData("text/plain", JSON.stringify({ type: "Item", uuid }));
      });
    });

    el.querySelectorAll("[data-action='stash-take']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await dispatchHideoutAction("stashWithdrawItem", {
          stashItemId: btn.dataset.id,
          actorId: this._resolveActorId(),
          qty: Number(btn.dataset.qty) || 1
        });
      });
    });

    el.querySelectorAll("[data-action='stash-chat']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const item = state.stashItems.find((i) => i.id === btn.dataset.id);
        if (!item) return;
        await ChatMessage.create({
          speaker: { alias: "Общий Схрон" },
          content: `
            <div style="border-left:3px solid #d4a24c; padding:6px 10px; background:#131722; color:#e7dcc8; border-radius:4px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <img src="${item.img}" width="28" height="28" style="border-radius:4px;">
                <strong>${escapeHtml(item.name)} (×${item.qty})</strong>
              </div>
              ${item.description ? `<div style="margin-top:5px; font-size:12px;">${item.description}</div>` : ""}
            </div>`
        });
      });
    });

    el.querySelectorAll("[data-action='stash-del']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const ok = await confirmDialog("Удалить из Схрона", "<p>Удалить этот предмет из Общего Схрона безвозвратно?</p>");
        if (ok) await dispatchHideoutAction("stashDeleteItem", { stashItemId: btn.dataset.id });
      });
    });

    // Станция: быстрая установка тира (ГМ)
    el.querySelectorAll("[data-action='gm-set-tier']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await dispatchHideoutAction("setStationTier", {
          stationId: btn.dataset.station,
          tier: Number(btn.dataset.tier)
        });
      });
    });

    // Станция: особое условие / улучшение
    el.querySelectorAll("[data-action='toggle-special']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await dispatchHideoutAction("toggleSpecialCondition", {
          stationId: btn.dataset.station,
          tier: Number(btn.dataset.tier)
        });
      });
    });

    el.querySelectorAll("[data-action='upgrade-station']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const sid = btn.dataset.station;
        const meta = DEFAULT_STATIONS[sid];
        const nextTier = (state.stations[sid]?.tier ?? 0) + 1;
        const ok = await confirmDialog(
          `Улучшить: ${meta.name}`,
          `<p>Потратить ресурсы Схрона и золото Казны, чтобы улучшить <strong>${escapeHtml(meta.name)}</strong> до <strong>Тира ${nextTier}</strong>?</p>`
        );
        if (ok) {
          await dispatchHideoutAction("upgradeStation", {
            stationId: sid,
            actorId: this._resolveActorId()
          });
        }
      });
    });

    // Станция: базовые взаимодействия
    el.querySelectorAll("[data-action='run-station-action']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const sid = btn.dataset.station;
        const actId = btn.dataset.act;
        if (actId === "vault_open_stash") {
          this.navigateTo("stash");
          return;
        }
        const extra = {};
        if (actId === "vault_flashback") {
          const card = btn.closest(".dh-action-card");
          extra.goldAmount = Number(card?.querySelector("[name='fbGold']")?.value) || 0;
          extra.note = card?.querySelector("[name='fbNote']")?.value || "";
          if (extra.goldAmount <= 0) {
            return ui.notifications.warn("Укажите базовую стоимость флэшбека в зм.");
          }
        }
        await dispatchHideoutAction("runStationAction", {
          stationId: sid,
          actionId: actId,
          actorId: this._resolveActorId(),
          extra
        });
      });
    });

    // Картография: бестиарий и маршруты
    el.querySelector("[data-action='toggle-bestiary-form']")?.addEventListener("click", () => {
      this._showBestiaryForm = !this._showBestiaryForm;
      this.render({ force: false });
    });
    el.querySelector("[data-action='submit-bestiary']")?.addEventListener("click", async () => {
      const f = el.querySelector("[data-role='bestiary-form']");
      if (!f) return;
      const res = await dispatchHideoutAction("bestiarySave", {
        entry: {
          name: f.querySelector("[name='bName']")?.value,
          vulnerabilities: f.querySelector("[name='bVuln']")?.value,
          trophy: f.querySelector("[name='bTrophy']")?.value,
          notes: f.querySelector("[name='bNotes']")?.value
        }
      });
      if (res.ok) {
        this._showBestiaryForm = false;
        this.render({ force: false });
      }
    });
    el.querySelectorAll("[data-action='bestiary-del']").forEach((btn) => {
      btn.addEventListener("click", () => dispatchHideoutAction("bestiaryDelete", { id: btn.dataset.id }));
    });

    el.querySelector("[data-action='toggle-route-form']")?.addEventListener("click", () => {
      this._showRouteForm = !this._showRouteForm;
      this.render({ force: false });
    });
    el.querySelector("[data-action='submit-route']")?.addEventListener("click", async () => {
      const f = el.querySelector("[data-role='route-form']");
      if (!f) return;
      const res = await dispatchHideoutAction("routeSave", {
        entry: {
          name: f.querySelector("[name='rName']")?.value,
          status: f.querySelector("[name='rStatus']")?.value,
          patrols: f.querySelector("[name='rPatrols']")?.value,
          notes: f.querySelector("[name='rNotes']")?.value
        }
      });
      if (res.ok) {
        this._showRouteForm = false;
        this.render({ force: false });
      }
    });
    el.querySelectorAll("[data-action='route-del']").forEach((btn) => {
      btn.addEventListener("click", () => dispatchHideoutAction("routeDelete", { id: btn.dataset.id }));
    });

    // Крафт: вкладки тиров, выбор получателя, кнопка «Скрафтить»
    el.querySelectorAll("[data-action='select-recipe-tier']").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._recipeTierTabs[btn.dataset.station] = Number(btn.dataset.tier);
        this.render({ force: false });
      });
    });

    el.querySelector("[data-action='select-craft-dest']")?.addEventListener("change", (e) => {
      this._craftDest = e.currentTarget.value;
      this.render({ force: false });
    });

    el.querySelectorAll("[data-action='craft-recipe']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await dispatchHideoutAction("craftRecipe", {
          recipeId: btn.dataset.id,
          actorId: this._resolveActorId(),
          destination: this._craftDest
        });
      });
    });

    // ГМ: чертежи и CRUD рецептов
    el.querySelectorAll("[data-action='toggle-bp']").forEach((btn) => {
      btn.addEventListener("click", () => dispatchHideoutAction("toggleBlueprint", { recipeId: btn.dataset.id }));
    });

    el.querySelectorAll("[data-action='delete-recipe']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const ok = await confirmDialog("Удалить рецепт", "<p>Удалить этот рецепт из каталога станции?</p>");
        if (ok) await dispatchHideoutAction("deleteRecipe", { recipeId: btn.dataset.id });
      });
    });

    el.querySelector("[data-action='new-recipe']")?.addEventListener("click", (e) => {
      const sid = e.currentTarget.dataset.station;
      const tier = this._recipeTierTabs[sid] ?? Math.max(1, state.stations[sid]?.tier ?? 1);
      this._editingRecipe = {
        id: "",
        stationId: sid,
        tier,
        name: "",
        icon: "icons/svg/item-bag.svg",
        itemType: "consumable",
        qtyProduced: 1,
        gold: 0,
        materials: {},
        craftMeta: "",
        effect: "",
        requiresBlueprint: false,
        blueprintUnlocked: true,
        linkedItemUuid: "",
        isCustom: true
      };
      this.render({ force: false });
    });

    el.querySelectorAll("[data-action='edit-recipe']").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rec = state.recipes.find((r) => r.id === btn.dataset.id);
        if (!rec) return;
        this._editingRecipe = JSON.parse(JSON.stringify(rec));
        this.render({ force: false });
      });
    });

    // Обработчики модального конструктора рецептов
    const editor = el.querySelector("[data-role='recipe-editor']");
    if (editor && this._editingRecipe) {
      const syncDraftFromInputs = () => {
        this._editingRecipe.name = editor.querySelector("[name='edName']")?.value || "";
        this._editingRecipe.tier = Number(editor.querySelector("[name='edTier']")?.value) || 1;
        this._editingRecipe.itemType = editor.querySelector("[name='edItemType']")?.value || "consumable";
        this._editingRecipe.qtyProduced = Math.max(1, Number(editor.querySelector("[name='edQty']")?.value) || 1);
        this._editingRecipe.gold = Math.max(0, Number(editor.querySelector("[name='edGold']")?.value) || 0);
        this._editingRecipe.craftMeta = editor.querySelector("[name='edCraftMeta']")?.value || "";
        this._editingRecipe.effect = editor.querySelector("[name='edEffect']")?.value || "";
        this._editingRecipe.linkedItemUuid = editor.querySelector("[name='edUuid']")?.value || "";
        this._editingRecipe.icon = editor.querySelector("[name='edIcon']")?.value || "icons/svg/item-bag.svg";
        this._editingRecipe.requiresBlueprint = Boolean(editor.querySelector("[name='edReqBp']")?.checked);
        this._editingRecipe.blueprintUnlocked = Boolean(editor.querySelector("[name='edBpUnlocked']")?.checked);
      };

      editor.querySelectorAll("[data-action='ed-close']").forEach((b) => {
        b.addEventListener("click", () => {
          this._editingRecipe = null;
          this.render({ force: false });
        });
      });

      // Drag & Drop предмета прямо в поле UUID
      const uuidInput = editor.querySelector("[data-role='uuid-drop']");
      if (uuidInput) {
        uuidInput.addEventListener("dragover", (e) => e.preventDefault());
        uuidInput.addEventListener("drop", async (e) => {
          e.preventDefault();
          const data = getDragData(e);
          if (data?.type === "Item" && data.uuid) {
            syncDraftFromInputs();
            const doc = await fromUuid(data.uuid);
            this._editingRecipe.linkedItemUuid = data.uuid;
            if (doc) {
              if (!this._editingRecipe.name) this._editingRecipe.name = doc.name;
              if (doc.img) this._editingRecipe.icon = doc.img;
              if (doc.type) this._editingRecipe.itemType = doc.type;
            }
            this.render({ force: false });
          }
        });
      }

      editor.querySelector("[data-action='ed-add-mat']")?.addEventListener("click", () => {
        syncDraftFromInputs();
        const mId = editor.querySelector("[name='edMatSelect']")?.value;
        const qty = Math.max(1, Number(editor.querySelector("[name='edMatQty']")?.value) || 1);
        if (mId) {
          this._editingRecipe.materials[mId] = (this._editingRecipe.materials[mId] || 0) + qty;
          this.render({ force: false });
        }
      });

      editor.querySelectorAll("[data-action='ed-remove-mat']").forEach((b) => {
        b.addEventListener("click", () => {
          syncDraftFromInputs();
          delete this._editingRecipe.materials[b.dataset.mat];
          this.render({ force: false });
        });
      });

      editor.querySelector("[data-action='ed-save']")?.addEventListener("click", async () => {
        syncDraftFromInputs();
        const res = await dispatchHideoutAction("saveRecipe", { recipe: this._editingRecipe });
        if (res.ok) {
          this._recipeTierTabs[this._editingRecipe.stationId] = this._editingRecipe.tier;
          this._editingRecipe = null;
          this.render({ force: false });
        }
      });
    }
  }
}

// =============================================================================
// ОКНО ЭКСПОРТА / ИМПОРТА КОНФИГУРАЦИИ БАЗЫ (JSON) — ДОСТУПНО ИЗ НАСТРОЕК И БАЗЫ
// =============================================================================

export class HideoutConfigApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "drakkenheim-hideout-config",
    classes: ["drakkenheim-hideout", "dh-config-app"],
    window: {
      title: "Экспорт / Импорт конфигурации Убежища (JSON)",
      icon: "fa-solid fa-file-code",
      resizable: true
    },
    position: {
      width: 620,
      height: "auto"
    }
  };

  async _renderHTML() {
    const state = getHideoutState();
    const jsonPretty = JSON.stringify(state, null, 2);
    const root = document.createElement("div");
    root.className = "dh-cfg-wrap";
    root.innerHTML = `
      <p class="dh-muted" style="margin-top:0;">
        Сделайте резервную копию базы, отредактируйте баланс рецептов/материалов или перенесите конфигурацию в другой мир.
      </p>
      <div class="dh-cfg-actions">
        <button type="button" class="dh-btn btn-gold" data-action="cfg-download"><i class="fa-solid fa-download"></i> Скачать .json</button>
        <button type="button" class="dh-btn btn-octarine" data-action="cfg-copy"><i class="fa-solid fa-copy"></i> Копировать JSON</button>
        <label class="dh-btn btn-subtle dh-file-label">
          <i class="fa-solid fa-upload"></i> Загрузить .json
          <input type="file" accept=".json,application/json" data-action="cfg-file" hidden>
        </label>
      </div>
      <textarea class="dh-cfg-textarea" name="cfgJson" rows="15">${escapeHtml(jsonPretty)}</textarea>
      <div class="dh-cfg-foot">
        <button type="button" class="dh-btn btn-danger-soft" data-action="cfg-reset"><i class="fa-solid fa-rotate-left"></i> Сбросить к дефолту</button>
        <button type="button" class="dh-btn btn-ok" data-action="cfg-import"><i class="fa-solid fa-file-import"></i> Импортировать JSON</button>
      </div>
    `;
    return root;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
  }

  _onRender() {
    const el = this.element;
    const ta = el.querySelector("[name='cfgJson']");

    el.querySelector("[data-action='cfg-download']")?.addEventListener("click", () => {
      const blob = new Blob([ta.value], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `drakkenheim-hideout-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    el.querySelector("[data-action='cfg-copy']")?.addEventListener("click", async () => {
      await navigator.clipboard.writeText(ta.value);
      ui.notifications.info("JSON конфигурации скопирован в буфер обмена.");
    });

    el.querySelector("[data-action='cfg-file']")?.addEventListener("change", async (e) => {
      const file = e.currentTarget.files?.[0];
      if (!file) return;
      ta.value = await file.text();
      ui.notifications.info("Файл загружен в окно. Нажмите «Импортировать JSON» для применения.");
    });

    el.querySelector("[data-action='cfg-import']")?.addEventListener("click", async () => {
      const res = await dispatchHideoutAction("importState", { jsonText: ta.value });
      if (res.ok) this.close();
    });

    el.querySelector("[data-action='cfg-reset']")?.addEventListener("click", async () => {
      const ok = await confirmDialog(
        "Сбросить базу к дефолтному пресету",
        "<p><strong>Внимание!</strong> Все накопленные материалы, золото, улучшения станций, Схрон и кастомные рецепты будут сброшены к стартовому пресету. Продолжить?</p>"
      );
      if (ok) {
        const res = await dispatchHideoutAction("resetState", {});
        if (res.ok) this.render({ force: false });
      }
    });
  }
}

// =============================================================================
// МОДАЛЬНАЯ КАРТОЧКА МАТЕРИАЛА (ApplicationV2 + v14 FilePicker)
// =============================================================================

export class MaterialEditorApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "drakkenheim-material-editor",
    classes: ["drakkenheim-hideout", "dh-mat-editor-app"],
    window: {
      title: "Карточка материала",
      icon: "fa-solid fa-cubes",
      resizable: true
    },
    position: {
      width: 540,
      height: "auto"
    }
  };

  constructor({ material = null, ...options } = {}) {
    super(options);
    this._isNew = !material;
    this._isCustom = !material || Boolean(material.isCustom);
    this._draft = material
      ? {
          id: material.id,
          name: material.name || "",
          short: material.short || "",
          group: material.group || "craft",
          icon: material.icon || material.img || "icons/svg/item-bag.svg",
          img: material.img || "icons/svg/item-bag.svg",
          priceGp: Number.isFinite(Number(material.priceGp)) ? Number(material.priceGp) : 0,
          weight: Number.isFinite(Number(material.weight)) ? Number(material.weight) : 0.5,
          itemUuid: material.itemUuid || "",
          initialQty: 0,
          syncLibrary: true
        }
      : {
          id: "",
          name: "",
          short: "",
          group: "craft",
          icon: "icons/svg/item-bag.svg",
          img: "icons/svg/item-bag.svg",
          priceGp: 0,
          weight: 0.5,
          itemUuid: "",
          initialQty: 0,
          syncLibrary: true
        };
  }

  get title() {
    return this._isNew ? "Новый крафтовый материал" : `Редактировать: ${this._draft.name}`;
  }

  async _renderHTML() {
    const d = this._draft;
    const target = resolveMaterialLibraryTarget();
    const root = document.createElement("div");
    root.className = "dh-mat-editor";

    root.innerHTML = `
      <div class="dh-me-body">
        <div class="dh-form-grid">
          <label class="span-2">Название материала *
            <input type="text" name="matName" value="${escapeHtml(d.name)}" placeholder="Напр.: Осколок звёздного железа" required>
          </label>

          <label class="span-2">Приписка / описание (отображается под названием и идёт в описание Item)
            <input type="text" name="matShort" value="${escapeHtml(d.short)}" placeholder="Напр.: Редкий реагент для кузни и алхимии">
          </label>

          <label class="span-2">Группа материалов
            <select name="matGroup">
              ${MATERIAL_GROUPS.map((g) => `<option value="${g.id}" ${d.group === g.id ? "selected" : ""}>${escapeHtml(g.title)}</option>`).join("")}
            </select>
          </label>

          <div class="span-2 dh-me-icon-field">
            <span class="dh-me-label">Иконка (путь к .webp/.png/.svg или класс FontAwesome)</span>
            <div class="dh-me-icon-row">
              <div class="dh-me-preview" data-role="icon-preview" title="Превью иконки">
                ${renderMaterialIconHtml(d)}
              </div>
              <input type="text" name="matIcon" value="${escapeHtml(d.icon)}" placeholder="custom-icons/mat.webp или fa-solid fa-cube">
              <button type="button" class="dh-btn btn-octarine" data-action="pick-icon" title="Выбрать изображение через FilePicker">
                <i class="fa-solid fa-folder-open"></i> FilePicker
              </button>
            </div>
          </div>

          <label>Цена (зм)
            <input type="number" name="matPrice" min="0" step="0.1" value="${d.priceGp}">
          </label>

          <label>Вес (фнт)
            <input type="number" name="matWeight" min="0" step="0.1" value="${d.weight}">
          </label>

          ${this._isNew ? `
            <label class="span-2">Начальное количество в Схроне
              <input type="number" name="matInitQty" min="0" step="1" value="${d.initialQty}">
            </label>` : ""}

          <div class="span-2 dh-me-uuid-field">
            <span class="dh-me-label">Привязка к предмету Foundry (itemUuid — перетащите Item из компендиума или вкладки Items)</span>
            <div class="dh-me-uuid-row">
              <input type="text" name="matUuid" data-role="mat-uuid-drop" value="${escapeHtml(d.itemUuid)}" placeholder="Compendium.world.homebrew-2024.Item.xxx или Item.xxx">
              ${d.itemUuid ? `
                <button type="button" class="dh-icon-btn" data-action="open-linked-item" title="Открыть лист привязанного предмета">
                  <i class="fa-solid fa-up-right-from-square"></i>
                </button>
                <button type="button" class="dh-icon-btn is-del" data-action="clear-uuid" title="Отвязать UUID">
                  <i class="fa-solid fa-link-slash"></i>
                </button>` : ""}
            </div>
          </div>

          <label class="span-2 dh-check-inline dh-me-sync-check">
            <input type="checkbox" name="matSyncLib" ${d.syncLibrary ? "checked" : ""}>
            <span>Автоматически создать / обновить <strong>Item</strong> в библиотеке <span class="dh-muted">(${escapeHtml(target.label)})</span></span>
          </label>
        </div>
      </div>

      <div class="dh-me-foot">
        <div class="dh-me-foot-left">
          ${(!this._isNew && this._isCustom) ? `
            <button type="button" class="dh-btn btn-danger-soft" data-action="mat-delete-modal">
              <i class="fa-solid fa-trash"></i> Удалить материал
            </button>` : ""}
          ${(!this._isNew && !this._isCustom) ? `
            <button type="button" class="dh-btn btn-danger-soft" data-action="mat-reset-base">
              <i class="fa-solid fa-rotate-left"></i> Сбросить к стандарту
            </button>` : ""}
        </div>
        <div class="dh-me-foot-right">
          <button type="button" class="dh-btn btn-subtle" data-action="mat-cancel">Отмена</button>
          <button type="button" class="dh-btn btn-gold" data-action="mat-save">
            <i class="fa-solid fa-floppy-disk"></i> Сохранить
          </button>
        </div>
      </div>
    `;

    return root;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
  }

  _syncDraftFromForm() {
    const el = this.element;
    if (!el) return;
    this._draft.name = el.querySelector("[name='matName']")?.value ?? "";
    this._draft.short = el.querySelector("[name='matShort']")?.value ?? "";
    this._draft.group = el.querySelector("[name='matGroup']")?.value ?? "craft";
    this._draft.icon = el.querySelector("[name='matIcon']")?.value ?? "";
    if (isImageIconPath(this._draft.icon)) this._draft.img = this._draft.icon.trim();
    const p = Number(el.querySelector("[name='matPrice']")?.value);
    const w = Number(el.querySelector("[name='matWeight']")?.value);
    this._draft.priceGp = Number.isFinite(p) ? Math.max(0, p) : 0;
    this._draft.weight = Number.isFinite(w) ? Math.max(0, w) : 0.5;
    this._draft.itemUuid = el.querySelector("[name='matUuid']")?.value?.trim() ?? "";
    this._draft.syncLibrary = Boolean(el.querySelector("[name='matSyncLib']")?.checked);
    const initInp = el.querySelector("[name='matInitQty']");
    if (initInp) this._draft.initialQty = Math.max(0, Math.round(Number(initInp.value) || 0));
  }

  _onRender() {
    const el = this.element;

    // Живое превью иконки при вводе
    const iconInput = el.querySelector("[name='matIcon']");
    const previewBox = el.querySelector("[data-role='icon-preview']");
    iconInput?.addEventListener("input", () => {
      const val = iconInput.value.trim();
      this._draft.icon = val;
      if (isImageIconPath(val)) this._draft.img = val;
      if (previewBox) previewBox.innerHTML = renderMaterialIconHtml(this._draft);
    });

    // Строго v14 FilePicker
    el.querySelector("[data-action='pick-icon']")?.addEventListener("click", () => {
      this._syncDraftFromForm();
      const FilePickerV14 = foundry.applications.apps.FilePicker.implementation;
      const current = isImageIconPath(this._draft.icon) ? this._draft.icon.trim() : "";
      const fp = new FilePickerV14({
        type: "image",
        current,
        callback: (path) => {
          if (!path) return;
          this._draft.icon = path;
          this._draft.img = path;
          if (iconInput) iconInput.value = path;
          if (previewBox) previewBox.innerHTML = renderMaterialIconHtml(this._draft);
        }
      });
      fp.render({ force: true });
    });

    // Drag & Drop существующего Item в поле itemUuid
    const uuidInput = el.querySelector("[data-role='mat-uuid-drop']");
    if (uuidInput) {
      uuidInput.addEventListener("dragover", (e) => {
        e.preventDefault();
        uuidInput.classList.add("is-dragover");
      });
      uuidInput.addEventListener("dragleave", () => uuidInput.classList.remove("is-dragover"));
      uuidInput.addEventListener("drop", async (e) => {
        e.preventDefault();
        uuidInput.classList.remove("is-dragover");
        const data = getDragData(e);
        if (data?.type !== "Item" || !data.uuid) {
          ui.notifications.warn("Перетащите сюда документ Item из компендиума или вкладки Items.");
          return;
        }
        this._syncDraftFromForm();
        this._draft.itemUuid = data.uuid;
        try {
          const doc = await fromUuid(data.uuid);
          if (doc && doc.documentName === "Item") {
            if (!this._draft.name.trim()) this._draft.name = doc.name || "";
            if (doc.img && (this._isNew || !isImageIconPath(this._draft.icon))) {
              this._draft.icon = doc.img;
              this._draft.img = doc.img;
            }
            if (this._isNew) {
              const p = Number(doc.system?.price?.value);
              const w = Number(doc.system?.weight?.value);
              if (Number.isFinite(p) && p > 0) this._draft.priceGp = p;
              if (Number.isFinite(w) && w >= 0) this._draft.weight = w;
            }
          }
        } catch (err) {
          console.warn(`${MODULE_ID}: ошибка чтения перетащенного Item`, err);
        }
        this.render({ force: false });
      });
    }

    el.querySelector("[data-action='open-linked-item']")?.addEventListener("click", async () => {
      this._syncDraftFromForm();
      if (!this._draft.itemUuid) return;
      const doc = await fromUuid(this._draft.itemUuid);
      if (doc?.sheet) doc.sheet.render({ force: true });
      else ui.notifications.warn("Не удалось найти предмет по указанному UUID.");
    });

    el.querySelector("[data-action='clear-uuid']")?.addEventListener("click", () => {
      this._syncDraftFromForm();
      this._draft.itemUuid = "";
      this.render({ force: false });
    });

    el.querySelector("[data-action='mat-cancel']")?.addEventListener("click", () => this.close());

    el.querySelector("[data-action='mat-delete-modal']")?.addEventListener("click", async () => {
      const ok = await confirmDialog(
        "Удалить материал",
        `<p>Удалить кастомный материал <strong>${escapeHtml(this._draft.name)}</strong> из реестра Схрона?</p>`
      );
      if (!ok) return;
      const res = await dispatchHideoutAction("deleteCustomMaterial", { matId: this._draft.id });
      if (res.ok) this.close();
    });

    el.querySelector("[data-action='mat-reset-base']")?.addEventListener("click", async () => {
      this._syncDraftFromForm();
      const ok = await confirmDialog(
        "Сбросить к стандарту",
        `<p>Вернуть базовый материал <strong>${escapeHtml(this._draft.name)}</strong> к стандартным названию, иконке, цене и описанию?</p>`
      );
      if (!ok) return;
      const res = await dispatchHideoutAction("resetBaseMaterial", {
        matId: this._draft.id,
        syncLibrary: this._draft.syncLibrary
      });
      if (res.ok) this.close();
    });

    el.querySelector("[data-action='mat-save']")?.addEventListener("click", async () => {
      this._syncDraftFromForm();
      if (!this._draft.name.trim()) {
        ui.notifications.warn("Введите название материала.");
        el.querySelector("[name='matName']")?.focus();
        return;
      }
      const res = await dispatchHideoutAction("saveMaterial", {
        material: {
          id: this._draft.id,
          name: this._draft.name.trim(),
          short: this._draft.short.trim(),
          group: this._draft.group,
          icon: this._draft.icon.trim(),
          img: resolveMaterialItemImg(this._draft),
          priceGp: this._draft.priceGp,
          weight: this._draft.weight,
          itemUuid: this._draft.itemUuid
        },
        initialQty: this._draft.initialQty,
        syncLibrary: this._draft.syncLibrary
      });
      if (res.ok) this.close();
    });
  }
}
