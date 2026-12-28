/**
 * Drakkenheim Hideout — Точка входа, настройки модуля (100% валидные под v14),
 * кнопка на Scene Controls, плавающий герб убежища и публичное API.
 */

import { MODULE_ID, DEFAULT_APPEARANCE, createDefaultState } from "./data-preset.mjs";
import {
  getHideoutState,
  computeDeleriumStatus,
  isBaseModeEnabled,
  dispatchHideoutAction,
  registerHideoutSocket,
  onHideoutStateChanged,
  notifyHideoutListeners,
  getLibraryTargetChoices
} from "./state-manager.mjs";
import { DrakkenheimHideoutApp, HideoutConfigApp, HideoutVisualEditorApp } from "./hideout-app.mjs";

const WIDGET_ID = "dh-floating-widget";
const POS_KEY = `${MODULE_ID}-widget-pos`;

let hideoutApp = null;

function getOrCreateApp() {
  if (!hideoutApp) hideoutApp = new DrakkenheimHideoutApp();
  return hideoutApp;
}

export function openHideout(view = "dashboard") {
  const app = getOrCreateApp();
  app.navigateTo(view);
  return app;
}

export function openStation(stationId) {
  const app = getOrCreateApp();
  app.openStation(stationId);
  return app;
}

// =============================================================================
// ПЛАВАЮЩАЯ КНОПКА-ГЕРБ УБЕЖИЩА (ПЕРЕТАСКИВАЕМАЯ, МОЖНО СКРЫТЬ В НАСТРОЙКАХ)
// =============================================================================

function updateFloatingWidget() {
  const show = game.settings?.get(MODULE_ID, "showFloatingButton");
  if (!show) {
    document.getElementById(WIDGET_ID)?.remove();
    return;
  }

  let el = document.getElementById(WIDGET_ID);
  if (!el) {
    el = document.createElement("div");
    el.id = WIDGET_ID;
    el.className = "dh-widget";
    el.innerHTML = `
      <div class="dh-widget-icon">
        <img src="${DEFAULT_APPEARANCE.baseIcon}" alt="База">
      </div>
      <div class="dh-widget-label">База</div>
      <div class="dh-widget-mode-dot" title="Статус базы"></div>
      <div class="dh-widget-rad" style="display:none;"><i class="fa-solid fa-radiation"></i></div>
    `;

    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
        el.style.left = `${saved.left}px`;
        el.style.top = `${saved.top}px`;
      } else {
        el.style.left = "110px";
        el.style.top = "214px";
      }
    } catch {
      el.style.left = "110px";
      el.style.top = "214px";
    }

    let dragging = false, moved = false;
    let startX = 0, startY = 0, origL = 0, origT = 0;

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      const r = el.getBoundingClientRect();
      origL = r.left;
      origT = r.top;
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 5) moved = true;
      if (!moved) return;
      const maxL = window.innerWidth - el.offsetWidth - 6;
      const maxT = window.innerHeight - el.offsetHeight - 6;
      el.style.left = `${Math.max(6, Math.min(maxL, origL + dx))}px`;
      el.style.top = `${Math.max(6, Math.min(maxT, origT + dy))}px`;
    });

    el.addEventListener("pointerup", (e) => {
      if (!dragging) return;
      dragging = false;
      try { el.releasePointerCapture(e.pointerId); } catch {}
      if (moved) {
        const r = el.getBoundingClientRect();
        localStorage.setItem(POS_KEY, JSON.stringify({ left: r.left, top: r.top }));
      } else {
        openHideout();
      }
    });

    document.body.appendChild(el);
  }

  const state = getHideoutState();
  const rad = computeDeleriumStatus(state);
  const baseMode = isBaseModeEnabled();
  const radBadge = el.querySelector(".dh-widget-rad");
  const modeDot = el.querySelector(".dh-widget-mode-dot");
  el.classList.toggle("is-rad-danger", rad.level === "danger");
  el.classList.toggle("is-raid-mode", !baseMode);
  if (radBadge) radBadge.style.display = rad.level === "danger" ? "flex" : "none";
  if (modeDot) modeDot.title = baseMode ? "Отряд на базе" : "Отряд в руинах";
  el.title = `${state.baseName} (${baseMode ? "На базе" : "В руинах"})\nКазна: ${state.treasuryGp} зм\n${rad.message}`;
}

// =============================================================================
// НАСТРОЙКИ МОДУЛЯ (v14-БЕЗОПАСНАЯ РЕГИСТРАЦИЯ БЕЗ ПУСТЫХ КЛЮЧЕЙ В CHOICES)
// =============================================================================

Hooks.once("init", () => {
  const onUpdate = () => {
    notifyHideoutListeners();
    updateFloatingWidget();
  };

  // Скрытое хранилище состояния базы (инициализируется дефолтным пресетом)
  game.settings.register(MODULE_ID, "hideoutState", {
    scope: "world",
    config: false,
    type: String,
    default: JSON.stringify(createDefaultState()),
    onChange: onUpdate
  });

  // 1. Кто может улучшать станции
  game.settings.register(MODULE_ID, "upgradePermission", {
    name: "Кто может улучшать станции убежища",
    hint: "Определяет, могут ли игроки сами нажимать кнопку «Улучшить станцию», или это право есть только у Мастера.",
    scope: "world",
    config: true,
    type: String,
    choices: {
      gm: "Только Мастер (ГМ)",
      all: "Все игроки и Мастер"
    },
    default: "gm",
    onChange: onUpdate
  });

  // 2. Режим доступа к Общему Схрону
  game.settings.register(MODULE_ID, "stashAccessMode", {
    name: "Доступ игроков к Общему Схрону и крафту",
    hint: "В режиме «Только на Базе» игроки не смогут брать предметы из Схрона и крафтить посреди боя в руинах, пока ГМ не включит «Режим Базы».",
    scope: "world",
    config: true,
    type: String,
    choices: {
      base_only: "Только в «Режиме Базы» (переключается ГМом)",
      always: "Свободный доступ всегда"
    },
    default: "base_only",
    onChange: onUpdate
  });

  // 3. Текущий статус «Режим Базы»
  game.settings.register(MODULE_ID, "isBaseMode", {
    name: "Сейчас активен «Режим Базы»",
    hint: "Включено — отряд в убежище (Схрон и крафт открыты). Выключено — отряд в руинах. Также переключается одной кнопкой внутри окна Убежища.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: onUpdate
  });

  // 4. UUID-интеграция с модулем боевых стимуляторов
  game.settings.register(MODULE_ID, "stimBasicUuid", {
    name: "UUID предмета: Боевой стимулятор (Кустарный)",
    hint: "Опционально. Вставьте UUID предмета (например, Item.xxxx или Compendium.xxx), который будет выдаваться при крафте кустарного стимулятора в Алхимии.",
    scope: "world",
    config: true,
    type: String,
    default: "",
    onChange: onUpdate
  });

  game.settings.register(MODULE_ID, "stimPureUuid", {
    name: "UUID предмета: Чистый боевой стимулятор",
    hint: "Опционально. UUID предмета для рецепта Тира 3 «Чистый боевой стимулятор» в Алхимии.",
    scope: "world",
    config: true,
    type: String,
    default: "",
    onChange: onUpdate
  });

  game.settings.register(MODULE_ID, "stimAntidoteUuid", {
    name: "UUID предмета: Стабилизатор зависимости / Антидот",
    hint: "Опционально. UUID предмета для рецепта Тира 2 «Стабилизатор зависимости» в Медблоке.",
    scope: "world",
    config: true,
    type: String,
    default: "",
    onChange: onUpdate
  });

  // 5. Клиентская опция показа плавающей кнопки
  game.settings.register(MODULE_ID, "showFloatingButton", {
    name: "Показывать плавающую кнопку «База» на экране",
    hint: "Если выключить, Убежище всё равно будет доступно через панель инструментов слева (Scene Controls) или макрос.",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => updateFloatingWidget()
  });

  // 5b. Звуковые эффекты крафта и интерфейса (клиентские настройки v2.0)
  game.settings.register(MODULE_ID, "enableSounds", {
    name: "Звуковые эффекты Убежища (крафт, апгрейд, казна)",
    hint: "Включает встроенные процедурные звуки при крафте, улучшении станций, работе со Схроном и Казной.",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => notifyHideoutListeners()
  });

  game.settings.register(MODULE_ID, "soundVolume", {
    name: "Громкость звуков Убежища",
    hint: "Регулировка громкости встроенных звуковых эффектов модуля.",
    scope: "client",
    config: true,
    type: Number,
    range: { min: 0, max: 1, step: 0.05 },
    default: 0.6
  });

  game.settings.register(MODULE_ID, "customCraftSound", {
    name: "Свой аудиофайл при крафте (опционально)",
    hint: "Оставьте пустым для встроенных звуков по типу станции, или укажите путь к .ogg/.wav/.mp3 файлу.",
    scope: "world",
    config: true,
    type: String,
    filePicker: "audio",
    default: ""
  });

  // 6. Кнопка «Экспорт / Импорт конфигурации базы (JSON)» в Настройках модуля
  game.settings.registerMenu(MODULE_ID, "backupMenu", {
    name: "Экспорт / Импорт конфигурации базы (JSON)",
    label: "Открыть Экспорт / Импорт",
    hint: "Скачать резервную копию базы, отредактировать баланс или импортировать JSON-конфигурацию.",
    icon: "fa-solid fa-file-code",
    type: HideoutConfigApp,
    restricted: true
  });
});

// =============================================================================
// КНОПКА НА ПАНЕЛИ ИНСТРУМЕНТОВ СЦЕНЫ (v14 OBJECT + LEGACY ARRAY)
// =============================================================================

Hooks.on("getSceneControlButtons", (controls) => {
  const toolDef = {
    name: "drakkenheim-hideout",
    title: "Убежище (База партии)",
    icon: "fa-solid fa-dungeon",
    button: true,
    visible: true,
    onChange: () => openHideout(),
    onClick: () => openHideout()
  };

  if (Array.isArray(controls)) {
    const tokenCtrl = controls.find((c) => c.name === "token" || c.name === "tokens");
    if (tokenCtrl?.tools) {
      if (Array.isArray(tokenCtrl.tools)) tokenCtrl.tools.push(toolDef);
      else tokenCtrl.tools["drakkenheim-hideout"] = toolDef;
    }
  } else if (controls && typeof controls === "object") {
    const tokenGroup = controls.tokens ?? controls.token ?? Object.values(controls)[0];
    if (tokenGroup?.tools) {
      if (Array.isArray(tokenGroup.tools)) tokenGroup.tools.push(toolDef);
      else tokenGroup.tools["drakkenheim-hideout"] = toolDef;
    }
  }
});

// =============================================================================
// READY: РЕГИСТРАЦИЯ API, СОКЕТОВ И ПОДПИСКИ НА ОБНОВЛЕНИЯ
// =============================================================================

Hooks.once("ready", () => {
  // Целевое место хранения предметов материалов (World Compendium / папка Items)
  game.settings.register(MODULE_ID, "materialLibraryTarget", {
    name: "Библиотека предметов для крафтовых материалов",
    hint: "Куда сохранять реальные Item-документы материалов. В режиме «Авто» ищется World-компендиум world.homebrew-2024, а при его отсутствии используется папка «Материалы для крафта» во вкладке Items мира.",
    scope: "world",
    config: true,
    type: String,
    choices: getLibraryTargetChoices(),
    default: "auto",
    onChange: () => notifyHideoutListeners()
  });

  registerHideoutSocket();

  onHideoutStateChanged(() => {
    if (hideoutApp?.rendered) hideoutApp.render({ force: false });
  });

  // Публичный API для макросов и привязки к тайлам/токенам сцены
  const mod = game.modules.get(MODULE_ID);
  if (mod) {
    mod.api = {
      openHideout: (view = "dashboard") => openHideout(view),
      openStation: (stationId) => openStation(stationId),
      openStash: () => openHideout("stash"),
      openConfig: () => new HideoutConfigApp().render({ force: true }),
      openAppearance: (stationId = null) => new HideoutVisualEditorApp({ stationId }).render({ force: true }),
      getState: () => getHideoutState(),
      addMaterial: (matId, delta = 1) => dispatchHideoutAction("materialAdjust", { matId, delta }),
      syncMaterialsLibrary: () => dispatchHideoutAction("syncMaterialsLibrary", {}),
      adjustTreasury: (delta) => dispatchHideoutAction("treasuryAdjust", { delta, syncActorGold: false }),
      setBaseMode: async (enabled) => {
        if (!game.user.isGM) return ui.notifications.warn("Только ГМ может менять Режим Базы.");
        await game.settings.set(MODULE_ID, "isBaseMode", Boolean(enabled));
      }
    };
  }

  updateFloatingWidget();
});

// Перерисовываем при обновлении золота/предметов выбранного актёра
Hooks.on("updateActor", (actor) => {
  if (actor.type !== "character") return;
  if (hideoutApp?.rendered && hideoutApp._selectedActorId === actor.id) {
    hideoutApp.render({ force: false });
  }
});
