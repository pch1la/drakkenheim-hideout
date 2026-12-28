/**
 * Drakkenheim Hideout — Хранилище состояния, сокет-синхронизация (игрок <-> ГМ),
 * логика крафта, апгрейдов, схрона, казны и чата.
 */

import {
  MODULE_ID,
  SOCKET_NAME,
  DEFAULT_APPEARANCE,
  DEFAULT_STATION_VISUALS,
  DEFAULT_MATERIALS,
  DEFAULT_STATIONS,
  STATION_ORDER,
  SECURITY_RATINGS,
  VAULT_LIMITS,
  createDefaultState
} from "./data-preset.mjs";

const pendingRequests = new Map();
const stateListeners = new Set();
let gmActionQueue = Promise.resolve();

/**
 * Сериализует мутирующие операции на стороне ГМа, исключая гонки при двойном клике
 * или одновременном крафте нескольких игроков.
 */
function enqueueGMWork(fn) {
  const run = gmActionQueue.then(fn, fn);
  gmActionQueue = run.catch(() => {});
  return run;
}

export function toNonNegInt(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : fallback;
}

export function toPosInt(val, fallback = 1) {
  const n = Number(val);
  return (Number.isFinite(n) && n >= 1) ? Math.round(n) : fallback;
}

export function escapeHtml(val) {
  return foundry.utils.escapeHTML(String(val ?? ""));
}

export function normStr(val) {
  return String(val ?? "").trim().toLowerCase().replace(/ё/g, "е");
}

export const MATERIAL_FOLDER_NAME = "Материалы для крафта";
const DEFAULT_MAT_IMG = "icons/svg/item-bag.svg";
const IMAGE_PATH_RX = /\.(webp|png|jpe?g|svg|gif|avif)(\?.*)?$/i;

/**
 * Определяет, является ли строка путём к файлу изображения (обратная совместимость с FA-классами).
 */
export function isImageIconPath(val) {
  if (!val || typeof val !== "string") return false;
  const s = val.trim();
  if (!s) return false;
  return IMAGE_PATH_RX.test(s) || s.includes("/") || /^https?:\/\//i.test(s);
}

/**
 * Возвращает валидный путь к изображению для Item.img в Foundry.
 */
export function resolveMaterialItemImg(mat) {
  if (isImageIconPath(mat?.icon)) return mat.icon.trim();
  if (isImageIconPath(mat?.img)) return mat.img.trim();
  return DEFAULT_MAT_IMG;
}

/**
 * Список вариантов настройки целевого хранилища предметов материалов (без пустых ключей — v14-safe).
 */
export function getLibraryTargetChoices() {
  const choices = {
    auto: "Авто (world.homebrew-2024 → иначе папка Items мира)",
    world: `Вкладка Items мира (папка «${MATERIAL_FOLDER_NAME}»)`
  };
  if (game.packs) {
    for (const pack of game.packs) {
      if (pack.documentName !== "Item") continue;
      if (pack.metadata?.packageType !== "world") continue;
      choices[pack.collection] = `Компендиум мира: ${pack.metadata.label} (${pack.collection})`;
    }
  }
  return choices;
}

/**
 * Разрешает целевой World Compendium или вкладку Items мира.
 */
export function resolveMaterialLibraryTarget() {
  let setting = "auto";
  try {
    setting = game.settings.get(MODULE_ID, "materialLibraryTarget") || "auto";
  } catch {
    setting = "auto";
  }

  if (setting === "world") {
    return { mode: "world", pack: null, label: `Items мира / ${MATERIAL_FOLDER_NAME}` };
  }

  if (setting !== "auto") {
    const chosen = game.packs?.get(setting);
    if (chosen && chosen.documentName === "Item") {
      return { mode: "pack", pack: chosen, label: `${chosen.metadata.label} (${chosen.collection})` };
    }
  }

  const exact = game.packs?.get("world.homebrew-2024");
  if (exact && exact.documentName === "Item") {
    return { mode: "pack", pack: exact, label: `${exact.metadata.label} (${exact.collection})` };
  }

  const fuzzy = game.packs?.find(
    (p) => p.documentName === "Item"
      && p.metadata?.packageType === "world"
      && (/homebrew[-_\s]?2024/i.test(p.collection) || /homebrew\s*2024/i.test(p.metadata?.label || ""))
  );
  if (fuzzy) {
    return { mode: "pack", pack: fuzzy, label: `${fuzzy.metadata.label} (${fuzzy.collection})` };
  }

  return { mode: "world", pack: null, label: `Items мира / ${MATERIAL_FOLDER_NAME}` };
}

function normalizeMaterialRecord(raw, base = null) {
  const src = base ? { ...base, ...(raw || {}) } : (raw || {});
  const priceNum = Number(src.priceGp);
  const weightNum = Number(src.weight);
  const iconStr = typeof src.icon === "string" && src.icon.trim()
    ? src.icon.trim()
    : (base?.icon || "fa-solid fa-cube");
  const imgStr = isImageIconPath(iconStr)
    ? iconStr
    : (isImageIconPath(src.img) ? src.img.trim() : (base?.img || DEFAULT_MAT_IMG));

  return {
    id: base ? base.id : String(src.id || ""),
    group: ["craft", "organic", "trophy", "drakkenheim"].includes(src.group) ? src.group : (base?.group || "craft"),
    name: String(src.name || base?.name || "Материал").trim(),
    short: String(src.short ?? base?.short ?? "").trim(),
    icon: iconStr,
    img: imgStr,
    priceGp: Number.isFinite(priceNum) ? Math.max(0, priceNum) : (base?.priceGp ?? 0),
    weight: Number.isFinite(weightNum) ? Math.max(0, weightNum) : (base?.weight ?? 0.5),
    itemUuid: String(src.itemUuid || "").trim(),
    isCustom: !base,
    isOverridden: Boolean(base && raw)
  };
}

export function onHideoutStateChanged(fn) {
  stateListeners.add(fn);
  return () => stateListeners.delete(fn);
}

export function notifyHideoutListeners() {
  for (const fn of stateListeners) {
    try { fn(); } catch (err) { console.error(`${MODULE_ID}: listener error`, err); }
  }
}

// =============================================================================
// ЧТЕНИЕ И НОРМАЛИЗАЦИЯ СОСТОЯНИЯ
// =============================================================================

export function getHideoutState() {
  const def = createDefaultState();
  let parsed = null;
  try {
    const raw = game.settings.get(MODULE_ID, "hideoutState");
    if (raw && typeof raw === "string") parsed = JSON.parse(raw);
    else if (raw && typeof raw === "object") parsed = raw;
  } catch (err) {
    console.warn(`${MODULE_ID}: повреждён JSON состояния, используется пресет.`, err);
  }
  if (!parsed || typeof parsed !== "object") return def;

  const rawApp = (parsed.appearance && typeof parsed.appearance === "object" && !Array.isArray(parsed.appearance))
    ? parsed.appearance
    : {};
  const dimNum = Number(rawApp.backdropDim);
  const rawStationOv = (parsed.stationOverrides && typeof parsed.stationOverrides === "object" && !Array.isArray(parsed.stationOverrides))
    ? parsed.stationOverrides
    : {};
  const stationOverrides = {};
  for (const sid of STATION_ORDER) {
    const ov = rawStationOv[sid];
    if (ov && typeof ov === "object") {
      const icon = typeof ov.icon === "string" ? ov.icon.trim() : "";
      const backdrop = typeof ov.backdrop === "string" ? ov.backdrop.trim() : "";
      if (icon || backdrop) stationOverrides[sid] = { icon, backdrop };
    }
  }

  const state = {
    schemaVersion: 2,
    baseName: typeof parsed.baseName === "string" && parsed.baseName.trim()
      ? parsed.baseName.trim()
      : def.baseName,
    treasuryGp: toNonNegInt(parsed.treasuryGp, 0),
    appearance: {
      baseBackdrop: typeof rawApp.baseBackdrop === "string" ? rawApp.baseBackdrop.trim() : "",
      stashBackdrop: typeof rawApp.stashBackdrop === "string" ? rawApp.stashBackdrop.trim() : "",
      backdropDim: Number.isFinite(dimNum) ? Math.max(0.25, Math.min(0.88, dimNum)) : DEFAULT_APPEARANCE.backdropDim
    },
    stationOverrides,
    materials: { ...def.materials, ...(parsed.materials || {}) },
    materialOverrides: (parsed.materialOverrides && typeof parsed.materialOverrides === "object" && !Array.isArray(parsed.materialOverrides))
      ? parsed.materialOverrides
      : {},
    customMaterials: Array.isArray(parsed.customMaterials) ? parsed.customMaterials : [],
    stations: {},
    recipes: Array.isArray(parsed.recipes) ? parsed.recipes : def.recipes,
    stashItems: Array.isArray(parsed.stashItems) ? parsed.stashItems : [],
    bestiary: Array.isArray(parsed.bestiary) ? parsed.bestiary : def.bestiary,
    routes: Array.isArray(parsed.routes) ? parsed.routes : def.routes,
    activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : []
  };

  // Нормализация всех материалов
  for (const m of state.customMaterials) {
    if (m?.id && !(m.id in state.materials)) state.materials[m.id] = 0;
  }
  for (const k of Object.keys(state.materials)) {
    state.materials[k] = Math.max(0, Math.round(Number(state.materials[k]) || 0));
  }

  // Нормализация станций
  for (const sid of STATION_ORDER) {
    const src = parsed.stations?.[sid] || {};
    state.stations[sid] = {
      tier: Math.max(0, Math.min(3, Math.round(Number(src.tier) || 0))),
      specialUnlocked: {
        1: Boolean(src.specialUnlocked?.[1]),
        2: Boolean(src.specialUnlocked?.[2]),
        3: Boolean(src.specialUnlocked?.[3])
      }
    };
  }

  return state;
}

export async function saveHideoutStateAsGM(state) {
  if (!game.user.isGM) throw new Error("Только ГМ может напрямую сохранять состояние базы.");
  await game.settings.set(MODULE_ID, "hideoutState", JSON.stringify(state));
  return state;
}

/**
 * Возвращает разрешённые иконку и задник для станции (с учётом кастомных переопределений ГМ).
 */
export function getStationVisuals(state, stationId) {
  const def = DEFAULT_STATION_VISUALS[stationId] || {};
  const meta = DEFAULT_STATIONS[stationId] || {};
  const ov = state?.stationOverrides?.[stationId] || {};
  const defaultIcon = def.icon || meta.icon || "fa-solid fa-cube";
  const defaultBackdrop = def.backdrop || DEFAULT_APPEARANCE.baseBackdrop;
  return {
    icon: ov.icon || defaultIcon,
    backdrop: ov.backdrop || defaultBackdrop,
    defaultIcon,
    defaultBackdrop,
    isCustomIcon: Boolean(ov.icon),
    isCustomBackdrop: Boolean(ov.backdrop)
  };
}

/**
 * Возвращает актуальный URL задника и степень затемнения для текущего экрана.
 */
export function getViewBackdrop(state, view = "dashboard") {
  const app = state?.appearance || {};
  const dim = Number.isFinite(Number(app.backdropDim))
    ? Math.max(0.25, Math.min(0.88, Number(app.backdropDim)))
    : DEFAULT_APPEARANCE.backdropDim;

  if (view === "stash") {
    return {
      url: app.stashBackdrop || DEFAULT_APPEARANCE.stashBackdrop,
      dim,
      isCustom: Boolean(app.stashBackdrop)
    };
  }
  if (typeof view === "string" && view.startsWith("station:")) {
    const sid = view.slice(8);
    const vis = getStationVisuals(state, sid);
    return {
      url: vis.backdrop,
      dim,
      isCustom: vis.isCustomBackdrop
    };
  }
  return {
    url: app.baseBackdrop || DEFAULT_APPEARANCE.baseBackdrop,
    dim,
    isCustom: Boolean(app.baseBackdrop)
  };
}

export function getAllMaterials(state) {
  const overrides = (state?.materialOverrides && typeof state.materialOverrides === "object")
    ? state.materialOverrides
    : {};
  const baseList = DEFAULT_MATERIALS.map((defMat) =>
    normalizeMaterialRecord(overrides[defMat.id], defMat)
  );
  const customList = (Array.isArray(state?.customMaterials) ? state.customMaterials : [])
    .filter((m) => m && m.id)
    .map((m) => normalizeMaterialRecord(m, null));
  return [...baseList, ...customList];
}

export function getMaterialMap(state) {
  const map = new Map();
  for (const m of getAllMaterials(state)) {
    map.set(m.id, m);
  }
  return map;
}

export function canUserUpgrade() {
  if (game.user.isGM) return true;
  return game.settings.get(MODULE_ID, "upgradePermission") === "all";
}

export function isBaseModeEnabled() {
  return Boolean(game.settings.get(MODULE_ID, "isBaseMode"));
}

export function canUserAccessStash() {
  if (game.user.isGM) return true;
  const mode = game.settings.get(MODULE_ID, "stashAccessMode");
  if (mode === "always") return true;
  return isBaseModeEnabled();
}

export function computeDeleriumStatus(state) {
  const vaultTier = state.stations?.vault?.tier ?? 0;
  const limits = VAULT_LIMITS[vaultTier] ?? VAULT_LIMITS[0];
  const dust = state.materials?.delerium_dust ?? 0;
  const shards = state.materials?.delerium_shard ?? 0;
  const crystals = state.materials?.delerium_crystal ?? 0;

  const shardOver = shards > limits.shards;
  const crystalOver = crystals > limits.crystals;
  const danger = shardOver || crystalOver;

  const shardNear = !danger && Number.isFinite(limits.shards) && limits.shards > 0 && shards >= limits.shards;
  const crystalNear = !danger && Number.isFinite(limits.crystals) && limits.crystals > 0 && crystals >= limits.crystals;
  const level = danger ? "danger" : (shardNear || crystalNear ? "warn" : "safe");

  let message = "Фон в пределах нормы. Свинцовое экранирование удерживает излучение.";
  if (danger) {
    const reasons = [];
    if (shardOver) reasons.push(`осколки (${shards}/${limits.shards})`);
    if (crystalOver) reasons.push(`кристаллы (${crystals}/${limits.crystals})`);
    message = `ОПАСНЫЙ ФОН! Превышен предел Свинцового схрона (Т${vaultTier}): ${reasons.join(", ")}. Риск заражения базы!`;
  } else if (level === "warn") {
    message = `Хранилище делериума (Т${vaultTier}) заполнено до безопасного предела.`;
  }

  return {
    level,
    vaultTier,
    dust,
    shards,
    crystals,
    maxShards: limits.shards,
    maxCrystals: limits.crystals,
    limitLabel: limits.label,
    message
  };
}

export function resolveRecipeItemUuid(recipe) {
  if (recipe?.linkedItemUuid?.trim()) return recipe.linkedItemUuid.trim();
  if (recipe?.settingUuidKey) {
    try {
      const v = game.settings.get(MODULE_ID, recipe.settingUuidKey);
      if (v && typeof v === "string" && v.trim()) return v.trim();
    } catch {}
  }
  return "";
}

export function checkResourceAvailability(state, materialsCost = {}, goldCost = 0) {
  const matMap = getMaterialMap(state);
  const missing = [];
  const items = [];

  for (const [matId, neededRaw] of Object.entries(materialsCost || {})) {
    const needed = Math.max(0, Math.round(Number(neededRaw) || 0));
    if (needed <= 0) continue;
    const have = state.materials?.[matId] ?? 0;
    const meta = matMap.get(matId);
    const ok = have >= needed;
    items.push({
      id: matId,
      name: meta?.name ?? matId,
      icon: meta?.icon ?? "fa-solid fa-cube",
      img: meta?.img ?? DEFAULT_MAT_IMG,
      needed,
      have,
      ok
    });
    if (!ok) missing.push(`${meta?.name ?? matId} (${have}/${needed})`);
  }

  const goldNeeded = Math.max(0, Math.round(Number(goldCost) || 0));
  const goldHave = state.treasuryGp ?? 0;
  const goldOk = goldHave >= goldNeeded;
  if (!goldOk) missing.push(`Казна базы (${goldHave}/${goldNeeded} зм)`);

  return {
    ok: missing.length === 0,
    items,
    goldNeeded,
    goldHave,
    goldOk,
    missing
  };
}

function pushLog(state, text) {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const arr = Array.isArray(state.activityLog) ? [...state.activityLog] : [];
  arr.unshift(`[${time}] ${text}`);
  state.activityLog = arr.slice(0, 20);
}

// =============================================================================
// ГРАФИЧЕСКИЕ КАРТОЧКИ В ЧАТ FOUNDRY (ГОТИЧЕСКИЙ СТИЛЬ ДРАККЕНХЕЙМА)
// =============================================================================

async function postHideoutChat({ title, subtitle = "", bodyHtml, accent = "#d4a24c", speakerActor = null }) {
  const speaker = speakerActor
    ? ChatMessage.getSpeaker({ actor: speakerActor })
    : { alias: "Убежище Драккенхейма" };

  await ChatMessage.create({
    speaker,
    content: `
      <div style="
        border: 1px solid ${accent}66;
        border-left: 4px solid ${accent};
        background: linear-gradient(160deg, #131722 0%, #0c0e14 100%);
        color: #e7dcc8;
        border-radius: 6px;
        padding: 9px 11px;
        font-size: 13px;
        box-shadow: inset 0 0 18px rgba(0,0,0,0.65);
      ">
        <div style="font-family: Georgia, serif; font-weight: 700; font-size: 14px; color: ${accent}; letter-spacing: 0.3px;">
          ${title}
        </div>
        ${subtitle ? `<div style="font-size: 11px; color: #a79e8e; margin-top: 2px; margin-bottom: 6px;">${subtitle}</div>` : `<div style="height:5px;"></div>`}
        <div style="line-height: 1.4;">${bodyHtml}</div>
      </div>`
  });
}

// =============================================================================
// СОЗДАНИЕ СТАНДАРТНЫХ DND5E ПРЕДМЕТОВ
// =============================================================================

function resolveMaterialLootSubtype() {
  if (CONFIG?.DND5E?.lootTypes?.material) return "material";
  if (CONFIG?.DND5E?.lootTypes?.loot) return "loot";
  if (CONFIG?.DND5E?.lootTypes?.resource) return "resource";
  return "";
}

export function buildMaterialLootItemData(mat, qty = 1) {
  const weightVal = Number.isFinite(Number(mat.weight)) ? Math.max(0, Number(mat.weight)) : 0.5;
  const priceVal = Number.isFinite(Number(mat.priceGp)) ? Math.max(0, Number(mat.priceGp)) : 0;
  const descShort = mat.short ? `<p>${escapeHtml(mat.short)}</p>` : "";

  return {
    name: mat.name,
    type: "loot",
    img: resolveMaterialItemImg(mat),
    system: {
      type: {
        value: resolveMaterialLootSubtype(),
        subtype: ""
      },
      quantity: Math.max(1, Math.round(Number(qty) || 1)),
      price: { value: priceVal, denomination: "gp" },
      weight: { value: weightVal, units: "lb" },
      description: {
        value: `${descShort}<p><strong>Крафтовый материал Убежища.</strong> <em>Перетащите этот предмет в Общий Схрон Убежища — он автоматически зачислится в счётчик материалов.</em></p>`
      },
      source: { book: "Drakkenheim Hideout" }
    },
    flags: {
      [MODULE_ID]: { materialId: mat.id }
    }
  };
}

async function ensureMaterialLibraryFolder(pack = null) {
  if (pack) {
    let folder = pack.folders?.find((f) => f.name === MATERIAL_FOLDER_NAME && !f.folder)
      ?? pack.folders?.find((f) => f.name === MATERIAL_FOLDER_NAME);
    if (!folder) {
      folder = await Folder.create(
        { name: MATERIAL_FOLDER_NAME, type: "Item", color: "#8c52ff" },
        { pack: pack.collection }
      );
    }
    return folder;
  }

  let folder = game.folders.find((f) => f.type === "Item" && f.name === MATERIAL_FOLDER_NAME && !f.folder)
    ?? game.folders.find((f) => f.type === "Item" && f.name === MATERIAL_FOLDER_NAME);
  if (!folder) {
    folder = await Folder.create({ name: MATERIAL_FOLDER_NAME, type: "Item", color: "#8c52ff" });
  }
  return folder;
}

async function withUnlockedPack(pack, fn) {
  if (!pack) return await fn();
  const wasLocked = Boolean(pack.locked);
  if (wasLocked) await pack.configure({ locked: false });
  try {
    return await fn();
  } finally {
    if (wasLocked) {
      try { await pack.configure({ locked: true }); } catch {}
    }
  }
}

async function findLibraryItemByMaterialId(matId, target) {
  if (target.pack) {
    try {
      const idx = await target.pack.getIndex({ fields: [`flags.${MODULE_ID}.materialId`] });
      const entry = idx.find((e) => e.flags?.[MODULE_ID]?.materialId === matId);
      if (entry) return await target.pack.getDocument(entry._id);
    } catch {
      const docs = await target.pack.getDocuments();
      const found = docs.find((d) => d.flags?.[MODULE_ID]?.materialId === matId);
      if (found) return found;
    }
    return null;
  }
  return game.items.find((i) => i.flags?.[MODULE_ID]?.materialId === matId) ?? null;
}

/**
 * Создаёт или обновляет реальный Item материала в целевой библиотеке (Homebrew 2024 / Items мира).
 * Возвращает { uuid, action: "created"|"updated"|"linked", doc }.
 */
export async function syncMaterialToLibrary(mat, targetOverride = null) {
  const target = targetOverride || resolveMaterialLibraryTarget();
  const itemData = buildMaterialLootItemData(mat, 1);

  // 1. Пробуем обновить по явно привязанному itemUuid
  if (mat.itemUuid) {
    try {
      const linked = await fromUuid(mat.itemUuid);
      if (linked && linked.documentName === "Item" && !linked.parent) {
        const linkedPack = linked.pack ? game.packs.get(linked.pack) : null;
        // Обновляем только если это предмет мира или World Compendium (системные/модульные паки не ломаем)
        if (!linkedPack || linkedPack.metadata?.packageType === "world") {
          await withUnlockedPack(linkedPack, async () => {
            await linked.update({
              name: itemData.name,
              img: itemData.img,
              "system.type.value": itemData.system.type.value,
              "system.price": itemData.system.price,
              "system.weight": itemData.system.weight,
              "system.description.value": itemData.system.description.value,
              [`flags.${MODULE_ID}.materialId`]: mat.id
            });
          });
          return { uuid: linked.uuid, action: "updated", doc: linked };
        }
        return { uuid: linked.uuid, action: "linked", doc: linked };
      }
    } catch (err) {
      console.warn(`${MODULE_ID}: не удалось обновить предмет по UUID ${mat.itemUuid}`, err);
    }
  }

  // 2. Ищем в целевой библиотеке по флагу materialId или создаём в папке «Материалы для крафта»
  return await withUnlockedPack(target.pack, async () => {
    const folder = await ensureMaterialLibraryFolder(target.pack);
    const existing = await findLibraryItemByMaterialId(mat.id, target);

    if (existing) {
      await existing.update({
        name: itemData.name,
        img: itemData.img,
        folder: (existing.folder?.id && existing.folder.name !== "Крафтовые материалы") ? existing.folder.id : folder.id,
        "system.type.value": itemData.system.type.value,
        "system.price": itemData.system.price,
        "system.weight": itemData.system.weight,
        "system.description.value": itemData.system.description.value,
        [`flags.${MODULE_ID}.materialId`]: mat.id
      });
      return { uuid: existing.uuid, action: "updated", doc: existing };
    }

    const createPayload = { ...itemData, folder: folder.id };
    const created = target.pack
      ? await Item.create(createPayload, { pack: target.pack.collection })
      : await Item.create(createPayload);
    return { uuid: created.uuid, action: "created", doc: created };
  });
}

/**
 * Готовит объект предмета для выдачи игроку/в мир, используя привязанный Item из библиотеки.
 */
async function buildMaterialSpawnItemData(mat, qty = 1) {
  const safeQty = Math.max(1, Math.round(Number(qty) || 1));
  let sourceDoc = null;

  if (mat.itemUuid) {
    try {
      const doc = await fromUuid(mat.itemUuid);
      if (doc && doc.documentName === "Item") sourceDoc = doc;
    } catch {}
  }

  if (!sourceDoc) {
    const target = resolveMaterialLibraryTarget();
    sourceDoc = await findLibraryItemByMaterialId(mat.id, target);
  }

  if (sourceDoc) {
    const obj = sourceDoc.toObject();
    delete obj._id;
    delete obj.folder;
    delete obj.sort;
    obj.system = obj.system || {};
    obj.system.quantity = safeQty;
    obj.flags = foundry.utils.mergeObject(obj.flags || {}, {
      [MODULE_ID]: {
        materialId: mat.id,
        sourceUuid: sourceDoc.uuid
      }
    });
    return { itemObj: obj, fromLibrary: true, sourceUuid: sourceDoc.uuid };
  }

  return {
    itemObj: buildMaterialLootItemData(mat, safeQty),
    fromLibrary: false,
    sourceUuid: ""
  };
}

/**
 * Очищает объект предмета перед добавлением в инвентарь персонажа (dnd5e 6.x / Foundry v14):
 * сбрасывает чужой system.container, ownership и внутренние ID, гарантируя видимость в инвентаре.
 */
export function sanitizeItemForActor(itemObj, qty = 1) {
  const clean = foundry.utils.deepClone(itemObj || {});
  delete clean._id;
  delete clean.folder;
  delete clean.sort;
  delete clean.ownership;

  if (!clean.system || typeof clean.system !== "object") clean.system = {};
  clean.system.quantity = toPosInt(qty, 1);
  clean.system.container = null;
  if (clean.system.identified === undefined) clean.system.identified = true;

  return clean;
}

export async function buildCraftedItemData(recipe) {
  const qty = toPosInt(recipe.qtyProduced, 1);
  const resolvedUuid = resolveRecipeItemUuid(recipe);

  if (resolvedUuid) {
    try {
      const doc = await fromUuid(resolvedUuid);
      if (doc && doc.documentName === "Item") {
        const obj = sanitizeItemForActor(doc.toObject(), qty);
        obj.flags = foundry.utils.mergeObject(obj.flags || {}, {
          [MODULE_ID]: { craftedRecipeId: recipe.id }
        });
        return { itemObj: obj, fromLinked: true };
      }
    } catch (err) {
      console.warn(`${MODULE_ID}: не удалось загрузить привязанный UUID ${resolvedUuid}`, err);
    }
  }

  const validTypes = new Set(["consumable", "equipment", "weapon", "loot", "tool", "container"]);
  const itemType = validTypes.has(recipe.itemType) ? recipe.itemType : "consumable";
  const station = DEFAULT_STATIONS[recipe.stationId];

  const sys = {
    quantity: qty,
    container: null,
    identified: true,
    price: { value: toNonNegInt(recipe.gold, 0), denomination: "gp" },
    weight: { value: 1, units: "lb" },
    description: {
      value: `
        <p><strong>Создано на станции:</strong> ${escapeHtml(station?.name ?? recipe.stationId)} (Тир ${recipe.tier})</p>
        <p>${escapeHtml(recipe.effect || "")}</p>
        ${recipe.craftMeta ? `<p><em>${escapeHtml(recipe.craftMeta)}</em></p>` : ""}`
    },
    source: { book: "Drakkenheim Hideout" }
  };

  if (itemType === "consumable") {
    sys.type = { value: "potion", subtype: "" };
  } else if (itemType === "equipment") {
    sys.type = { value: "trinket", baseItem: "" };
  } else if (itemType === "loot") {
    sys.type = { value: resolveMaterialLootSubtype(), subtype: "" };
  }

  return {
    itemObj: {
      name: recipe.name,
      type: itemType,
      img: recipe.icon || "icons/svg/item-bag.svg",
      system: sys,
      flags: {
        [MODULE_ID]: { craftedRecipeId: recipe.id }
      }
    },
    fromLinked: false
  };
}

export async function giveItemObjectToActor(actor, itemObj) {
  if (!actor) throw new Error("Персонаж не найден.");
  const stackable = ["consumable", "loot"].includes(itemObj.type);
  const addQty = toPosInt(itemObj.system?.quantity, 1);
  const matId = itemObj.flags?.[MODULE_ID]?.materialId;
  const craftedRecipeId = itemObj.flags?.[MODULE_ID]?.craftedRecipeId;

  if (stackable && actor.items) {
    // Приоритетно стакаем в верхнеуровневый инвентарь (не внутри закрытого рюкзака/контейнера)
    const topLevelItems = Array.from(actor.items).filter((i) => !i.system?.container);
    let existing = null;
    if (matId) {
      existing = topLevelItems.find((i) => i.flags?.[MODULE_ID]?.materialId === matId) ?? null;
    }
    if (!existing && craftedRecipeId) {
      existing = topLevelItems.find(
        (i) => i.flags?.[MODULE_ID]?.craftedRecipeId === craftedRecipeId
          && i.type === itemObj.type
          && normStr(i.name) === normStr(itemObj.name)
      ) ?? null;
    }
    if (!existing) {
      existing = topLevelItems.find(
        (i) => i.type === itemObj.type && normStr(i.name) === normStr(itemObj.name)
      ) ?? null;
    }

    if (existing) {
      const cur = toNonNegInt(existing.system?.quantity, 0);
      const nextQty = cur + addQty;
      await existing.update({ "system.quantity": nextQty });
      return { item: existing, stacked: true, quantityAdded: addQty, newQuantity: nextQty };
    }
  }

  const cleanObj = sanitizeItemForActor(itemObj, addQty);
  const created = await actor.createEmbeddedDocuments("Item", [cleanObj]);
  const doc = Array.isArray(created) ? created[0] : created;
  if (!doc) {
    throw new Error(`Не удалось создать предмет «${cleanObj.name || "Предмет"}» в инвентаре ${actor.name}.`);
  }
  return {
    item: doc,
    stacked: false,
    quantityAdded: addQty,
    newQuantity: toPosInt(doc.system?.quantity, addQty)
  };
}

export function addItemObjectToStashArray(stashItems, itemObj) {
  const qty = toPosInt(itemObj.system?.quantity, 1);
  const stackable = ["consumable", "loot"].includes(itemObj.type);
  const priceObj = itemObj.system?.price;
  const priceVal = Number(priceObj?.value ?? priceObj ?? 0) || 0;

  if (stackable) {
    const existing = stashItems.find(
      (s) => s.type === itemObj.type && normStr(s.name) === normStr(itemObj.name)
    );
    if (existing) {
      existing.qty = toNonNegInt(existing.qty, 0) + qty;
      if (existing.itemData?.system) existing.itemData.system.quantity = existing.qty;
      return existing;
    }
  }

  const cleanSnapshot = sanitizeItemForActor(itemObj, qty);

  const entry = {
    id: foundry.utils.randomID(),
    name: itemObj.name || "Предмет",
    img: itemObj.img || "icons/svg/item-bag.svg",
    type: itemObj.type || "loot",
    qty,
    priceGp: priceVal,
    uuid: itemObj._stats?.compendiumSource || "",
    description: itemObj.system?.description?.value || "",
    itemData: cleanSnapshot
  };
  stashItems.push(entry);
  return entry;
}

// =============================================================================
// ИСПОЛНЕНИЕ ВСЕХ ДЕЙСТВИЙ НА СТОРОНЕ ГМ (АТОМАРНО И БЕЗ ОШИБОК ПРАВ)
// =============================================================================

async function executeActionAsGM(type, payload, senderUser) {
  const state = getHideoutState();
  const isSenderGM = Boolean(senderUser?.isGM);
  const senderName = senderUser?.name || "Игрок";
  const actor = payload?.actorId ? game.actors.get(payload.actorId) : null;
  const matMap = getMaterialMap(state);

  const checkStashPermission = () => {
    if (isSenderGM) return true;
    const mode = game.settings.get(MODULE_ID, "stashAccessMode");
    if (mode === "always") return true;
    return isBaseModeEnabled();
  };

  switch (type) {
    case "setBaseName": {
      if (!isSenderGM) return { ok: false, reason: "Только ГМ может переименовать базу." };
      const name = String(payload.name || "").trim();
      if (!name) return { ok: false, reason: "Название не может быть пустым." };
      state.baseName = name;
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `База переименована: ${name}` };
    }

    case "saveAppearance": {
      if (!isSenderGM) return { ok: false, reason: "Менять оформление базы может только ГМ." };
      const next = payload.appearance || {};
      const dim = Number(next.backdropDim);
      state.appearance = {
        baseBackdrop: typeof next.baseBackdrop === "string" ? next.baseBackdrop.trim() : (state.appearance?.baseBackdrop || ""),
        stashBackdrop: typeof next.stashBackdrop === "string" ? next.stashBackdrop.trim() : (state.appearance?.stashBackdrop || ""),
        backdropDim: Number.isFinite(dim) ? Math.max(0.25, Math.min(0.88, dim)) : (state.appearance?.backdropDim ?? DEFAULT_APPEARANCE.backdropDim)
      };
      await saveHideoutStateAsGM(state);
      return { ok: true, message: "Оформление базы сохранено." };
    }

    case "saveStationVisuals": {
      if (!isSenderGM) return { ok: false, reason: "Менять визуал станций может только ГМ." };
      const sid = payload.stationId;
      if (!DEFAULT_STATIONS[sid]) return { ok: false, reason: "Станция не найдена." };
      const icon = typeof payload.icon === "string" ? payload.icon.trim() : "";
      const backdrop = typeof payload.backdrop === "string" ? payload.backdrop.trim() : "";
      if (!state.stationOverrides || typeof state.stationOverrides !== "object") state.stationOverrides = {};
      if (icon || backdrop) {
        state.stationOverrides[sid] = { icon, backdrop };
      } else {
        delete state.stationOverrides[sid];
      }
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `Оформление станции «${DEFAULT_STATIONS[sid].name}» обновлено.` };
    }

    case "resetAppearance": {
      if (!isSenderGM) return { ok: false, reason: "Сбрасывать оформление может только ГМ." };
      if (payload.stationId && DEFAULT_STATIONS[payload.stationId]) {
        if (state.stationOverrides) delete state.stationOverrides[payload.stationId];
        await saveHideoutStateAsGM(state);
        return { ok: true, message: `Оформление станции «${DEFAULT_STATIONS[payload.stationId].name}» сброшено на дефолт.` };
      }
      state.appearance = {
        baseBackdrop: "",
        stashBackdrop: "",
        backdropDim: DEFAULT_APPEARANCE.backdropDim
      };
      state.stationOverrides = {};
      await saveHideoutStateAsGM(state);
      return { ok: true, message: "Оформление базы и всех станций сброшено на дефолт." };
    }

    case "treasuryAdjust": {
      const delta = Math.round(Number(payload.delta) || 0);
      if (delta === 0) return { ok: false, reason: "Укажите сумму больше 0." };
      const syncActorGold = Boolean(payload.syncActorGold && actor);

      if (delta < 0 && state.treasuryGp + delta < 0) {
        return { ok: false, reason: `В Казне недостаточно золота (доступно ${state.treasuryGp} зм).` };
      }

      if (syncActorGold) {
        if (!isSenderGM && !actor.testUserPermission(senderUser, "OWNER")) {
          return { ok: false, reason: "Нет прав на кошелёк этого персонажа." };
        }
        const actorGp = Math.max(0, Number(actor.system?.currency?.gp ?? 0));
        if (delta > 0) {
          if (actorGp < delta) {
            return { ok: false, reason: `У ${actor.name} недостаточно золота (${actorGp} зм).` };
          }
          await actor.update({ "system.currency.gp": actorGp - delta });
        } else {
          await actor.update({ "system.currency.gp": actorGp + Math.abs(delta) });
        }
      }

      state.treasuryGp = Math.max(0, state.treasuryGp + delta);
      const who = actor?.name || senderName;
      const actionWord = delta > 0 ? `внёс +${delta} зм в Казну` : `забрал ${Math.abs(delta)} зм из Казны`;
      pushLog(state, `${who} ${actionWord} (итого ${state.treasuryGp} зм)`);
      await saveHideoutStateAsGM(state);

      await postHideoutChat({
        title: "Казна убежища",
        subtitle: state.baseName,
        accent: "#d4a24c",
        speakerActor: actor,
        bodyHtml: `<strong>${escapeHtml(who)}</strong> ${actionWord}${syncActorGold ? " (синхронизировано с листом персонажа)" : ""}.<br>Текущий баланс Казны: <strong>${state.treasuryGp} зм</strong>.`
      });

      return { ok: true, message: `Казна обновлена: ${state.treasuryGp} зм.` };
    }

    case "materialAdjust": {
      if (!checkStashPermission()) {
        return { ok: false, reason: "Схрон закрыт: отряд находится в руинах (переключите «Режим Базы»)." };
      }
      const { matId } = payload;
      const delta = Math.round(Number(payload.delta) || 0);
      const mat = matMap.get(matId);
      if (!mat) return { ok: false, reason: "Материал не найден." };
      if (!isSenderGM && delta < 0 && !checkStashPermission()) {
        return { ok: false, reason: "Нет доступа к изменению Схрона." };
      }
      const cur = state.materials[matId] ?? 0;
      const nextVal = Math.max(0, cur + delta);
      if (nextVal === cur) return { ok: false, reason: "Количество уже равно 0." };

      state.materials[matId] = nextVal;
      pushLog(state, `${actor?.name || senderName}: ${mat.name} ${delta > 0 ? `+${delta}` : delta} (стало ${nextVal})`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `${mat.name}: ${nextVal}` };
    }

    case "saveMaterial": {
      if (!isSenderGM) return { ok: false, reason: "Только ГМ может создавать и редактировать материалы." };
      const draft = payload.material || {};
      const name = String(draft.name || "").trim();
      if (!name) return { ok: false, reason: "Укажите название материала." };

      const baseDef = draft.id ? DEFAULT_MATERIALS.find((m) => m.id === draft.id) : null;
      const isBase = Boolean(baseDef);
      const id = isBase
        ? baseDef.id
        : (draft.id && state.customMaterials.some((m) => m.id === draft.id)
          ? draft.id
          : `custom_${foundry.utils.randomID(6).toLowerCase()}`);

      const iconVal = String(draft.icon || "").trim() || (baseDef?.icon || "fa-solid fa-cube");
      const imgVal = isImageIconPath(iconVal)
        ? iconVal
        : (isImageIconPath(draft.img) ? draft.img.trim() : (baseDef?.img || DEFAULT_MAT_IMG));
      const priceGp = Number.isFinite(Number(draft.priceGp)) ? Math.max(0, Number(draft.priceGp)) : 0;
      const weight = Number.isFinite(Number(draft.weight)) ? Math.max(0, Number(draft.weight)) : 0.5;

      const record = {
        id,
        group: ["craft", "organic", "trophy", "drakkenheim"].includes(draft.group) ? draft.group : "craft",
        name,
        short: String(draft.short || "").trim(),
        icon: iconVal,
        img: imgVal,
        priceGp,
        weight,
        itemUuid: String(draft.itemUuid || "").trim(),
        isCustom: !isBase
      };

      let syncMsg = "";
      if (payload.syncLibrary !== false) {
        try {
          const syncRes = await syncMaterialToLibrary(record);
          record.itemUuid = syncRes.uuid;
          syncMsg = syncRes.action === "created"
            ? " (Item создан в библиотеке)"
            : (syncRes.action === "updated" ? " (Item обновлён в библиотеке)" : " (привязан Item)");
        } catch (err) {
          console.error(`${MODULE_ID}: ошибка синхронизации материала с библиотекой`, err);
          syncMsg = " (не удалось синхронизировать Item — см. консоль)";
        }
      }

      if (isBase) {
        state.materialOverrides[id] = {
          group: record.group,
          name: record.name,
          short: record.short,
          icon: record.icon,
          img: record.img,
          priceGp: record.priceGp,
          weight: record.weight,
          itemUuid: record.itemUuid
        };
        pushLog(state, `ГМ обновил базовый материал: ${record.name}`);
      } else {
        const idx = state.customMaterials.findIndex((m) => m.id === id);
        if (idx >= 0) {
          state.customMaterials[idx] = record;
          pushLog(state, `ГМ обновил материал: ${record.name}`);
        } else {
          state.customMaterials.push(record);
          state.materials[id] = Math.max(0, Math.round(Number(payload.initialQty) || 0));
          pushLog(state, `ГМ добавил новый материал: ${record.name}`);
        }
      }

      await saveHideoutStateAsGM(state);
      return { ok: true, message: `Материал «${record.name}» сохранён${syncMsg}.` };
    }

    case "addCustomMaterial": {
      // Обратная совместимость с внешними вызовами
      return await executeActionAsGM("saveMaterial", {
        material: {
          name: payload.name,
          group: payload.group || "craft",
          short: payload.short || "",
          icon: payload.icon || DEFAULT_MAT_IMG,
          priceGp: Number(payload.priceGp) || 0,
          weight: Number.isFinite(Number(payload.weight)) ? Number(payload.weight) : 0.5,
          itemUuid: payload.itemUuid || ""
        },
        initialQty: payload.initialQty || 0,
        syncLibrary: payload.syncLibrary !== false
      }, senderUser);
    }

    case "resetBaseMaterial": {
      if (!isSenderGM) return { ok: false, reason: "Только ГМ может сбрасывать материалы." };
      const baseDef = DEFAULT_MATERIALS.find((m) => m.id === payload.matId);
      if (!baseDef) return { ok: false, reason: "Базовый материал не найден." };

      const prevUuid = state.materialOverrides?.[baseDef.id]?.itemUuid || "";
      delete state.materialOverrides[baseDef.id];

      if (payload.syncLibrary && prevUuid) {
        try {
          const resetMat = normalizeMaterialRecord({ itemUuid: prevUuid }, baseDef);
          const syncRes = await syncMaterialToLibrary(resetMat);
          state.materialOverrides[baseDef.id] = { itemUuid: syncRes.uuid };
        } catch (err) {
          console.warn(`${MODULE_ID}: не удалось обновить Item при сбросе ${baseDef.id}`, err);
        }
      }

      pushLog(state, `ГМ сбросил материал «${baseDef.name}» к стандарту`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `Материал «${baseDef.name}» сброшен к стандарту.` };
    }

    case "deleteCustomMaterial": {
      if (!isSenderGM) return { ok: false, reason: "Только ГМ может удалять материалы." };
      const target = state.customMaterials.find((m) => m.id === payload.matId);
      state.customMaterials = state.customMaterials.filter((m) => m.id !== payload.matId);
      delete state.materials[payload.matId];
      if (target) pushLog(state, `ГМ удалил кастомный материал: ${target.name}`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: "Кастомный материал удалён." };
    }

    case "syncMaterialsLibrary": {
      if (!isSenderGM) return { ok: false, reason: "Синхронизация библиотеки доступна только ГМу." };
      const target = resolveMaterialLibraryTarget();
      const allMats = getAllMaterials(state);
      let createdCount = 0;
      let updatedCount = 0;
      let failedCount = 0;

      await withUnlockedPack(target.pack, async () => {
        for (const mat of allMats) {
          try {
            const res = await syncMaterialToLibrary(mat, target);
            if (res.action === "created") createdCount++;
            else updatedCount++;

            if (mat.isCustom) {
              const c = state.customMaterials.find((x) => x.id === mat.id);
              if (c) c.itemUuid = res.uuid;
            } else {
              state.materialOverrides[mat.id] = {
                ...(state.materialOverrides[mat.id] || {}),
                itemUuid: res.uuid
              };
            }
          } catch (err) {
            failedCount++;
            console.error(`${MODULE_ID}: ошибка синхронизации ${mat.id}`, err);
          }
        }
      });

      pushLog(state, `Синхронизация материалов с «${target.label}»: создано ${createdCount}, обновлено ${updatedCount}`);
      await saveHideoutStateAsGM(state);
      return {
        ok: true,
        message: `Синхронизация завершена (${target.label}): создано ${createdCount}, обновлено ${updatedCount}${failedCount ? `, ошибок: ${failedCount}` : ""}.`
      };
    }

    case "spawnMaterialItem": {
      const mat = matMap.get(payload.matId);
      if (!mat) return { ok: false, reason: "Материал не найден." };
      const qty = toPosInt(payload.qty, 1);
      const deductFromStash = Boolean(payload.deductFromStash);

      if (deductFromStash) {
        if (!checkStashPermission()) return { ok: false, reason: "Схрон закрыт в режиме вылазки." };
        const have = toNonNegInt(state.materials[mat.id], 0);
        if (have < qty) return { ok: false, reason: `В Схроне недостаточно «${mat.name}» (${have}/${qty}).` };
      } else if (!isSenderGM) {
        return { ok: false, reason: "Выдавать материалы без списания со Схрона может только ГМ." };
      }

      if (actor && !isSenderGM && !actor.testUserPermission(senderUser, "OWNER")) {
        return { ok: false, reason: "Вы можете забирать материалы только своему персонажу." };
      }
      if (!actor && !isSenderGM) {
        return { ok: false, reason: "Выберите персонажа, которому выдать предмет." };
      }

      const { itemObj, fromLibrary } = await buildMaterialSpawnItemData(mat, qty);
      if (actor) {
        await giveItemObjectToActor(actor, itemObj);
      } else {
        const folder = await ensureMaterialLibraryFolder(null);
        await Item.create({ ...itemObj, folder: folder.id });
      }

      if (deductFromStash) {
        state.materials[mat.id] = Math.max(0, toNonNegInt(state.materials[mat.id], 0) - qty);
        pushLog(state, `${actor?.name || senderName} забрал со Схрона материал: ${mat.name} ×${qty}`);
        await saveHideoutStateAsGM(state);
      }
      return {
        ok: true,
        message: actor
          ? `Выдан предмет «${mat.name}» ×${qty} персонажу ${actor.name}${fromLibrary ? " (из библиотеки)" : ""}.`
          : `Создан лут-предмет «${mat.name}» ×${qty} в папке «${MATERIAL_FOLDER_NAME}».`
      };
    }

    case "stashAddItem": {
      if (!checkStashPermission()) {
        return { ok: false, reason: "Схрон закрыт: отряд в руинах (переключите «Режим Базы»)." };
      }
      const itemObj = payload.itemObj;
      if (!itemObj?.name) return { ok: false, reason: "Некорректный предмет." };
      const rawQty = toNonNegInt(itemObj.system?.quantity ?? 1, 1);
      if (rawQty <= 0) return { ok: false, reason: "У предмета нулевое количество — нечего переносить в Схрон." };
      const qty = rawQty;
      const allMats = getAllMaterials(state);

      // 1. Сопоставление по флагу materialId
      const flagMatId = itemObj.flags?.[MODULE_ID]?.materialId;
      let matchedMat = flagMatId ? matMap.get(flagMatId) : null;

      // 2. Сопоставление по привязанному itemUuid (из библиотеки или инвентаря)
      if (!matchedMat) {
        const candidateUuids = [
          payload.droppedUuid,
          itemObj.flags?.[MODULE_ID]?.sourceUuid,
          itemObj._stats?.compendiumSource,
          itemObj.flags?.core?.sourceId
        ].filter(Boolean);
        if (candidateUuids.length) {
          matchedMat = allMats.find((m) => m.itemUuid && candidateUuids.includes(m.itemUuid)) ?? null;
        }
      }

      // 3. Фоллбэк: сопоставление по названию
      if (!matchedMat) {
        const nName = normStr(itemObj.name);
        matchedMat = allMats.find((m) => normStr(m.name) === nName) ?? null;
      }

      // Если перетаскивали с листа персонажа и нужно убрать оригинал
      if (payload.removeFromSource && payload.sourceActorId && payload.sourceItemId) {
        const srcActor = game.actors.get(payload.sourceActorId);
        if (srcActor && (isSenderGM || srcActor.testUserPermission(senderUser, "OWNER"))) {
          const srcDoc = srcActor.items.get(payload.sourceItemId);
          if (srcDoc) await srcDoc.delete();
        }
      }

      if (matchedMat) {
        state.materials[matchedMat.id] = (state.materials[matchedMat.id] ?? 0) + qty;
        pushLog(state, `${senderName} сдал материал в Схрон: ${matchedMat.name} ×${qty}`);
        await saveHideoutStateAsGM(state);
        return {
          ok: true,
          message: `Распознан материал! Зачислено в Схрон: ${matchedMat.name} +${qty} (итого ${state.materials[matchedMat.id]}).`
        };
      }

      addItemObjectToStashArray(state.stashItems, itemObj);
      pushLog(state, `${senderName} положил в Схрон: ${itemObj.name} ×${qty}`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `В Общий Схрон добавлено: ${itemObj.name} ×${qty}` };
    }

    case "stashWithdrawItem": {
      if (!checkStashPermission()) {
        return { ok: false, reason: "Схрон закрыт: отряд находится в руинах." };
      }
      if (!actor) return { ok: false, reason: "Выберите персонажа в шапке окна." };
      if (!isSenderGM && !actor.testUserPermission(senderUser, "OWNER")) {
        return { ok: false, reason: "Вы можете забирать предметы только своему персонажу." };
      }

      const idx = state.stashItems.findIndex((i) => i.id === payload.stashItemId);
      if (idx === -1) return { ok: false, reason: "Предмет уже забрали из Схрона." };
      const entry = state.stashItems[idx];
      const availQty = toNonNegInt(entry.qty, 0);
      if (availQty <= 0) {
        state.stashItems.splice(idx, 1);
        await saveHideoutStateAsGM(state);
        return { ok: false, reason: "Предмет уже закончился в Схроне." };
      }
      const takeQty = Math.max(1, Math.min(availQty, toPosInt(payload.qty, 1)));

      const snapshot = sanitizeItemForActor(entry.itemData || {
        name: entry.name,
        type: entry.type || "loot",
        img: entry.img || "icons/svg/item-bag.svg",
        system: {
          quantity: takeQty,
          price: { value: entry.priceGp || 0, denomination: "gp" },
          description: { value: entry.description || "" }
        }
      }, takeQty);

      // Сначала выдаём предмет персонажу; если создание упадёт — Схрон не трогаем
      await giveItemObjectToActor(actor, snapshot);

      entry.qty = availQty - takeQty;
      if (entry.qty <= 0) {
        state.stashItems.splice(idx, 1);
      } else if (entry.itemData?.system) {
        entry.itemData.system.quantity = entry.qty;
      }

      pushLog(state, `${actor.name} забрал из Схрона: ${entry.name} ×${takeQty}`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `${actor.name} получил: ${entry.name} ×${takeQty}` };
    }

    case "stashDeleteItem": {
      if (!checkStashPermission()) return { ok: false, reason: "Схрон закрыт." };
      const item = state.stashItems.find((i) => i.id === payload.stashItemId);
      if (!item) return { ok: false, reason: "Предмет не найден." };
      state.stashItems = state.stashItems.filter((i) => i.id !== payload.stashItemId);
      pushLog(state, `${senderName} удалил из Схрона: ${item.name}`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `Удалено из Схрона: ${item.name}` };
    }

    case "toggleSpecialCondition": {
      if (!isSenderGM) return { ok: false, reason: "Отмечать особые условия/чертежи может только ГМ." };
      const { stationId, tier } = payload;
      const st = state.stations[stationId];
      if (!st) return { ok: false, reason: "Станция не найдена." };
      st.specialUnlocked[tier] = !st.specialUnlocked[tier];
      await saveHideoutStateAsGM(state);
      return { ok: true, message: st.specialUnlocked[tier] ? "Особое условие отмечено выполненным." : "Отметка особого условия снята." };
    }

    case "setStationTier": {
      if (!isSenderGM) return { ok: false, reason: "Менять тир напрямую может только ГМ." };
      const { stationId, tier } = payload;
      const st = state.stations[stationId];
      const meta = DEFAULT_STATIONS[stationId];
      if (!st || !meta) return { ok: false, reason: "Станция не найдена." };
      st.tier = Math.max(0, Math.min(3, Math.round(Number(tier) || 0)));
      pushLog(state, `ГМ установил тир «${meta.name}»: Т${st.tier}`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `${meta.name}: установлен Тир ${st.tier}` };
    }

    case "upgradeStation": {
      if (!isSenderGM && game.settings.get(MODULE_ID, "upgradePermission") !== "all") {
        return { ok: false, reason: "Улучшать станции может только ГМ (см. Настройки модуля)." };
      }
      if (!checkStashPermission()) {
        return { ok: false, reason: "Улучшать станции можно только в «Режиме Базы»." };
      }
      const { stationId } = payload;
      const st = state.stations[stationId];
      const meta = DEFAULT_STATIONS[stationId];
      if (!st || !meta) return { ok: false, reason: "Станция не найдена." };
      if (st.tier >= 3) return { ok: false, reason: "Станция уже максимального 3-го тира." };

      const nextTier = st.tier + 1;
      const tierCfg = meta.tiers[nextTier];
      if (tierCfg.specialCondition && !st.specialUnlocked[nextTier]) {
        return { ok: false, reason: `Требуется особое условие: ${tierCfg.specialCondition} (ГМ должен отметить его выполненным).` };
      }

      const check = checkResourceAvailability(state, tierCfg.materials, tierCfg.gold);
      if (!check.ok) {
        return { ok: false, reason: `Не хватает ресурсов: ${check.missing.join(", ")}` };
      }

      for (const [mId, qty] of Object.entries(tierCfg.materials || {})) {
        state.materials[mId] = Math.max(0, (state.materials[mId] ?? 0) - qty);
      }
      state.treasuryGp = Math.max(0, state.treasuryGp - (tierCfg.gold || 0));
      st.tier = nextTier;

      pushLog(state, `Станция «${meta.name}» улучшена до Тира ${nextTier} (${tierCfg.name})`);
      await saveHideoutStateAsGM(state);

      await postHideoutChat({
        title: `УЛУЧШЕНИЕ СТАНЦИИ: ${meta.name} → Тир ${nextTier}`,
        subtitle: `${state.baseName} • ${tierCfg.name}`,
        accent: meta.accent || "#d4a24c",
        speakerActor: actor,
        bodyHtml: `
          <p style="margin:0 0 6px;">Станция перешла на <strong>Тир ${nextTier} — ${escapeHtml(tierCfg.name)}</strong>!</p>
          <p style="margin:0; color:#c8f0d4;"><strong>Новый пассивный эффект:</strong> ${escapeHtml(tierCfg.passive)}</p>`
      });

      return { ok: true, message: `${meta.name} улучшена до Тира ${nextTier}!` };
    }

    case "runStationAction": {
      const { stationId, actionId, extra = {} } = payload;
      const meta = DEFAULT_STATIONS[stationId];
      const st = state.stations[stationId];
      const action = meta?.actions?.find((a) => a.id === actionId);
      if (!meta || !st || !action) return { ok: false, reason: "Действие станции не найдено." };
      if (st.tier < action.minTier) {
        return { ok: false, reason: `Для этого действия требуется Тир ${action.minTier} станции «${meta.name}».` };
      }

      let goldCost = action.costGold || 0;
      let matCost = { ...(action.costMaterials || {}) };
      let chatBody = action.chatResult || "";

      // Специальные механики станций
      if (action.special === "medbay_detox") {
        if (st.tier >= 3) {
          goldCost = 0;
          matCost = { herbs: 1 };
          chatBody = "<strong>Очистительная камера (Т3):</strong> пациент прошёл глубокий детокс всего за 1 ед. Целебных трав — снято до <strong>2 уровней Контаминации</strong> за Длинный отдых!";
        } else {
          goldCost = 50;
          matCost = { herbs: 1, spirits_oil: 1 };
          chatBody = "<strong>Детокс-ванна (Т2):</strong> проведена процедура выведения делериума (50 зм + травы и спирт вместо 150+ зм у жрецов) — снят <strong>1 уровень Контаминации</strong> за Длинный отдых.";
        }
      } else if (action.special === "vault_radiation") {
        const rad = computeDeleriumStatus(state);
        await postHideoutChat({
          title: "Замер фона делериума в Схроне",
          subtitle: `${state.baseName} • Свинцовый схрон Т${rad.vaultTier}`,
          accent: rad.level === "danger" ? "#e74c3c" : (rad.level === "warn" ? "#f39c12" : "#9b59ff"),
          speakerActor: actor,
          bodyHtml: `
            <div>• Пыль делериума: <strong>${rad.dust}</strong></div>
            <div>• Осколки делериума: <strong>${rad.shards}</strong> / ${Number.isFinite(rad.maxShards) ? rad.maxShards : "∞"}</div>
            <div>• Кристаллы делериума: <strong>${rad.crystals}</strong> / ${Number.isFinite(rad.maxCrystals) ? rad.maxCrystals : "∞"}</div>
            <p style="margin:6px 0 0;"><strong>Статус:</strong> ${escapeHtml(rad.message)}</p>`
        });
        return { ok: true, message: "Отчёт по фону делериума отправлен в чат." };
      } else if (action.special === "vault_flashback") {
        const baseGold = Math.max(1, Math.round(Number(extra.goldAmount) || 0));
        const finalGold = st.tier >= 3 ? Math.ceil(baseGold * 0.5) : baseGold;
        const note = String(extra.note || "").trim() || "Снаряжение, припасённое заранее";
        goldCost = finalGold;
        chatBody = `<strong>Ретроспектива подготовки (флэшбек):</strong> списано <strong>${finalGold} зм</strong> из Казны базы${st.tier >= 3 ? ` (скидка 50% от ${baseGold} зм благодаря Руническому хранилищу Т3!)` : ""}.<br><em>Детали:</em> ${escapeHtml(note)}`;
      } else if (action.special === "cartography_briefing") {
        const navBonus = st.tier === 1
          ? "+2 к проверкам навигации (Выживания) во Внешнем городе"
          : (st.tier === 2
            ? "+2 к навигации по всему городу (включая Внутренний), снижено искажение Дымки, открыты маршруты канализации"
            : "Преимущество на навигацию во Внешнем городе, сильное снижение искажения Дымки, доступен Передовой схрон (FOB)");
        const routeNames = state.routes.slice(0, 5).map((r) => `<li>${escapeHtml(r.name)} — <em>${escapeHtml(r.patrols || r.status)}</em></li>`).join("");
        await postHideoutChat({
          title: "Брифинг перед вылазкой",
          subtitle: `${meta.name} (Тир ${st.tier})`,
          accent: meta.accent,
          speakerActor: actor,
          bodyHtml: `
            <div><strong>Пассивный бонус навигации:</strong> ${navBonus}.</div>
            <div style="margin-top:6px;"><strong>Изучено видов монстров:</strong> ${state.bestiary.length}</div>
            ${routeNames ? `<div style="margin-top:6px;"><strong>Актуальные маршруты:</strong><ul style="margin:4px 0 0 16px; padding:0;">${routeNames}</ul></div>` : ""}`
        });
        return { ok: true, message: "Брифинг отправлен в чат." };
      } else if (action.special === "perimeter_check") {
        const sec = SECURITY_RATINGS[st.tier] ?? SECURITY_RATINGS[0];
        await postHideoutChat({
          title: `Рейтинг безопасности дома: ${sec.label}`,
          subtitle: state.baseName,
          accent: meta.accent,
          speakerActor: actor,
          bodyHtml: `<p style="margin:0;">${escapeHtml(sec.desc)}</p>`
        });
        return { ok: true, message: `Рейтинг безопасности: ${sec.label}` };
      }

      const needsResources = goldCost > 0 || Object.keys(matCost).length > 0;
      if (needsResources && !checkStashPermission() && action.special !== "vault_flashback") {
        return { ok: false, reason: "Схрон закрыт в режиме вылазки — списание материалов недоступно." };
      }

      const check = checkResourceAvailability(state, matCost, goldCost);
      if (!check.ok) {
        return { ok: false, reason: `Не хватает ресурсов: ${check.missing.join(", ")}` };
      }

      for (const [mId, qty] of Object.entries(matCost)) {
        state.materials[mId] = Math.max(0, (state.materials[mId] ?? 0) - qty);
      }
      state.treasuryGp = Math.max(0, state.treasuryGp - goldCost);

      for (const [mId, qty] of Object.entries(action.gainMaterials || {})) {
        state.materials[mId] = (state.materials[mId] ?? 0) + qty;
      }

      pushLog(state, `${actor?.name || senderName} → ${meta.shortName}: ${action.name}`);
      await saveHideoutStateAsGM(state);

      await postHideoutChat({
        title: `${meta.name}: ${action.name}`,
        subtitle: `${actor?.name || senderName} • Тир ${st.tier}`,
        accent: meta.accent || "#d4a24c",
        speakerActor: actor,
        bodyHtml: chatBody
      });

      return { ok: true, message: `Выполнено: ${action.name}` };
    }

    case "craftRecipe": {
      if (!checkStashPermission()) {
        return { ok: false, reason: "Крафт на базе недоступен во время вылазки (переключите «Режим Базы»)." };
      }
      const recipe = state.recipes.find((r) => r.id === payload.recipeId);
      if (!recipe) return { ok: false, reason: "Рецепт не найден." };

      const station = DEFAULT_STATIONS[recipe.stationId];
      const st = state.stations[recipe.stationId];
      if (!station || !st) return { ok: false, reason: "Станция не найдена." };

      if (st.tier < recipe.tier) {
        return { ok: false, reason: `Требуется Тир ${recipe.tier} станции «${station.name}».` };
      }
      if (recipe.requiresBlueprint && !recipe.blueprintUnlocked && !isSenderGM) {
        return { ok: false, reason: "Для этого рецепта ещё не открыт чертёж!" };
      }

      const dest = payload.destination === "stash" ? "stash" : "actor";
      if (dest === "actor") {
        if (!actor) {
          return { ok: false, reason: "Выберите персонажа в шапке окна или выберите выдачу «В Схрон»." };
        }
        if (!isSenderGM && !actor.testUserPermission(senderUser, "OWNER")) {
          return { ok: false, reason: "Вы можете крафтить предметы только в инвентарь своего персонажа." };
        }
      }

      const check = checkResourceAvailability(state, recipe.materials, recipe.gold);
      if (!check.ok) {
        return { ok: false, reason: `Не хватает ресурсов: ${check.missing.join(", ")}` };
      }

      // 1. Сначала строим и выдаём предмет (атомарность: если выдача упадёт, ресурсы НЕ сгорят!)
      const { itemObj, fromLinked } = await buildCraftedItemData(recipe);
      const qty = toPosInt(recipe.qtyProduced, 1);
      let delivered = null;

      if (dest === "actor" && actor) {
        delivered = await giveItemObjectToActor(actor, itemObj);
        if (!delivered?.item) {
          return { ok: false, reason: `Не удалось добавить «${recipe.name}» в инвентарь ${actor.name}. Ресурсы не списаны.` };
        }
      } else {
        addItemObjectToStashArray(state.stashItems, itemObj);
      }

      // 2. Только после успешной выдачи списываем материалы и золото
      for (const [mId, reqQtyRaw] of Object.entries(recipe.materials || {})) {
        const reqQty = toNonNegInt(reqQtyRaw, 0);
        if (reqQty <= 0) continue;
        state.materials[mId] = Math.max(0, toNonNegInt(state.materials[mId], 0) - reqQty);
      }
      state.treasuryGp = Math.max(0, toNonNegInt(state.treasuryGp, 0) - toNonNegInt(recipe.gold, 0));

      const who = actor?.name || senderName;
      const whereLabel = dest === "actor" && actor ? `в инвентарь ${actor.name}` : "в Общий Схрон";
      pushLog(state, `${who} скрафтил «${recipe.name}» ×${qty} (${whereLabel})`);
      await saveHideoutStateAsGM(state);

      const spentSummary = [
        ...check.items.map((i) => `${escapeHtml(i.name)} ×${i.needed}`),
        ...(check.goldNeeded > 0 ? [`${check.goldNeeded} зм`] : [])
      ].join(", ") || "без затрат";

      await postHideoutChat({
        title: `КРАФТ: ${escapeHtml(recipe.name)}${qty > 1 ? ` (×${qty})` : ""}`,
        subtitle: `${station.name} (Тир ${recipe.tier}) • ${escapeHtml(who)}`,
        accent: station.accent || "#b374ff",
        speakerActor: actor,
        bodyHtml: `
          <div style="margin-bottom:5px;">${escapeHtml(recipe.effect || "")}</div>
          <div style="font-size:11.5px; color:#b3aa99;">
            <strong>Потрачено:</strong> ${spentSummary}<br>
            <strong>Доставлено:</strong> ${escapeHtml(whereLabel)}${fromLinked ? " (привязанный Item из мира)" : ""}${delivered?.stacked ? ` (стак: ${delivered.newQuantity} шт.)` : ""}
          </div>`
      });

      return {
        ok: true,
        message: `Скрафчено «${recipe.name}» ×${qty} (${whereLabel})!`,
        crafted: {
          recipeId: recipe.id,
          name: recipe.name,
          qty,
          stationId: recipe.stationId,
          dest,
          stacked: Boolean(delivered?.stacked),
          newQuantity: delivered?.newQuantity ?? qty,
          itemId: delivered?.item?.id ?? null
        }
      };
    }

    case "saveRecipe": {
      if (!isSenderGM) return { ok: false, reason: "Только ГМ может создавать и редактировать рецепты." };
      const rec = payload.recipe;
      if (!rec?.name?.trim() || !DEFAULT_STATIONS[rec.stationId]) {
        return { ok: false, reason: "Укажите название рецепта и станцию." };
      }

      const cleanMats = {};
      for (const [k, v] of Object.entries(rec.materials || {})) {
        const n = Math.round(Number(v) || 0);
        if (n > 0) cleanMats[k] = n;
      }

      const normalized = {
        id: rec.id || `custom_${foundry.utils.randomID(8)}`,
        stationId: rec.stationId,
        tier: Math.max(1, Math.min(3, Math.round(Number(rec.tier) || 1))),
        name: rec.name.trim(),
        icon: rec.icon?.trim() || "icons/svg/item-bag.svg",
        itemType: rec.itemType || "consumable",
        qtyProduced: Math.max(1, Math.round(Number(rec.qtyProduced) || 1)),
        gold: Math.max(0, Math.round(Number(rec.gold) || 0)),
        materials: cleanMats,
        craftMeta: String(rec.craftMeta || "").trim(),
        effect: String(rec.effect || "").trim(),
        requiresBlueprint: Boolean(rec.requiresBlueprint),
        blueprintUnlocked: Boolean(rec.requiresBlueprint ? rec.blueprintUnlocked : true),
        linkedItemUuid: String(rec.linkedItemUuid || "").trim(),
        settingUuidKey: rec.settingUuidKey || "",
        isCustom: rec.isCustom ?? true
      };

      const existingIdx = state.recipes.findIndex((r) => r.id === normalized.id);
      if (existingIdx >= 0) {
        state.recipes[existingIdx] = normalized;
      } else {
        state.recipes.push(normalized);
      }

      pushLog(state, `ГМ сохранил рецепт «${normalized.name}» (${DEFAULT_STATIONS[normalized.stationId].shortName} Т${normalized.tier})`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `Рецепт «${normalized.name}» сохранён.` };
    }

    case "deleteRecipe": {
      if (!isSenderGM) return { ok: false, reason: "Только ГМ может удалять рецепты." };
      const target = state.recipes.find((r) => r.id === payload.recipeId);
      state.recipes = state.recipes.filter((r) => r.id !== payload.recipeId);
      if (target) pushLog(state, `ГМ удалил рецепт «${target.name}»`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: "Рецепт удалён." };
    }

    case "toggleBlueprint": {
      if (!isSenderGM) return { ok: false, reason: "Открывать чертежи может только ГМ." };
      const target = state.recipes.find((r) => r.id === payload.recipeId);
      if (!target) return { ok: false, reason: "Рецепт не найден." };
      target.blueprintUnlocked = !target.blueprintUnlocked;
      pushLog(state, `ГМ ${target.blueprintUnlocked ? "открыл" : "закрыл"} чертёж «${target.name}»`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: target.blueprintUnlocked ? `Чертёж «${target.name}» открыт!` : `Чертёж «${target.name}» скрыт.` };
    }

    case "bestiarySave": {
      const entry = payload.entry;
      if (!entry?.name?.trim()) return { ok: false, reason: "Укажите название существа." };
      const clean = {
        id: entry.id || `mob_${foundry.utils.randomID(6)}`,
        name: entry.name.trim(),
        vulnerabilities: String(entry.vulnerabilities || "").trim(),
        trophy: String(entry.trophy || "").trim(),
        notes: String(entry.notes || "").trim()
      };
      const idx = state.bestiary.findIndex((b) => b.id === clean.id);
      if (idx >= 0) state.bestiary[idx] = clean;
      else state.bestiary.unshift(clean);
      pushLog(state, `${senderName} обновил бестиарий: ${clean.name}`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `Запись бестиария «${clean.name}» сохранена.` };
    }

    case "bestiaryDelete": {
      state.bestiary = state.bestiary.filter((b) => b.id !== payload.id);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: "Запись удалена из бестиария." };
    }

    case "routeSave": {
      const entry = payload.entry;
      if (!entry?.name?.trim()) return { ok: false, reason: "Укажите название маршрута / точки выхода." };
      const clean = {
        id: entry.id || `rt_${foundry.utils.randomID(6)}`,
        name: entry.name.trim(),
        status: ["safe", "caution", "danger"].includes(entry.status) ? entry.status : "caution",
        patrols: String(entry.patrols || "").trim(),
        notes: String(entry.notes || "").trim()
      };
      const idx = state.routes.findIndex((r) => r.id === clean.id);
      if (idx >= 0) state.routes[idx] = clean;
      else state.routes.unshift(clean);
      pushLog(state, `${senderName} обновил доску маршрутов: ${clean.name}`);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: `Маршрут «${clean.name}» сохранён.` };
    }

    case "routeDelete": {
      state.routes = state.routes.filter((r) => r.id !== payload.id);
      await saveHideoutStateAsGM(state);
      return { ok: true, message: "Маршрут удалён." };
    }

    case "importState": {
      if (!isSenderGM) return { ok: false, reason: "Импорт конфигурации доступен только ГМу." };
      let obj;
      try {
        obj = typeof payload.jsonText === "string" ? JSON.parse(payload.jsonText) : payload.jsonText;
      } catch (err) {
        return { ok: false, reason: `Невалидный JSON: ${err.message}` };
      }
      if (!obj || typeof obj !== "object" || !obj.stations) {
        return { ok: false, reason: "JSON не похож на конфигурацию Drakkenheim Hideout." };
      }
      await saveHideoutStateAsGM(obj);
      return { ok: true, message: "Конфигурация базы успешно импортирована!" };
    }

    case "resetState": {
      if (!isSenderGM) return { ok: false, reason: "Сброс доступен только ГМу." };
      await saveHideoutStateAsGM(createDefaultState());
      return { ok: true, message: "База сброшена к стартовому пресету." };
    }

    default:
      return { ok: false, reason: `Неизвестное действие: ${type}` };
  }
}

// =============================================================================
// ПУБЛИЧНЫЙ ДИСПЕТЧЕР + СОКЕТ-МОСТ
// =============================================================================

export async function dispatchHideoutAction(type, payload = {}) {
  if (game.user.isGM) {
    const res = await enqueueGMWork(() => executeActionAsGM(type, payload, game.user));
    if (res.ok && res.message) ui.notifications.info(res.message);
    else if (!res.ok && res.reason) ui.notifications.warn(res.reason);
    return res;
  }

  if (!game.users.activeGM) {
    const res = { ok: false, reason: "Для изменения данных убежища Мастер должен быть в сети." };
    ui.notifications.warn(res.reason);
    return res;
  }

  const requestId = foundry.utils.randomID(12);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pendingRequests.delete(requestId);
      const res = { ok: false, reason: "Таймаут ответа от Мастера. Попробуйте ещё раз." };
      ui.notifications.warn(res.reason);
      resolve(res);
    }, 10000);

    pendingRequests.set(requestId, (res) => {
      clearTimeout(timer);
      if (res.ok && res.message) ui.notifications.info(res.message);
      else if (!res.ok && res.reason) ui.notifications.warn(res.reason);
      resolve(res);
    });

    game.socket.emit(SOCKET_NAME, {
      action: "rpc",
      requestId,
      type,
      payload,
      senderId: game.user.id
    });
  });
}

export function registerHideoutSocket() {
  game.socket.on(SOCKET_NAME, async (msg) => {
    if (!msg) return;

    if (msg.action === "rpc") {
      if (game.users.activeGM?.id !== game.user.id) return;
      const senderUser = game.users.get(msg.senderId);
      let result;
      try {
        result = await enqueueGMWork(() => executeActionAsGM(msg.type, msg.payload, senderUser));
      } catch (err) {
        console.error(`${MODULE_ID}: RPC error`, err);
        result = { ok: false, reason: `Ошибка сервера: ${err.message}` };
      }
      game.socket.emit(SOCKET_NAME, {
        action: "rpcResult",
        requestId: msg.requestId,
        targetUserId: msg.senderId,
        result
      });
    }

    if (msg.action === "rpcResult" && msg.targetUserId === game.user.id) {
      const resolver = pendingRequests.get(msg.requestId);
      if (resolver) {
        pendingRequests.delete(msg.requestId);
        resolver(msg.result);
      }
    }
  });
}
