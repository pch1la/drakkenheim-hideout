/**
 * Drakkenheim Hideout — Дефолтный пресет материалов, станций, апгрейдов и рецептов.
 * Совместимость: Foundry VTT v14.371 + dnd5e 6.1.2
 */

export const MODULE_ID = "drakkenheim-hideout";
export const SOCKET_NAME = `module.${MODULE_ID}`;
export const ASSET_BASE = `modules/${MODULE_ID}/assets`;

export const DEFAULT_APPEARANCE = {
  baseBackdrop: `${ASSET_BASE}/backdrops/bg-base.webp`,
  stashBackdrop: `${ASSET_BASE}/backdrops/bg-stash.webp`,
  baseIcon: `${ASSET_BASE}/icons/icon-base.svg`,
  stashIcon: `${ASSET_BASE}/icons/icon-stash.svg`,
  backdropDim: 0.46
};

export const DEFAULT_STATION_VISUALS = {
  workshop:    { icon: `${ASSET_BASE}/icons/icon-workshop.svg`,    backdrop: `${ASSET_BASE}/backdrops/bg-workshop.webp` },
  alchemy:     { icon: `${ASSET_BASE}/icons/icon-alchemy.svg`,     backdrop: `${ASSET_BASE}/backdrops/bg-alchemy.webp` },
  medbay:      { icon: `${ASSET_BASE}/icons/icon-medbay.svg`,      backdrop: `${ASSET_BASE}/backdrops/bg-medbay.webp` },
  kitchen:     { icon: `${ASSET_BASE}/icons/icon-kitchen.svg`,     backdrop: `${ASSET_BASE}/backdrops/bg-kitchen.webp` },
  vault:       { icon: `${ASSET_BASE}/icons/icon-vault.svg`,       backdrop: `${ASSET_BASE}/backdrops/bg-vault.webp` },
  cartography: { icon: `${ASSET_BASE}/icons/icon-cartography.svg`, backdrop: `${ASSET_BASE}/backdrops/bg-cartography.webp` },
  perimeter:   { icon: `${ASSET_BASE}/icons/icon-perimeter.svg`,   backdrop: `${ASSET_BASE}/backdrops/bg-perimeter.webp` }
};

export const MATERIAL_GROUPS = [
  {
    id: "craft",
    title: "Группа А: Строительные и ремесленные",
    subtitle: "Лут в руинах и заброшенных мастерских",
    icon: "fa-solid fa-hammer",
    color: "#c89b54"
  },
  {
    id: "organic",
    title: "Группа Б: Органика и припасы",
    subtitle: "Экспедиции, караваны и нетронутые погреба",
    icon: "fa-solid fa-seedling",
    color: "#5bb974"
  },
  {
    id: "trophy",
    title: "Группа В: Трофеи монстров",
    subtitle: "Препарирование тварей после боя",
    icon: "fa-solid fa-skull",
    color: "#d96b6b"
  },
  {
    id: "drakkenheim",
    title: "Группа Г: Особые ресурсы Драккенхейма",
    subtitle: "Делериум, метеоритный металл и флора Кратера",
    icon: "fa-solid fa-gem",
    color: "#b374ff"
  }
];

export const DEFAULT_MATERIALS = [
  // Группа А
  {
    id: "timber",
    group: "craft",
    name: "Крепкая древесина",
    short: "Балки, доски, древки; стройка и оружие",
    icon: "fa-solid fa-tree",
    img: "icons/svg/oak.svg",
    priceGp: 5,
    weight: 0.5
  },
  {
    id: "iron_steel",
    group: "craft",
    name: "Железо и сталь",
    short: "Слитки, полосы, лом металла; ковка, броня, укрепления",
    icon: "fa-solid fa-cubes-stacked",
    img: "icons/svg/shield.svg",
    priceGp: 10,
    weight: 0.5
  },
  {
    id: "lead_sheets",
    group: "craft",
    name: "Свинцовые листы",
    short: "Экранирование от излучения делериума; кейсы и обшивка",
    icon: "fa-solid fa-layer-group",
    img: "icons/svg/tower.svg",
    priceGp: 20,
    weight: 0.5
  },
  {
    id: "leather_cloth",
    group: "craft",
    name: "Плотная кожа и ткань",
    short: "Ремни, бинты, фильтры, подкладка брони, подсумки",
    icon: "fa-solid fa-scroll",
    img: "icons/svg/item-bag.svg",
    priceGp: 8,
    weight: 0.5
  },
  {
    id: "glass_mech",
    group: "craft",
    name: "Стекло и механизмы",
    short: "Колбы, реторты, линзы, пружины, замки; алхимия и оптика",
    icon: "fa-solid fa-gears",
    img: "icons/svg/clockwork.svg",
    priceGp: 15,
    weight: 0.5
  },
  {
    id: "stone_mortar",
    group: "craft",
    name: "Камень и раствор",
    short: "Кирпич, известь; печи, погреб, каменные стены",
    icon: "fa-solid fa-trowel-bricks",
    img: "icons/svg/ruins.svg",
    priceGp: 6,
    weight: 0.5
  },

  // Группа Б
  {
    id: "herbs",
    group: "organic",
    name: "Целебные травы и коренья",
    short: "Медицина, антидоты, отвары и припарки",
    icon: "fa-solid fa-leaf",
    img: "icons/svg/heal.svg",
    priceGp: 10,
    weight: 0.5
  },
  {
    id: "provisions",
    group: "organic",
    name: "Чистая провизия и специи",
    short: "Незаражённое мясо, крупы, соль; полевая кухня",
    icon: "fa-solid fa-wheat-awn",
    img: "icons/svg/barrel.svg",
    priceGp: 5,
    weight: 0.5
  },
  {
    id: "spirits_oil",
    group: "organic",
    name: "Спирт и масла",
    short: "Антисептик, горючее, алхимическая база, смазка оружия",
    icon: "fa-solid fa-bottle-droplet",
    img: "icons/svg/fire.svg",
    priceGp: 12,
    weight: 0.5
  },

  // Группа В
  {
    id: "trophy_common",
    group: "trophy",
    name: "Органы и железы тварей",
    short: "Обычный трофей: железы крысолюдов, сухожилия, кровь мутантов",
    icon: "fa-solid fa-vial",
    img: "icons/svg/acid.svg",
    priceGp: 25,
    weight: 0.5
  },
  {
    id: "trophy_rare",
    group: "trophy",
    name: "Редкая эссенция / кости",
    short: "Редкий трофей с элитных монстров и мини-боссов",
    icon: "fa-solid fa-bone",
    img: "icons/svg/bones.svg",
    priceGp: 150,
    weight: 0.5
  },
  {
    id: "trophy_epic",
    group: "trophy",
    name: "Сердце чудовища",
    short: "Эпический трофей с боссов локаций для эндгейм-крафта 11–16 ур.",
    icon: "fa-solid fa-heart-crack",
    img: "icons/svg/skull.svg",
    priceGp: 500,
    weight: 0.5
  },

  // Группа Г
  {
    id: "delerium_dust",
    group: "drakkenheim",
    name: "Пыль / кусочки делериума",
    short: "Баз. цена 10 зм; магический реагент и напыление",
    icon: "fa-solid fa-sparkles",
    img: "icons/svg/daze.svg",
    priceGp: 10,
    weight: 0.5
  },
  {
    id: "delerium_shard",
    group: "drakkenheim",
    name: "Осколки делериума",
    short: "Баз. цена 100 зм; апгрейды Т2, сильная алхимия, чары",
    icon: "fa-solid fa-gem",
    img: "icons/svg/lightning.svg",
    priceGp: 100,
    weight: 0.5
  },
  {
    id: "delerium_crystal",
    group: "drakkenheim",
    name: "Кристаллы делериума",
    short: "Баз. цена 1000 зм; апгрейды Т3, эндгейм-артефакты; фонит без свинца!",
    icon: "fa-solid fa-diamond",
    img: "icons/svg/sun.svg",
    priceGp: 1000,
    weight: 0.5
  },
  {
    id: "meteoric_iron",
    group: "drakkenheim",
    name: "Метеоритное железо",
    short: "Редчайший металл из руин и Кузницы на Шраме; Т3 оружие и броня",
    icon: "fa-solid fa-meteor",
    img: "icons/svg/sword.svg",
    priceGp: 400,
    weight: 0.5
  },
  {
    id: "eldritch_lily",
    group: "drakkenheim",
    name: "Жуткая лилия",
    short: "Редкий цветок из Парка Королев; Вода Очищения и Т3 антидоты",
    icon: "fa-solid fa-fan",
    img: "icons/svg/aura.svg",
    priceGp: 300,
    weight: 0.5
  }
];

export const TIER_LABELS = {
  0: "Т0 — Ещё не построено",
  1: "Т1 — Базовый",
  2: "Т2 — Улучшенный",
  3: "Т3 — Мастерский"
};

export const SECURITY_RATINGS = {
  0: {
    label: "Т0 — Уязвим",
    short: "Уязвим",
    cls: "sec-0",
    desc: "Дом стоит на отшибе без укреплений: высокий риск налёта воров Людей Королевы, зверей и шпионов."
  },
  1: {
    label: "Т1 — Базовая охрана",
    short: "Базовая охрана",
    cls: "sec-1",
    desc: "Ставни, засовы и растяжки защищают от диких зверей и мелких мародёров; тревога при ночном взломе."
  },
  2: {
    label: "Т2 — Укреплённый опорник",
    short: "Укреплённый опорник",
    cls: "sec-2",
    desc: "Каменная ограда и скрытые ловушки выдерживают налёт банды; шпионы получают Помеху на слежку."
  },
  3: {
    label: "Т3 — Неприступная крепость + Анти-магия",
    short: "Крепость + Анти-магия",
    cls: "sec-3",
    desc: "Обережный контур блокирует Наблюдение (Scrying) и Дымку, сигнализирует о телепортации и невидимости."
  }
};

export const VAULT_LIMITS = {
  0: { shards: 0, crystals: 0, label: "Нет экранирования (0 осколков / 0 кристаллов)" },
  1: { shards: 5, crystals: 0, label: "До 5 осколков / 0 кристаллов" },
  2: { shards: 20, crystals: 3, label: "До 20 осколков / до 3 кристаллов" },
  3: { shards: Infinity, crystals: Infinity, label: "Безлимитное экранирование (включая Жеоды)" }
};

export const STATION_ORDER = [
  "workshop",
  "alchemy",
  "medbay",
  "kitchen",
  "vault",
  "cartography",
  "perimeter"
];

export const DEFAULT_STATIONS = {
  workshop: {
    id: "workshop",
    name: "Верстак мастерской",
    shortName: "Мастерская",
    subtitle: "Кузня, оружие и броня",
    icon: "fa-solid fa-hammer",
    accent: "#d9822b",
    description:
      "Тяжёлый дубовый верстак, тиски, горн и стойки для инструментов. Сердце экипировки отряда: здесь точат клинки, подгоняют броню, крутят спецбоеприпасы и перековывают трофеи и метеоритное железо в легендарное снаряжение.",
    tiers: {
      1: {
        name: "Плотницкий и слесарный верстак",
        gold: 150,
        materials: { timber: 4, iron_steel: 4, leather_cloth: 2 },
        specialCondition: "",
        passive: "Открывает полевой ремонт, пополнение Куба боеприпасов и крафт добротного снаряжения (немагические качественные бонусы)."
      },
      2: {
        name: "Малая кузня и свинцовая плавильня",
        gold: 650,
        materials: { iron_steel: 6, stone_mortar: 4, lead_sheets: 3, delerium_shard: 2 },
        specialCondition: "",
        passive: "Позволяет ковать и улучшать снаряжение до +1, наносить серебрение, хитиновые накладки и делериумную инкрустацию."
      },
      3: {
        name: "Делериумная руническая кузня",
        gold: 2200,
        materials: { meteoric_iron: 6, stone_mortar: 4, delerium_crystal: 2, trophy_epic: 1 },
        specialCondition: "Чертёж рунической кузни из руин Драккенхейма",
        passive: "Ковка оружия и брони +2, создание именного снаряжения из боссов и защитных лат против Дымки (эндгейм 11–16 ур.)."
      }
    },
    actions: [
      {
        id: "workshop_repair",
        name: "Полевое обслуживание и ремонт",
        icon: "fa-solid fa-wrench",
        minTier: 1,
        desc: "Бесплатная починка повреждённой экипировки, заточка клинков и смазка шарниров доспехов.",
        costGold: 0,
        costMaterials: {},
        chatResult: "Экипировка отряда очищена от копоти Дымки, клинки заточены, повреждённые ремни и звенья кольчуги восстановлены."
      },
      {
        id: "workshop_ammo_mat",
        name: "Пополнить Куб боеприпасов (материалами)",
        icon: "fa-solid fa-bullseye",
        minTier: 1,
        desc: "Сбрасывает Куб боеприпасов лучника/стрелка до максимума (d12) за 1 Железо и сталь + 1 Древесину.",
        costGold: 0,
        costMaterials: { iron_steel: 1, timber: 1 },
        chatResult: "Колчаны и подсумки набиты заново: Куб боеприпасов персонажа восстановлен до максимума (<strong>d12</strong>)."
      },
      {
        id: "workshop_ammo_gold",
        name: "Пополнить Куб боеприпасов (из казны)",
        icon: "fa-solid fa-coins",
        minTier: 1,
        desc: "Альтернативно сбрасывает Куб боеприпасов до d12 за 10 зм из Казны базы.",
        costGold: 10,
        costMaterials: {},
        chatResult: "Закуплены и подогнаны свежие боеприпасы (10 зм): Куб боеприпасов восстановлен до <strong>d12</strong>."
      },
      {
        id: "workshop_tune",
        name: "Усиление / Подгонка снаряжения",
        icon: "fa-solid fa-screwdriver-wrench",
        minTier: 2,
        desc: "Тонкая балансировка оружия или подгонка брони под бойца перед вылазкой (Т2+).",
        costGold: 0,
        costMaterials: {},
        chatResult: "Мастерская провела точную подгонку снаряжения: выбранное оружие или доспех подготовлено к модификации/усилению на верстаке."
      }
    ]
  },

  alchemy: {
    id: "alchemy",
    name: "Алхимический стол",
    shortName: "Алхимия",
    subtitle: "Зелья, бомбы, стимуляторы, реагенты",
    icon: "fa-solid fa-flask-vial",
    accent: "#9b59ff",
    description:
      "Заставленный ретортами, змеевиками и склянками с октариновыми вытяжками стол. Отдельная лаборатория для варки зелий, боевых масел, тактических гранат, защиты от Дымки и боевых стимуляторов.",
    tiers: {
      1: {
        name: "Полевая алхимическая стойка",
        gold: 150,
        materials: { glass_mech: 3, timber: 2, spirits_oil: 2 },
        specialCondition: "",
        passive: "Варка базовых зелий лечения за полцены рынка Эмбервуда, дымовых шашек, алхимического огня и оружейных смазок."
      },
      2: {
        name: "Перегонный куб и вытяжка",
        gold: 650,
        materials: { glass_mech: 5, lead_sheets: 2, herbs: 3, delerium_shard: 2 },
        specialCondition: "",
        passive: "Варка больших зелий, фильтров/мазей от Дымки, ядов из трофеев и кустарных боевых стимуляторов."
      },
      3: {
        name: "Октариновая лаборатория",
        gold: 2000,
        materials: { glass_mech: 6, lead_sheets: 3, delerium_crystal: 2, eldritch_lily: 2 },
        specialCondition: "Тайные алхимические формулы из руин Драккенхейма",
        passive: "Синтез Воды Очищения (Aqua Expurgo), Кометы в бутылке, превосходных зелий и очищенных боевых стимуляторов."
      }
    },
    actions: [
      {
        id: "alchemy_analyze",
        name: "Анализ реагента / органа",
        icon: "fa-solid fa-microscope",
        minTier: 1,
        desc: "Бесплатный лабораторный анализ найденного трофея или образца (бросок Магии/Природы).",
        costGold: 0,
        costMaterials: {},
        chatResult: "Образец помещён под линзу и обработан реактивами. Совершите проверку <strong>Магии</strong> или <strong>Природы</strong>, чтобы раскрыть алхимические свойства трофея."
      },
      {
        id: "alchemy_crush",
        name: "Размельчить осколок в пыль",
        icon: "fa-solid fa-mortar-pestle",
        minTier: 1,
        desc: "Конвертирует 1 Осколок делериума → 8 Пыли делериума (удобно для мелкого крафта и напыления).",
        costGold: 0,
        costMaterials: { delerium_shard: 1 },
        gainMaterials: { delerium_dust: 8 },
        chatResult: "Под свинцовым колпаком <strong>1 Осколок делериума</strong> аккуратно перетёрт в <strong>8 ед. Пыли делериума</strong> и помещён в Схрон."
      },
      {
        id: "alchemy_purify_stim",
        name: "Очистить партию стимулятора",
        icon: "fa-solid fa-syringe",
        minTier: 2,
        desc: "Связка с модулем зависимости: снижает токсичность и риск передоза кустарного стимулятора за 1 Траву + 1 Спирт и масла.",
        costGold: 0,
        costMaterials: { herbs: 1, spirits_oil: 1 },
        chatResult: "Партия боевого стимулятора прошла двойную перегонку и очистку: токсичность и риск передозировки в следующем приёме снижены (скорректируйте шкалу в Био-трекере)."
      }
    ]
  },

  medbay: {
    id: "medbay",
    name: "Медблок",
    shortName: "Медблок",
    subtitle: "Лазарет, детокс и травматология",
    icon: "fa-solid fa-kit-medical",
    accent: "#3cb371",
    description:
      "Чистая комната с операционным столом, шкафом для бинтов и свинцовой детокс-ванной. Главное место восстановления после тяжёлых рейдов: снимает Истощение, лечит увечья от падения в 0 ХП и выводит Контаминацию сильно дешевле жрецов Эмбервуда.",
    tiers: {
      1: {
        name: "Перевязочная и койки",
        gold: 150,
        materials: { timber: 3, leather_cloth: 4, herbs: 3, spirits_oil: 2 },
        specialCondition: "",
        passive: "+1 доп. снятый уровень Истощения за Длинный отдых на базе (итого 2 ур. за ночь); крафт полевых аптечек."
      },
      2: {
        name: "Детокс-ванна и хирургия",
        gold: 700,
        materials: { lead_sheets: 4, glass_mech: 4, herbs: 4, delerium_shard: 2 },
        specialCondition: "",
        passive: "Дешёвый детокс Контаминации (50 зм вместо 150+), хирургия травм и увечий, капельница от ломки стимуляторов."
      },
      3: {
        name: "Очистительная камера",
        gold: 2000,
        materials: { lead_sheets: 5, delerium_crystal: 2, eldritch_lily: 2, trophy_epic: 1 },
        specialCondition: "",
        passive: "Почти бесплатное снятие до 2 ур. Контаминации за ночь (всего 1 Трава), крафт спасательных ампул эндгейма."
      }
    },
    actions: [
      {
        id: "medbay_rest",
        name: "Полная перевязка и восстановление",
        icon: "fa-solid fa-bed-pulse",
        minTier: 1,
        desc: "Бесплатно на Т1+: при Длинном отдыхе на базе снимает +1 доп. уровень Истощения (итого 2 ур. за ночь).",
        costGold: 0,
        costMaterials: {},
        chatResult: "Пациент перевязан и уложен в чистый лазарет: за Длинный отдых на базе снимается <strong>2 уровня Истощения</strong> вместо 1."
      },
      {
        id: "medbay_detox",
        name: "Сеанс детокса (Снятие Контаминации)",
        icon: "fa-solid fa-biohazard",
        minTier: 2,
        special: "medbay_detox",
        desc: "Т2: 50 зм + 1 Травы + 1 Спирт и масла (снимает 1 ур. Контаминации). Т3: бесплатно + 1 Травы (снимает до 2 ур. Контаминации за ночь).",
        costGold: 50,
        costMaterials: { herbs: 1, spirits_oil: 1 },
        chatResult: ""
      },
      {
        id: "medbay_surgery",
        name: "Хирургия травм и шрамов",
        icon: "fa-solid fa-user-doctor",
        minTier: 2,
        desc: "Убирает механические штрафы серьёзных ранений/увечий от падения в 0 ХП или критов (1 Кожа и ткань + 1 Спирт и масла).",
        costGold: 0,
        costMaterials: { leather_cloth: 1, spirits_oil: 1 },
        chatResult: "Проведена аккуратная операция и наложены швы: механические штрафы серьёзной травмы/ранения сняты."
      },
      {
        id: "medbay_withdrawal",
        name: "Капельница от ломки",
        icon: "fa-solid fa-droplet",
        minTier: 2,
        desc: "Связка с модулем стимуляторов: мягко купирует симптомы абстиненции на базе (1 Травы + 1 Провизия).",
        costGold: 0,
        costMaterials: { herbs: 1, provisions: 1 },
        chatResult: "Успокоительная капельница и отвар сняли тремор и озноб: симптомы ломки от боевого стимулятора купированы (можно снять статус «Отравлен» в Био-трекере)."
      }
    ]
  },

  kitchen: {
    id: "kitchen",
    name: "Полевая кухня и погреб",
    shortName: "Кухня",
    subtitle: "Предрейдовые баффы и провизия",
    icon: "fa-solid fa-utensils",
    accent: "#e09f3e",
    description:
      "Каменная печь, коптильня и чистый сухой погреб. В Драккенхейме еда в 5 раз дороже и быстро портится в Дымке — здесь отряд готовит сытные обеды перед вылазкой, дающие мощные баффы на весь рейд.",
    tiers: {
      1: {
        name: "Каменный очаг и сушилка",
        gold: 120,
        materials: { stone_mortar: 4, timber: 3, iron_steel: 2 },
        specialCondition: "",
        passive: "Открывает готовку Т1 блюд (+5 врем. ХП всей партии на рейд) и герметичных сухпайков."
      },
      2: {
        name: "Коптильня и холодный погреб",
        gold: 450,
        materials: { stone_mortar: 5, timber: 3, provisions: 2, delerium_shard: 1 },
        specialCondition: "",
        passive: "Т2 блюда (+10 врем. ХП ИЛИ 1 бесплатный переброс спасброска от Дымки/Истощения на весь рейд)."
      },
      3: {
        name: "Кухня шефа-алхимика",
        gold: 1400,
        materials: { stone_mortar: 4, glass_mech: 3, delerium_crystal: 1, trophy_rare: 1 },
        specialCondition: "",
        passive: "Т3 пиры (+15 врем. ХП И 1 бесплатный переброс спасброска от Дымки/Контаминации на всю группу)."
      }
    },
    actions: [
      {
        id: "kitchen_meal_t1",
        name: "Командный обед (Тир 1: +5 врем. ХП)",
        icon: "fa-solid fa-bowl-food",
        minTier: 1,
        desc: "Накрывает стол перед вылазкой за 2 Чистой провизии: вся партия получает +5 временных ХП на предстоящий рейд.",
        costGold: 0,
        costMaterials: { provisions: 2 },
        chatResult: "<strong>Бафф «Сытная база (Т1)»:</strong> каждый участник вылазки получает <strong>+5 временных ХП</strong> до конца рейда!"
      },
      {
        id: "kitchen_meal_t2",
        name: "Усиленный обед (Тир 2: +10 врем. ХП или переброс)",
        icon: "fa-solid fa-drumstick-bite",
        minTier: 2,
        desc: "За 3 Чистой провизии: каждый боец выбирает либо +10 врем. ХП, либо 1 бесплатный переброс спасброска от Дымки/Истощения.",
        costGold: 0,
        costMaterials: { provisions: 3 },
        chatResult: "<strong>Бафф «Сытная база (Т2)»:</strong> каждый участник вылазки выбирает: <strong>+10 временных ХП</strong> ИЛИ <strong>1 бесплатный переброс</strong> спасброска от Дымки/Истощения."
      },
      {
        id: "kitchen_meal_t3",
        name: "Пир перед штурмом (Тир 3: +15 врем. ХП + переброс)",
        icon: "fa-solid fa-champagne-glasses",
        minTier: 3,
        desc: "За 4 Чистой провизии + 1 Травы: вся партия получает +15 врем. ХП И 1 бесплатный переброс от Дымки/Контаминации.",
        costGold: 0,
        costMaterials: { provisions: 4, herbs: 1 },
        chatResult: "<strong>Бафф «Сытная база (Т3)»:</strong> вся партия получает <strong>+15 временных ХП</strong> И <strong>1 бесплатный переброс</strong> спасброска от Дымки/Контаминации!"
      }
    ]
  },

  vault: {
    id: "vault",
    name: "Свинцовый схрон",
    shortName: "Свинцовый схрон",
    subtitle: "Общий склад, изоляция и логистика",
    icon: "fa-solid fa-vault",
    accent: "#6c8ebf",
    description:
      "Укреплённый подвал с обитыми свинцом стеллажами. Единственное место, где можно безопасно копить кристаллы делериума, держать сменные комплекты снаряги на случай гибели бойца и хранить расходники.",
    tiers: {
      1: {
        name: "Укреплённый подвал",
        gold: 150,
        materials: { timber: 4, lead_sheets: 3, iron_steel: 2 },
        specialCondition: "",
        passive: "Безопасное хранение до 5 осколков делериума (0 кристаллов), общий склад лута и материалов."
      },
      2: {
        name: "Свинцовый сейф и оружейная стойка",
        gold: 600,
        materials: { lead_sheets: 6, iron_steel: 4, stone_mortar: 3, delerium_shard: 1 },
        specialCondition: "",
        passive: "Хранение до 20 осколков и 3 кристаллов без фона; страховочные комплекты экипировки; крафт свинцовых кейсов."
      },
      3: {
        name: "Руническое хранилище",
        gold: 1800,
        materials: { lead_sheets: 8, meteoric_iron: 2, delerium_crystal: 2, glass_mech: 2 },
        specialCondition: "",
        passive: "Безлимитное экранирование (включая Жеоды), защита от взлома и магического поиска лута, скидка 50% на «Ретроспективу подготовки»."
      }
    },
    actions: [
      {
        id: "vault_open_stash",
        name: "Открыть общий склад (Схрон)",
        icon: "fa-solid fa-boxes-stacked",
        minTier: 0,
        special: "open_stash",
        desc: "Мгновенный переход во вкладку Общего Схрона материалов и drag-and-drop хранилища предметов.",
        costGold: 0,
        costMaterials: {}
      },
      {
        id: "vault_radiation_check",
        name: "Замер фона делериума",
        icon: "fa-solid fa-radiation",
        minTier: 0,
        special: "vault_radiation",
        desc: "Проверяет текущее число осколков и кристаллов в Схроне против безопасного порога экранирования.",
        costGold: 0,
        costMaterials: {}
      },
      {
        id: "vault_flashback",
        name: "Списать на «Ретроспективу подготовки»",
        icon: "fa-solid fa-clock-rotate-left",
        minTier: 1,
        special: "vault_flashback",
        desc: "Быстрое списание золота из Казны базы под хоумбрю-флэшбек прямо в рейде. На Тире 3 действует автоматическая скидка 50%!",
        costGold: 0,
        costMaterials: {}
      }
    ]
  },

  cartography: {
    id: "cartography",
    name: "Картографический стол",
    shortName: "Картография",
    subtitle: "Разведка, бестиарий и навигация",
    icon: "fa-solid fa-map-location-dot",
    accent: "#4ea8de",
    description:
      "Большой стол, заваленный схемами Драккенхейма, записями о повадках мутантов, слухами о патрулях и графиком прибытия караванов в Эмбервуд.",
    tiers: {
      1: {
        name: "Доска слухов и рабочие карты",
        gold: 120,
        materials: { timber: 3, leather_cloth: 2, glass_mech: 1 },
        specialCondition: "",
        passive: "+2 к проверкам навигации (Выживания) во Внешнем городе; открывает журнал бестиария и доску маршрутов."
      },
      2: {
        name: "Архив лазов и агентурная сеть",
        gold: 600,
        materials: { timber: 3, glass_mech: 3, delerium_shard: 2 },
        specialCondition: "Карты Фонарей или Людей Королевы",
        passive: "+2 к навигации по всему городу (включая Внутренний); снижает искажение Дымки; открывает скрытые маршруты канализации."
      },
      3: {
        name: "Оперативный штаб и Передовой схрон (FOB)",
        gold: 1800,
        materials: { glass_mech: 4, delerium_crystal: 2, lead_sheets: 2 },
        specialCondition: "",
        passive: "Преимущество на навигацию во Внешнем городе, сильное снижение искажения Дымки и содержание 1 Передового схрона (FOB) в руинах."
      }
    },
    actions: [
      {
        id: "cartography_briefing",
        name: "Брифинг перед вылазкой (в чат)",
        icon: "fa-solid fa-compass",
        minTier: 1,
        special: "cartography_briefing",
        desc: "Отправляет в чат сводку текущих пассивных бонусов к навигации, открытых точек выхода и изученных тварей.",
        costGold: 0,
        costMaterials: {}
      }
    ]
  },

  perimeter: {
    id: "perimeter",
    name: "Периметр и обереги",
    shortName: "Периметр",
    subtitle: "Охрана базы и тактические ловушки",
    icon: "fa-solid fa-shield-halved",
    accent: "#c95b5b",
    description:
      "Ставни, засовы, каменная ограда, капканы и магические руны вокруг дома. Поскольку база стоит на отшибе Эмбервуда, без укреплений сюда могут наведаться воры Людей Королевы, дикие звери или вражеские шпионы.",
    tiers: {
      1: {
        name: "Ставни, засовы и растяжки",
        gold: 150,
        materials: { timber: 4, iron_steel: 3, glass_mech: 1 },
        specialCondition: "",
        passive: "Защита от диких зверей и мелких мародёров; автоматическое предупреждение при ночном проникновении."
      },
      2: {
        name: "Каменная ограда и скрытые ловушки",
        gold: 700,
        materials: { stone_mortar: 6, iron_steel: 5, glass_mech: 2, delerium_shard: 1 },
        specialCondition: "",
        passive: "База выдерживает налёт банды или разведгруппы фракции; чужие шпионы получают Помеху на слежку за домом."
      },
      3: {
        name: "Обережный контур от магии и Дымки",
        gold: 2200,
        materials: { stone_mortar: 6, lead_sheets: 4, delerium_crystal: 2, trophy_rare: 1 },
        specialCondition: "",
        passive: "Полная защита территории дома от магического подглядывания (Scrying), сигнализация на телепортацию и невидимых врагов."
      }
    },
    actions: [
      {
        id: "perimeter_check",
        name: "Проверка периметра и рейтинг защиты",
        icon: "fa-solid fa-tower-observation",
        minTier: 0,
        special: "perimeter_check",
        desc: "Выводит в чат отчёт по текущему «Рейтингу безопасности дома» и состоянию обережного контура.",
        costGold: 0,
        costMaterials: {}
      },
      {
        id: "perimeter_arm_traps",
        name: "Взвести / Починить охранные ловушки дома",
        icon: "fa-solid fa-burst",
        minTier: 1,
        desc: "Восстанавливает растяжки, капканы и засовы по периметру базы за 1 Железо и сталь + 1 Древесину.",
        costGold: 0,
        costMaterials: { iron_steel: 1, timber: 1 },
        chatResult: "Охранные ловушки, растяжки и запорные механизмы по периметру дома полностью отремонтированы и переведены в боевой взвод."
      }
    ]
  }
};

// =============================================================================
// СТАРТОВЫЙ КАТАЛОГ КРАФТА (ВСЕ 69 РЕЦЕПТОВ ПО ВСЕМ 7 СТАНЦИЯМ И 3 ТИРАМ)
// =============================================================================

export const DEFAULT_RECIPES = [
  // -------------------- 1. ВЕРСТАК МАСТЕРСКОЙ --------------------
  {
    id: "ws_t1_balanced_weapon",
    stationId: "workshop",
    tier: 1,
    name: "Добротное оружие (Балансировка)",
    icon: "icons/svg/sword.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 25,
    materials: { iron_steel: 2, timber: 1, leather_cloth: 1 },
    craftMeta: "2 часа • Инструменты кузнеца / плотника",
    effect: "Обычное оружие получает свойство «Добротное»: 1 раз в ход можно перебросить 1 на кости урона оружия.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t1_reinforced_shield",
    stationId: "workshop",
    tier: 1,
    name: "Укреплённый походный щит",
    icon: "icons/svg/shield.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 20,
    materials: { timber: 2, iron_steel: 2, leather_cloth: 1 },
    craftMeta: "4 часа • Инструменты кузнеца",
    effect: "Стандартный щит (+2 КД); дополнительно даёт +1 к спасброскам Ловкости от эффектов по площади (или выдерживает 1 критическое повреждение без поломки).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t1_leather_lining",
    stationId: "workshop",
    tier: 1,
    name: "Усиленная кожаная подкладка (доработка брони)",
    icon: "icons/svg/statue.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 30,
    materials: { leather_cloth: 3, iron_steel: 1 },
    craftMeta: "3 часа • Инструменты кожевника",
    effect: "Модификация для лёгкой/средней брони: снижает немагический колющий и рубящий урон на 1 (не стакается с чертой «Мастер тяжёлых доспехов»).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t1_silvering",
    stationId: "workshop",
    tier: 1,
    name: "Посеребрение оружия / 10 стрел",
    icon: "icons/svg/daze.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 50,
    materials: { iron_steel: 1 },
    craftMeta: "2 часа • Инструменты кузнеца",
    effect: "Оружие или 10 боеприпасов преодолевают сопротивление к немагическому урону у ликантропов, нежити и тварей Драккенхейма.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t2_weapon_p1",
    stationId: "workshop",
    tier: 2,
    name: "Мастерское оружие (+1)",
    icon: "icons/svg/sword.svg",
    itemType: "weapon",
    qtyProduced: 1,
    gold: 150,
    materials: { iron_steel: 4, delerium_shard: 1, trophy_common: 1 },
    craftMeta: "1 день • Кузня Т2",
    effect: "Превращает выбранное оружие в магическое оружие +1 к броскам атаки и урона.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t2_armor_p1",
    stationId: "workshop",
    tier: 2,
    name: "Мастерский доспех или щит (+1)",
    icon: "icons/svg/shield.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 200,
    materials: { iron_steel: 5, leather_cloth: 2, delerium_shard: 1 },
    craftMeta: "2 дня • Кузня Т2",
    effect: "Улучшает выбранный доспех или щит до магического +1 КД.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t2_delerium_arrows",
    stationId: "workshop",
    tier: 2,
    name: "Стрелы с делериумным напылением (10 шт.)",
    icon: "icons/svg/lightning.svg",
    itemType: "consumable",
    qtyProduced: 10,
    gold: 40,
    materials: { timber: 1, iron_steel: 1, delerium_dust: 2 },
    craftMeta: "2 часа • Кузня Т2",
    effect: "Магические боеприпасы: при попадании наносят дополнительно +1d4 урона силовым полем.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t2_chitin_plates",
    stationId: "workshop",
    tier: 2,
    name: "Хитиновые накладки (из трофеев)",
    icon: "icons/svg/bones.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 100,
    materials: { trophy_rare: 2, leather_cloth: 2 },
    craftMeta: "1 день • Инструменты кузнеца/кожевника",
    effect: "Апгрейд брони: даёт сопротивление к 1 типу урона (кислота или яд — по виду монстра) на 1 минуту, 1 раз за короткий отдых.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t3_delerium_blade_p2",
    stationId: "workshop",
    tier: 3,
    name: "Клинок с вкованным делериумом (+2)",
    icon: "icons/svg/sword.svg",
    itemType: "weapon",
    qtyProduced: 1,
    gold: 600,
    materials: { meteoric_iron: 3, delerium_crystal: 1, trophy_rare: 1 },
    craftMeta: "3 дня • Руническая кузня Т3",
    effect: "Магическое оружие +2; дополнительно +1d6 некротического или силового урона (при крите цель совершает спасбросок Телосложения СЛ 15 или ослаблена).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t3_meteoric_armor_p2",
    stationId: "workshop",
    tier: 3,
    name: "Метеоритный доспех (+2)",
    icon: "icons/svg/shield.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 800,
    materials: { meteoric_iron: 4, lead_sheets: 2, delerium_crystal: 1 },
    craftMeta: "4 дня • Руническая кузня Т3",
    effect: "Магический доспех +2 КД; даёт Преимущество на спасброски против эффектов Дымки и Контаминации от атак.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "ws_t3_boss_artifact",
    stationId: "workshop",
    tier: 3,
    name: "Оружие / Броня из Сердца Чудовища (Именной крафт)",
    icon: "icons/svg/skull.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 1000,
    materials: { meteoric_iron: 2, trophy_epic: 1, delerium_crystal: 1 },
    craftMeta: "5 дней • Эндгейм-ковка (согласуется с ГМом)",
    effect: "Шаблон для создания уникального именного предмета +2/+3 с особой способностью поверженного босса (настраивается ГМом).",
    requiresBlueprint: true,
    blueprintUnlocked: false,
    linkedItemUuid: ""
  },

  // -------------------- 2. АЛХИМИЧЕСКИЙ СТОЛ --------------------
  {
    id: "al_t1_healing_potion",
    stationId: "alchemy",
    tier: 1,
    name: "Обычное зелье лечения (2d4+2)",
    icon: "icons/svg/heal.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 15,
    materials: { herbs: 2, spirits_oil: 1, glass_mech: 1 },
    craftMeta: "2 часа • Инструменты алхимика",
    effect: "Стандартное зелье лечения 2d4+2 (хоумбрю: Бонусным действием — бросок, полным Действием — максимум 10 ХП).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t1_smoke_bomb",
    stationId: "alchemy",
    tier: 1,
    name: "Дымовая шашка эвакуации",
    icon: "icons/svg/fog.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 10,
    materials: { spirits_oil: 1, leather_cloth: 1, glass_mech: 1 },
    craftMeta: "1 час • Алхимический стол Т1",
    effect: "Бросок на 30 фт: создаёт сферу густого дыма радиусом 15 фт на 1 минуту (сильно заслонённая местность — прикрытие при отходе).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t1_alchemist_fire",
    stationId: "alchemy",
    tier: 1,
    name: "Алхимический огонь",
    icon: "icons/svg/fire.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 15,
    materials: { spirits_oil: 2, glass_mech: 1 },
    craftMeta: "2 часа • Алхимический стол Т1",
    effect: "Метательная колба: при попадании поджигает цель (1d4 урона огнём в начале каждого хода цели до тушения).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t1_weapon_oil",
    stationId: "alchemy",
    tier: 1,
    name: "Оружейное масло (Зажигательное / Серебряная паста)",
    icon: "icons/svg/acid.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 15,
    materials: { spirits_oil: 1, trophy_common: 1 },
    craftMeta: "1 час • Алхимический стол Т1",
    effect: "Наносится на 1 оружие или 5 стрел: даёт +1d4 дополнительного урона (огнём или кислотой) на 1 минуту.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t2_greater_healing",
    stationId: "alchemy",
    tier: 2,
    name: "Большое зелье лечения (4d4+4)",
    icon: "icons/svg/heal.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 50,
    materials: { herbs: 3, spirits_oil: 1, trophy_common: 1, glass_mech: 1 },
    craftMeta: "4 часа • Перегонный куб Т2",
    effect: "Мощное зелье лечения 4d4+4 (до 20 ХП за полное Действие).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t2_haze_filter",
    stationId: "alchemy",
    tier: 2,
    name: "Мазь / Фильтр от Дымки",
    icon: "icons/svg/aura.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 40,
    materials: { herbs: 2, leather_cloth: 1, delerium_dust: 2, trophy_common: 1 },
    craftMeta: "3 часа • Перегонный куб Т2",
    effect: "Расходник на 1 вылазку: даёт Преимущество на 2 первых спасброска от Густой Дымки (или удваивает безопасное время до первого броска).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t2_combat_stim_basic",
    stationId: "alchemy",
    tier: 2,
    name: "Боевой стимулятор (Кустарный)",
    icon: "icons/svg/lightning.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 30,
    materials: { trophy_common: 1, delerium_dust: 2, spirits_oil: 1, glass_mech: 1 },
    craftMeta: "3 часа • Перегонный куб Т2",
    effect: "Боевой стимулятор (интегрируется с модулем зависимости — UUID задаётся в Настройках модуля ГМом).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: "",
    settingUuidKey: "stimBasicUuid"
  },
  {
    id: "al_t2_mutagen_poison",
    stationId: "alchemy",
    tier: 2,
    name: "Мутагенный яд на клинок",
    icon: "icons/svg/poison.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 35,
    materials: { trophy_common: 2, spirits_oil: 1 },
    craftMeta: "2 часа • Перегонный куб Т2",
    effect: "Хватает на 3 попадания оружием: каждое наносит доп. +2d6 урона ядом (спасбросок Телосложения СЛ 14 на половину).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t2_flashbang",
    stationId: "alchemy",
    tier: 2,
    name: "Светошумовая колба",
    icon: "icons/svg/sun.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 40,
    materials: { delerium_dust: 2, glass_mech: 1, spirits_oil: 1 },
    craftMeta: "2 часа • Перегонный куб Т2",
    effect: "Взрыв в радиусе 15 фт: спасбросок Телосложения СЛ 14 или состояния Ослеплён и Оглох до конца следующего хода.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t3_aqua_expurgo",
    stationId: "alchemy",
    tier: 3,
    name: "Вода Очищения (Aqua Expurgo)",
    icon: "icons/svg/aura.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 150,
    materials: { eldritch_lily: 1, trophy_rare: 1, spirits_oil: 2 },
    craftMeta: "1 день • Октариновая лаборатория Т3",
    effect: "На 6 часов полностью защищает от получения новых уровней Контаминации от Дымки и атак монстров (эликсир для глубоких рейдов в Кратер и Замок).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t3_bottled_comet",
    stationId: "alchemy",
    tier: 3,
    name: "Комета в бутылке (Bottled Comet)",
    icon: "icons/svg/explosion.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 250,
    materials: { delerium_shard: 1, glass_mech: 2, trophy_rare: 1 },
    craftMeta: "1 день • Октариновая лаборатория Т3",
    effect: "Разрушительная граната (аналог Огненного шара силовым/некротическим уроном + вспышка делериума).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t3_superior_healing",
    stationId: "alchemy",
    tier: 3,
    name: "Превосходное зелье лечения (8d4+8)",
    icon: "icons/svg/heal.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 200,
    materials: { herbs: 4, trophy_rare: 1, spirits_oil: 2 },
    craftMeta: "6 часов • Октариновая лаборатория Т3",
    effect: "Превосходное зелье лечения 8d4+8 (до 40 ХП за полное Действие).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "al_t3_combat_stim_pure",
    stationId: "alchemy",
    tier: 3,
    name: "Чистый боевой стимулятор",
    icon: "icons/svg/lightning.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 150,
    materials: { trophy_rare: 1, eldritch_lily: 1, delerium_shard: 1 },
    craftMeta: "1 день • Октариновая лаборатория Т3",
    effect: "Улучшенная очищенная версия боевого стимулятора (повышенная эффективность и сниженный риск зависимости; UUID настраивается ГМом).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: "",
    settingUuidKey: "stimPureUuid"
  },

  // -------------------- 3. МЕДБЛОК --------------------
  {
    id: "med_t1_field_bandage",
    stationId: "medbay",
    tier: 1,
    name: "Полевой перевязочный пакет (3 заряда)",
    icon: "icons/svg/heal.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 10,
    materials: { leather_cloth: 2, spirits_oil: 1 },
    craftMeta: "1 час • Перевязочная Т1",
    effect: "Расходник (3 заряда) для хоумбрю «Аптечка для передышки»: позволяет тратить больше Костей Хитов на 30-минутном Коротком отдыхе.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "med_t1_poultice",
    stationId: "medbay",
    tier: 1,
    name: "Антисептическая припарка",
    icon: "icons/svg/regen.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 10,
    materials: { herbs: 2, leather_cloth: 1 },
    craftMeta: "1 час • Перевязочная Т1",
    effect: "При использовании на Коротком отдыхе добавляет +1d4 к каждой потраченной Кости Хитов.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "med_t1_smelling_salts",
    stationId: "medbay",
    tier: 1,
    name: "Бодрящие соли (Нашатырь)",
    icon: "icons/svg/daze.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 10,
    materials: { herbs: 1, glass_mech: 1 },
    craftMeta: "1 час • Перевязочная Т1",
    effect: "Действием стабилизирует союзника на 0 ХП и снимает состояние Оглушён или Очарован (одноразовое).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "med_t2_autoinjector",
    stationId: "medbay",
    tier: 2,
    name: "Полевой автоинъектор",
    icon: "icons/svg/clockwork.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 40,
    materials: { glass_mech: 2, iron_steel: 1 },
    craftMeta: "4 часа • Медблок Т2",
    effect: "Многоразовый корпус (заряжается любым зельем или стимулятором): позволяет вколоть содержимое себе или союзнику в 5 фт Бонусным действием.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "med_t2_emergency_detox",
    stationId: "medbay",
    tier: 2,
    name: "Экстренная детокс-сыворотка",
    icon: "icons/svg/acid.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 60,
    materials: { herbs: 2, trophy_common: 1, delerium_dust: 2 },
    craftMeta: "4 часа • Детокс-ванна Т2",
    effect: "Снимает 1 уровень Контаминации прямо посреди рейда, но накладывает 1 уровень Истощения.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "med_t2_stabilizer",
    stationId: "medbay",
    tier: 2,
    name: "Стабилизатор зависимости",
    icon: "icons/svg/regen.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 35,
    materials: { herbs: 2, spirits_oil: 1, glass_mech: 1 },
    craftMeta: "2 часа • Медблок Т2",
    effect: "Подавляет штрафы ломки от боевых стимуляторов на 24 часа (UUID антидота привязывается ГМом в Настройках модуля).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: "",
    settingUuidKey: "stimAntidoteUuid"
  },
  {
    id: "med_t3_second_wind_ampoule",
    stationId: "medbay",
    tier: 3,
    name: "Ампула «Второе дыхание»",
    icon: "icons/svg/angel.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 250,
    materials: { eldritch_lily: 1, trophy_rare: 1, spirits_oil: 2 },
    craftMeta: "1 день • Очистительная камера Т3",
    effect: "Вкалывается заранее (действует 8 часов): первый раз при падении в 0 ХП вы остаётесь в 1 ХП и НЕ получаете уровень Истощения или травму.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "med_t3_deep_cleanse",
    stationId: "medbay",
    tier: 3,
    name: "Сыворотка глубокой очистки",
    icon: "icons/svg/aura.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 300,
    materials: { eldritch_lily: 2, delerium_shard: 1, herbs: 2 },
    craftMeta: "1 день • Очистительная камера Т3",
    effect: "Снимает до 2 уровней Контаминации и временно подавляет 1 мутацию в полевых условиях.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "med_t3_regen_paste",
    stationId: "medbay",
    tier: 3,
    name: "Регенерационная паста",
    icon: "icons/svg/heal.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 350,
    materials: { trophy_epic: 1, herbs: 3, spirits_oil: 1 },
    craftMeta: "2 дня • Очистительная камера Т3",
    effect: "Восстанавливает тяжёлое увечье или отрубленную конечность (от двойного крита) за 1 Длинный отдых без заклинания 7-го круга.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },

  // -------------------- 4. ПОЛЕВАЯ КУХНЯ И ПОГРЕБ --------------------
  {
    id: "kit_t1_stew",
    stationId: "kitchen",
    tier: 1,
    name: "Сытная похлёбка на отряд",
    icon: "icons/svg/barrel.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 0,
    materials: { provisions: 2, herbs: 1 },
    craftMeta: "1 час • Очаг Т1",
    effect: "Бафф на рейд: каждый член отряда получает +5 временных ХП.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "kit_t1_rations",
    stationId: "kitchen",
    tier: 1,
    name: "Сухпаёк сталкера (4 порции)",
    icon: "icons/svg/item-bag.svg",
    itemType: "consumable",
    qtyProduced: 4,
    gold: 0,
    materials: { provisions: 1, leather_cloth: 1 },
    craftMeta: "1 час • Сушилка Т1",
    effect: "4 герметичных пайка, которые не портятся и не заражаются в Дымке.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "kit_t1_road_brew",
    stationId: "kitchen",
    tier: 1,
    name: "Крепкий дорожный отвар (2 фляги)",
    icon: "icons/svg/regen.svg",
    itemType: "consumable",
    qtyProduced: 2,
    gold: 0,
    materials: { herbs: 1, spirits_oil: 1 },
    craftMeta: "1 час • Очаг Т1",
    effect: "При употреблении на Коротком отдыхе снимает 1 уровень Истощения (не чаще 1 раза в день).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "kit_t2_smoked_roast",
    stationId: "kitchen",
    tier: 2,
    name: "Копчёное жаркое со специями",
    icon: "icons/svg/fire.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 0,
    materials: { provisions: 3, trophy_common: 1 },
    craftMeta: "2 часа • Коптильня Т2",
    effect: "Бафф на рейд: каждый участник вылазки получает +10 временных ХП.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "kit_t2_cleansing_broth",
    stationId: "kitchen",
    tier: 2,
    name: "Очищающий травяной бульон",
    icon: "icons/svg/heal.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 0,
    materials: { provisions: 2, herbs: 2, spirits_oil: 1 },
    craftMeta: "2 часа • Кухня Т2",
    effect: "Бафф на рейд: каждый участник получает 1 бесплатный переброс спасброска против Дымки, Контаминации или Истощения.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "kit_t2_tonic_infusion",
    stationId: "kitchen",
    tier: 2,
    name: "Тонизирующий настой",
    icon: "icons/svg/wing.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 0,
    materials: { herbs: 2, provisions: 1 },
    craftMeta: "1 час • Кухня Т2",
    effect: "Даёт +5 фт к скорости и иммунитет к усталости от форсированного марша на 8 часов.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "kit_t3_hunters_feast",
    stationId: "kitchen",
    tier: 3,
    name: "Пир охотников на чудовищ",
    icon: "icons/svg/sun.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 0,
    materials: { provisions: 4, herbs: 2, trophy_rare: 1 },
    craftMeta: "3 часа • Кухня шефа-алхимика Т3",
    effect: "Бафф на рейд: каждый участник получает +15 временных ХП И 1 бесплатный переброс спасброска от Дымки/Контаминации.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "kit_t3_spiced_elixir",
    stationId: "kitchen",
    tier: 3,
    name: "Пряный эликсир бодрости",
    icon: "icons/svg/lightning.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 0,
    materials: { provisions: 2, eldritch_lily: 1, spirits_oil: 1 },
    craftMeta: "2 часа • Кухня шефа-алхимика Т3",
    effect: "В рейде позволяет Бонусным действием немедленно потратить 1 Кость Хитов на лечение.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "kit_t3_courage_feast",
    stationId: "kitchen",
    tier: 3,
    name: "Пир мужества",
    icon: "icons/svg/aura.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 0,
    materials: { provisions: 3, spirits_oil: 2, trophy_rare: 1 },
    craftMeta: "3 часа • Кухня шефа-алхимика Т3",
    effect: "Бафф на рейд: вся группа получает Преимущество на спасброски от Испуга и Безумия на весь рейд.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },

  // -------------------- 5. СВИНЦОВЫЙ СХРОН --------------------
  {
    id: "vlt_t1_scroll_tube",
    stationId: "vault",
    tier: 1,
    name: "Герметичный тубус",
    icon: "icons/svg/book.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 5,
    materials: { leather_cloth: 1, timber: 1 },
    craftMeta: "1 час • Схрон Т1",
    effect: "Защищает свитки, карты и бумаги от воды, кислоты и делериумной жижи.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "vlt_t1_quick_pouch",
    stationId: "vault",
    tier: 1,
    name: "Подсумок быстрого доступа",
    icon: "icons/svg/item-bag.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 20,
    materials: { leather_cloth: 2, iron_steel: 1 },
    craftMeta: "2 часа • Схрон Т1",
    effect: "Удобный мини-контейнер на пояс: позволяет держать 2 мелких расходника (зелья/бинты) под рукой.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "vlt_t1_cache_box",
    stationId: "vault",
    tier: 1,
    name: "Укреплённый ящик для закладки",
    icon: "icons/svg/chest.svg",
    itemType: "loot",
    qtyProduced: 1,
    gold: 15,
    materials: { timber: 2, iron_steel: 1 },
    craftMeta: "2 часа • Схрон Т1",
    effect: "Прочный ящик, который можно спрятать в руинах как временный тайник для сброса лишнего лута.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "vlt_t2_small_lead_case",
    stationId: "vault",
    tier: 2,
    name: "Малый свинцовый кейс",
    icon: "icons/svg/chest.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 40,
    materials: { lead_sheets: 2, leather_cloth: 1, iron_steel: 1 },
    craftMeta: "4 часа • Свинцовый сейф Т2",
    effect: "Позволяет переносить в рюкзаке до 3 осколков делериума без риска фонового заражения.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "vlt_t2_large_lead_container",
    stationId: "vault",
    tier: 2,
    name: "Большой свинцовый контейнер",
    icon: "icons/svg/tower.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 80,
    materials: { lead_sheets: 4, iron_steel: 2 },
    craftMeta: "6 часов • Свинцовый сейф Т2",
    effect: "Позволяет безопасно выносить 1 крупный кристалл делериума (1000 зм) без ежечасных спасбросков от Контаминации.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "vlt_t2_smuggler_stash",
    stationId: "vault",
    tier: 2,
    name: "Контрабандный тайник с двойным дном",
    icon: "icons/svg/padlock.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 75,
    materials: { leather_cloth: 2, lead_sheets: 2, glass_mech: 1 },
    craftMeta: "4 часа • Свинцовый сейф Т2",
    effect: "Даёт Преимущество на проверки сокрытия лута и делериума при досмотре патрулями на воротах.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "vlt_t3_geode_case",
    stationId: "vault",
    tier: 3,
    name: "Кейс для Жеоды",
    icon: "icons/svg/chest.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 300,
    materials: { lead_sheets: 4, meteoric_iron: 2, delerium_shard: 1 },
    craftMeta: "2 дня • Руническое хранилище Т3",
    effect: "Единственный надёжный способ вынести делериумную Жеоду из Кратера без смертельного излучения.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "vlt_t3_runic_bag",
    stationId: "vault",
    tier: 3,
    name: "Рунический мешок-невидимка",
    icon: "icons/svg/item-bag.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 400,
    materials: { leather_cloth: 3, lead_sheets: 2, delerium_crystal: 1 },
    craftMeta: "2 дня • Руническое хранилище Т3",
    effect: "Экранирует содержимое от заклинания «Обнаружение магии», магического поиска и обыска.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "vlt_t3_lead_canopy",
    stationId: "vault",
    tier: 3,
    name: "Складной свинцовый полог",
    icon: "icons/svg/tent.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 250,
    materials: { lead_sheets: 4, leather_cloth: 3, delerium_shard: 1 },
    craftMeta: "1 день • Руническое хранилище Т3",
    effect: "Мобильное укрытие: в обычной Дымке защищает отряд от случайных аномалий во время Короткого отдыха.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },

  // -------------------- 6. КАРТОГРАФИЧЕСКИЙ СТОЛ --------------------
  {
    id: "crt_t1_chalk_thread",
    stationId: "cartography",
    tier: 1,
    name: "Набор меток, мела и нити",
    icon: "icons/svg/direction.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 5,
    materials: { stone_mortar: 1, leather_cloth: 1 },
    craftMeta: "30 минут • Картография Т1",
    effect: "Исключает риск заблудиться на обратном пути из уже пройденного подземелья или квартала руин.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "crt_t1_signal_whistle",
    stationId: "cartography",
    tier: 1,
    name: "Сигнальный свисток и цветные дымы",
    icon: "icons/svg/sound.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 15,
    materials: { iron_steel: 1, spirits_oil: 1 },
    craftMeta: "1 час • Картография Т1",
    effect: "Позволяет держать связь между разделёнными бойцами в тумане Дымки на дистанции до 300 фт.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "crt_t1_district_plan",
    stationId: "cartography",
    tier: 1,
    name: "План-схема конкретного района",
    icon: "icons/svg/book.svg",
    itemType: "loot",
    qtyProduced: 1,
    gold: 25,
    materials: { leather_cloth: 1, spirits_oil: 1 },
    craftMeta: "2 часа • Требуется 1 визит в район",
    effect: "После одного визита в район позволяет начертить схему: +2 к проверкам поиска делериума и укрытий в этом районе.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "crt_t2_scout_lenses",
    stationId: "cartography",
    tier: 2,
    name: "Линзы разведчика",
    icon: "icons/svg/eye.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 60,
    materials: { glass_mech: 3, iron_steel: 1, delerium_dust: 1 },
    craftMeta: "4 часа • Архив лазов Т2",
    effect: "Увеличивает дальность видимости в Дымке на +30 фт (и на +15 фт в Густой Дымке).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "crt_t2_delerium_compass",
    stationId: "cartography",
    tier: 2,
    name: "Делериумный компас",
    icon: "icons/svg/compass.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 90,
    materials: { glass_mech: 2, delerium_shard: 1, iron_steel: 1 },
    craftMeta: "6 часов • Архив лазов Т2",
    effect: "Указывает направление к ближайшему крупному скоплению делериума в радиусе 500 фт (+3 к проверкам поиска залежей).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "crt_t2_sewer_map",
    stationId: "cartography",
    tier: 2,
    name: "Карта канализационных коллекторов",
    icon: "icons/svg/mystery-man.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 50,
    materials: { leather_cloth: 2 },
    craftMeta: "3 часа • Требуются данные разведки",
    effect: "Даёт одноразовый гарантированный безопасный обход патрулей на воротах при эвакуации с лутом.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "crt_t3_fob_kit",
    stationId: "cartography",
    tier: 3,
    name: "Комплект развёртывания Передового схрона (FOB)",
    icon: "icons/svg/tent.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 200,
    materials: { timber: 3, lead_sheets: 3, leather_cloth: 2 },
    craftMeta: "1 день • Оперативный штаб Т3",
    effect: "Позволяет обустроить скрытую перевалочную точку (FOB) внутри зачищенного здания во Внешнем городе.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "crt_t3_octarine_beacon",
    stationId: "cartography",
    tier: 3,
    name: "Октариновый маяк",
    icon: "icons/svg/light.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 350,
    materials: { glass_mech: 2, delerium_crystal: 1, meteoric_iron: 1 },
    craftMeta: "2 дня • Оперативный штаб Т3",
    effect: "На 10 минут рассеивает Густую Дымку в радиусе 20 фт (убирает помехи зрению и спасброски от тумана внутри зоны).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "crt_t3_inner_city_atlas",
    stationId: "cartography",
    tier: 3,
    name: "Атлас Внутреннего города",
    icon: "icons/svg/book.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 150,
    materials: { leather_cloth: 2, delerium_dust: 2 },
    craftMeta: "1 день • Оперативный штаб Т3",
    effect: "Даёт Преимущество на проверки навигации и поиска скрытых проходов во Внутреннем городе Драккенхейма.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },

  // -------------------- 7. ПЕРИМЕТР И ОБЕРЕГИ --------------------
  {
    id: "per_t1_caltrops",
    stationId: "perimeter",
    tier: 1,
    name: "Мешок с калтропами (шипами)",
    icon: "icons/svg/trap.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 10,
    materials: { iron_steel: 2, leather_cloth: 1 },
    craftMeta: "1 час • Периметр Т1",
    effect: "Перекрывает проход 5×5 фт при отступлении (спасбросок Ловкости СЛ 15 или скорость 0 и урон).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "per_t1_bell_tripwire",
    stationId: "perimeter",
    tier: 1,
    name: "Полевая растяжка с колокольчиком",
    icon: "icons/svg/sound.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 10,
    materials: { glass_mech: 1, leather_cloth: 1 },
    craftMeta: "30 минут • Периметр Т1",
    effect: "Защищает точку на Коротком отдыхе — враги не могут застать отряд врасплох.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "per_t1_door_wedge",
    stationId: "perimeter",
    tier: 1,
    name: "Усиленный дверной клин",
    icon: "icons/svg/padlock.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 10,
    materials: { timber: 1, iron_steel: 1 },
    craftMeta: "30 минут • Периметр Т1",
    effect: "Надёжно блокирует дверь: СЛ выбивания увеличивается на +5, а нападающие получают Помеху на проверку Силы.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "per_t2_bear_trap",
    stationId: "perimeter",
    tier: 2,
    name: "Зубчатый капкан",
    icon: "icons/svg/trap.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 40,
    materials: { iron_steel: 3, glass_mech: 1 },
    craftMeta: "3 часа • Периметр Т2",
    effect: "Спасбросок Ловкости СЛ 15, иначе 2d6 колющего урона и состояние Схвачен (идеально для засады на преследователей).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "per_t2_frag_tripwire",
    stationId: "perimeter",
    tier: 2,
    name: "Осколочная растяжка",
    icon: "icons/svg/explosion.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 55,
    materials: { iron_steel: 2, spirits_oil: 1, glass_mech: 1 },
    craftMeta: "3 часа • Периметр Т2",
    effect: "При срабатывании наносит 3d6 колющего урона в радиусе 10 фт (спасбросок Ловкости СЛ 14 на половину).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "per_t2_chalk_circle",
    stationId: "perimeter",
    tier: 2,
    name: "Освящённый меловой круг",
    icon: "icons/svg/holy-shield.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 35,
    materials: { stone_mortar: 1, herbs: 2, delerium_dust: 1 },
    craftMeta: "2 часа • Периметр Т2",
    effect: "На 1 час маскирует отряд во время Короткого отдыха в руинах от мелкой нежити и мутировавших зверей.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "per_t3_alarm_lock_rune",
    stationId: "perimeter",
    tier: 3,
    name: "Переносная руна тревоги и запора",
    icon: "icons/svg/padlock.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 100,
    materials: { glass_mech: 1, delerium_shard: 1 },
    craftMeta: "4 часа • Обережный контур Т3",
    effect: "Одноразовый талисман, мгновенно накладывающий «Волшебный замок» и «Сигнал тревоги» без траты ячеек заклинаний.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "per_t3_anti_scry_amulet",
    stationId: "perimeter",
    tier: 3,
    name: "Амулет-экранировщик от слежки",
    icon: "icons/svg/eye.svg",
    itemType: "equipment",
    qtyProduced: 1,
    gold: 250,
    materials: { lead_sheets: 2, meteoric_iron: 1, delerium_shard: 1 },
    craftMeta: "1 день • Обережный контур Т3",
    effect: "Даёт 1 носителю полную защиту от заклинания «Наблюдение (Scrying)» на 7 дней.",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  },
  {
    id: "per_t3_delerium_mine",
    stationId: "perimeter",
    tier: 3,
    name: "Делериумная мина",
    icon: "icons/svg/explosion.svg",
    itemType: "consumable",
    qtyProduced: 1,
    gold: 180,
    materials: { iron_steel: 2, delerium_shard: 1, glass_mech: 1 },
    craftMeta: "6 часов • Обережный контур Т3",
    effect: "Мощная мина нажимного или растяжного действия: 4d8 урона силовым полем в радиусе 15 фт (спасбросок Ловкости СЛ 16 на половину).",
    requiresBlueprint: false,
    blueprintUnlocked: true,
    linkedItemUuid: ""
  }
];

export function createDefaultState() {
  const materials = {};
  for (const m of DEFAULT_MATERIALS) {
    materials[m.id] = 0;
  }

  const stations = {};
  for (const sid of STATION_ORDER) {
    stations[sid] = {
      tier: 0,
      specialUnlocked: { 1: false, 2: false, 3: false }
    };
  }

  return {
    schemaVersion: 2,
    baseName: "Заброшенный дом на окраине Эмбервуда",
    treasuryGp: 0,
    appearance: {
      baseBackdrop: "",
      stashBackdrop: "",
      backdropDim: DEFAULT_APPEARANCE.backdropDim
    },
    stationOverrides: {},
    materials,
    materialOverrides: {},
    customMaterials: [],
    stations,
    recipes: JSON.parse(JSON.stringify(DEFAULT_RECIPES)),
    stashItems: [],
    bestiary: [
      {
        id: "sample_ratling",
        name: "Крысолюд-налётчик (пример)",
        vulnerabilities: "Боится огня и света в узких коридорах; слабая воля",
        trophy: "Обычный трофей (ядовитые железы, сухожилия)",
        notes: "Передвигаются стаями по канализации и подвалам Внешнего города."
      }
    ],
    routes: [
      {
        id: "sample_emberwood",
        name: "Восточный тракт к Эмбервуду",
        status: "safe",
        patrols: "Дозоры Капюшонов-Фонарей на рассвете",
        notes: "Основная дорога эвакуации от ворот Внешнего города."
      }
    ],
    activityLog: []
  };
}
