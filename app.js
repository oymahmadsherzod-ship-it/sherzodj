(function () {
  const STORAGE_KEY = "appLanguage";
  const SUGGESTED = ["tg", "ru", "en"];
  const RTL = new Set(["ar", "he", "fa", "ur", "ps", "sd", "ug", "yi", "dv", "ckb", "prs", "bal"]);
  const ALIASES = {
    tg: ["тоҷикӣ", "точики", "таджикский", "tajik"],
    ru: ["русӣ", "русский", "russian"],
    en: ["англисӣ", "англиси", "английский", "english"],
    zh: ["хитоӣ", "хитой", "хито", "китайский", "chinese", "中文"],
    de: ["олмонӣ", "олмони", "немецкий", "german", "deutsch"],
    fr: ["фаронсавӣ", "фаронсави", "французский", "french", "français"],
    es: ["испанӣ", "испани", "испанский", "spanish", "español"],
    ar: ["арабӣ", "арабский", "arabic"],
    fa: ["форсӣ", "персидский", "persian", "farsi"],
    uz: ["ӯзбекӣ", "узбекский", "uzbek"],
    kk: ["қазоқӣ", "казахский", "kazakh"],
    ky: ["қирғизӣ", "киргизский", "kyrgyz"],
    tr: ["туркӣ", "турецкий", "turkish"],
    uk: ["украинӣ", "украинский", "ukrainian"]
  };

  const STRINGS = {
    tg: {
      title: "Танзимоти забон",
      lead: "Забони барномаро аз {n} забон интихоб кунед",
      heading: "{n} забон",
      search: "Ҷустуҷӯ",
      searchPlaceholder: "Ҷустуҷӯи забон ё код...",
      selectedKicker: "Забони интихобшуда",
      selectedDetail: "{name} — Забони асосии барнома",
      all: "Ҳама",
      asia: "Осиё",
      europe: "Аврупо",
      americas: "Амрико",
      africa: "Африқо",
      oceania: "Уқёнусия",
      other: "Дигар",
      regions: "Минтақа",
      continue: "Захира кардан",
      empty: "Ягон забон ёфт нашуд. Луғат ё минтақаро тағйир диҳед.",
      saved: "Забони барнома нигоҳ дошта шуд: {name}",
      saveError: "Забон нигоҳ дошта нашуд. Бори дигар кӯшиш кунед.",
      pageTitle: "Танзимоти забон"
    },
    ru: {
      title: "Настройки языка",
      lead: "Выберите язык приложения из {n} языков",
      heading: "{n} языков",
      search: "Поиск",
      searchPlaceholder: "Поиск языка или кода...",
      selectedKicker: "Выбранный язык",
      selectedDetail: "{name} — основной язык приложения",
      all: "Все",
      asia: "Азия",
      europe: "Европа",
      americas: "Америка",
      africa: "Африка",
      oceania: "Океания",
      other: "Другие",
      regions: "Регион",
      continue: "Сохранить",
      empty: "Язык не найден. Измените запрос или регион.",
      saved: "Язык приложения сохранён: {name}",
      saveError: "Язык не сохранился. Попробуйте ещё раз.",
      pageTitle: "Настройки языка"
    },
    en: {
      title: "Language settings",
      lead: "Choose the app language from {n} languages",
      heading: "{n} languages",
      search: "Search",
      searchPlaceholder: "Search language or code...",
      selectedKicker: "Selected language",
      selectedDetail: "{name} — main app language",
      all: "All",
      asia: "Asia",
      europe: "Europe",
      americas: "Americas",
      africa: "Africa",
      oceania: "Oceania",
      other: "Other",
      regions: "Region",
      continue: "Save",
      empty: "No language found. Change the search or region.",
      saved: "App language saved: {name}",
      saveError: "The language was not saved. Try again.",
      pageTitle: "Language settings"
    },
    de: {
      title: "Spracheinstellungen",
      lead: "Wählen Sie die App-Sprache aus {n} Sprachen",
      heading: "{n} Sprachen",
      search: "Suche",
      searchPlaceholder: "Sprache oder Code suchen...",
      selectedKicker: "Gewählte Sprache",
      selectedDetail: "{name} — Hauptsprache der App",
      all: "Alle",
      asia: "Asien",
      europe: "Europa",
      americas: "Amerika",
      africa: "Afrika",
      oceania: "Ozeanien",
      other: "Andere",
      regions: "Region",
      continue: "Speichern",
      empty: "Keine Sprache gefunden. Suche oder Region ändern.",
      saved: "App-Sprache gespeichert: {name}",
      pageTitle: "Spracheinstellungen"
    },
    fr: {
      title: "Réglages de langue",
      lead: "Choisissez la langue de l’application parmi {n} langues",
      heading: "{n} langues",
      search: "Recherche",
      searchPlaceholder: "Rechercher une langue ou un code...",
      selectedKicker: "Langue choisie",
      selectedDetail: "{name} — langue principale de l’application",
      all: "Toutes",
      asia: "Asie",
      europe: "Europe",
      americas: "Amériques",
      africa: "Afrique",
      oceania: "Océanie",
      other: "Autres",
      regions: "Région",
      continue: "Enregistrer",
      empty: "Aucune langue trouvée. Changez la recherche ou la région.",
      saved: "Langue de l’application enregistrée : {name}",
      pageTitle: "Réglages de langue"
    },
    es: {
      title: "Ajustes de idioma",
      lead: "Elige el idioma de la aplicación entre {n} idiomas",
      heading: "{n} idiomas",
      search: "Buscar",
      searchPlaceholder: "Buscar idioma o código...",
      selectedKicker: "Idioma elegido",
      selectedDetail: "{name} — idioma principal de la aplicación",
      all: "Todos",
      asia: "Asia",
      europe: "Europa",
      americas: "América",
      africa: "África",
      oceania: "Oceanía",
      other: "Otros",
      regions: "Región",
      continue: "Guardar",
      empty: "No se encontró el idioma. Cambia la búsqueda o la región.",
      saved: "Idioma de la aplicación guardado: {name}",
      pageTitle: "Ajustes de idioma"
    },
    zh: {
      title: "语言设置",
      lead: "从 {n} 种语言中选择应用语言",
      heading: "{n} 种语言",
      search: "搜索",
      searchPlaceholder: "搜索语言或代码...",
      selectedKicker: "已选语言",
      selectedDetail: "{name} — 应用主语言",
      all: "全部",
      asia: "亚洲",
      europe: "欧洲",
      americas: "美洲",
      africa: "非洲",
      oceania: "大洋洲",
      other: "其他",
      regions: "地区",
      continue: "保存",
      empty: "未找到语言。请更改搜索或地区。",
      saved: "应用语言已保存：{name}",
      pageTitle: "语言设置"
    },
    ar: {
      title: "إعدادات اللغة",
      lead: "اختر لغة التطبيق من بين {n} لغة",
      heading: "{n} لغة",
      search: "بحث",
      searchPlaceholder: "ابحث عن لغة أو رمز...",
      selectedKicker: "اللغة المحددة",
      selectedDetail: "{name} — اللغة الأساسية للتطبيق",
      all: "الكل",
      asia: "آسيا",
      europe: "أوروبا",
      americas: "الأمريكتان",
      africa: "أفريقيا",
      oceania: "أوقيانوسيا",
      other: "أخرى",
      regions: "المنطقة",
      continue: "حفظ",
      empty: "لم يتم العثور على لغة. غيّر البحث أو المنطقة.",
      saved: "تم حفظ لغة التطبيق: {name}",
      pageTitle: "إعدادات اللغة"
    },
    fa: {
      title: "تنظیمات زبان",
      lead: "زبان برنامه را از میان {n} زبان انتخاب کنید",
      heading: "{n} زبان",
      search: "جستجو",
      searchPlaceholder: "جستجوی زبان یا کد...",
      selectedKicker: "زبان انتخاب‌شده",
      selectedDetail: "{name} — زبان اصلی برنامه",
      all: "همه",
      asia: "آسیا",
      europe: "اروپا",
      americas: "آمریکا",
      africa: "آفریقا",
      oceania: "اقیانوسیه",
      other: "دیگر",
      regions: "منطقه",
      continue: "ذخیره",
      empty: "زبانی پیدا نشد. جستجو یا منطقه را تغییر دهید.",
      saved: "زبان برنامه ذخیره شد: {name}",
      pageTitle: "تنظیمات زبان"
    },
    uz: {
      title: "Til sozlamalari",
      lead: "Ilova tilini {n} tildan tanlang",
      heading: "{n} til",
      search: "Qidiruv",
      searchPlaceholder: "Til yoki kodni qidiring...",
      selectedKicker: "Tanlangan til",
      selectedDetail: "{name} — ilovaning asosiy tili",
      all: "Hammasi",
      asia: "Osiyo",
      europe: "Yevropa",
      americas: "Amerika",
      africa: "Afrika",
      oceania: "Okeaniya",
      other: "Boshqa",
      regions: "Mintaqa",
      continue: "Saqlash",
      empty: "Til topilmadi. Qidiruv yoki mintaqani o‘zgartiring.",
      saved: "Ilova tili saqlandi: {name}",
      pageTitle: "Til sozlamalari"
    },
    tr: {
      title: "Dil ayarları",
      lead: "Uygulama dilini {n} dil arasından seçin",
      heading: "{n} dil",
      search: "Ara",
      searchPlaceholder: "Dil veya kod ara...",
      selectedKicker: "Seçilen dil",
      selectedDetail: "{name} — uygulamanın ana dili",
      all: "Tümü",
      asia: "Asya",
      europe: "Avrupa",
      americas: "Amerika",
      africa: "Afrika",
      oceania: "Okyanusya",
      other: "Diğer",
      regions: "Bölge",
      continue: "Kaydet",
      empty: "Dil bulunamadı. Aramayı veya bölgeyi değiştirin.",
      saved: "Uygulama dili kaydedildi: {name}",
      pageTitle: "Dil ayarları"
    },
    uk: {
      title: "Налаштування мови",
      lead: "Виберіть мову застосунку з {n} мов",
      heading: "{n} мов",
      search: "Пошук",
      searchPlaceholder: "Пошук мови або коду...",
      selectedKicker: "Вибрана мова",
      selectedDetail: "{name} — основна мова застосунку",
      all: "Усі",
      asia: "Азія",
      europe: "Європа",
      americas: "Америка",
      africa: "Африка",
      oceania: "Океанія",
      other: "Інші",
      regions: "Регіон",
      continue: "Зберегти",
      empty: "Мову не знайдено. Змініть пошук або регіон.",
      saved: "Мову застосунку збережено: {name}",
      pageTitle: "Налаштування мови"
    }
  };

  const languages = (window.APP_LANGUAGES || []).slice();
  const metaByCode = window.APP_LANG_META || {};
  const byCode = new Map(languages.map((item) => [item.code, item]));

  languages.sort((a, b) => {
    const ai = SUGGESTED.indexOf(a.code);
    const bi = SUGGESTED.indexOf(b.code);
    if (ai !== -1 || bi !== -1) {
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    }
    return a.native.localeCompare(b.native, "en");
  });

  const titleEl = document.getElementById("page-title");
  const leadEl = document.getElementById("header-lead");
  const headingEl = document.getElementById("languages-heading");
  const searchLabel = document.getElementById("search-label");
  const searchInput = document.getElementById("language-search");
  const continueBtn = document.getElementById("continue-btn");
  const continueBtnDesktop = document.getElementById("continue-btn-desktop");
  const saveLabel = document.getElementById("save-label");
  const saveLabelDesktop = document.getElementById("save-label-desktop");
  const countBadge = document.getElementById("lang-count-badge");
  const statusLine = document.getElementById("status-line");
  const allList = document.getElementById("all-list");
  const emptyState = document.getElementById("empty-state");
  const activeKicker = document.getElementById("active-lang-heading");
  const activeName = document.getElementById("active-lang-name");
  const activeDetail = document.getElementById("active-lang-detail");
  const activeFlag = document.getElementById("active-flag-preview");
  const regionFilters = document.getElementById("region-filters");

  let uiCode = "tg";
  let selectedCode = "tg";
  let savedCode = readSavedLanguage();
  let activeRegion = "all";

  function readSavedLanguage() {
    try {
      return localStorage.getItem(STORAGE_KEY) || "";
    } catch (error) {
      return "";
    }
  }

  function writeSavedLanguage(code) {
    try {
      localStorage.setItem(STORAGE_KEY, code);
      return true;
    } catch (error) {
      return false;
    }
  }

  function t(code) {
    return STRINGS[code] || STRINGS.en;
  }

  function fill(template, values) {
    return template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
  }

  function languageName(item, code) {
    if (!item) return "";
    if (code === "en") return item.name;
    return item.native;
  }

  function metaFor(code) {
    return metaByCode[code] || { region: "other", iso: code.toUpperCase(), flag: ["solid", "#005C55", "#FFFFFF", "#005C55"] };
  }

  function flagSvg(code, large) {
    const meta = metaFor(code);
    const [pat, c1, c2, c3] = meta.flag;
    let shapes = "";
    if (pat === "h3") {
      shapes = `<rect width="36" height="8" y="0" fill="${c1}"/><rect width="36" height="8" y="8" fill="${c2}"/><rect width="36" height="8" y="16" fill="${c3}"/>`;
    } else if (pat === "h2") {
      shapes = `<rect width="36" height="12" y="0" fill="${c1}"/><rect width="36" height="12" y="12" fill="${c2}"/>`;
    } else if (pat === "v3") {
      shapes = `<rect width="12" height="24" x="0" fill="${c1}"/><rect width="12" height="24" x="12" fill="${c2}"/><rect width="12" height="24" x="24" fill="${c3}"/>`;
    } else if (pat === "v2") {
      shapes = `<rect width="18" height="24" x="0" fill="${c1}"/><rect width="18" height="24" x="18" fill="${c2}"/>`;
    } else if (pat === "vstripe") {
      shapes = `<rect width="36" height="24" fill="${c1}"/><rect width="10" height="24" x="0" fill="${c2}"/><circle cx="5" cy="12" r="2.2" fill="${c3}"/>`;
    } else if (pat === "cross") {
      shapes = `<rect width="36" height="24" fill="${c1}"/><rect width="36" height="5" y="9.5" fill="${c2}"/><rect width="5" height="24" x="11" fill="${c2}"/><rect width="36" height="2.5" y="10.75" fill="${c3}"/><rect width="2.5" height="24" x="12.25" fill="${c3}"/>`;
    } else if (pat === "canton") {
      shapes = `<rect width="36" height="24" fill="${c1}"/><rect width="36" height="4" y="4" fill="${c2}"/><rect width="36" height="4" y="12" fill="${c2}"/><rect width="36" height="4" y="20" fill="${c2}"/><rect width="16" height="13" x="0" y="0" fill="${c3}"/><circle cx="8" cy="6.5" r="2.5" fill="${c2}"/>`;
    } else if (pat === "circle") {
      shapes = `<rect width="36" height="24" fill="${c1}"/><circle cx="18" cy="12" r="6" fill="${c2}"/>`;
    } else if (pat === "diag") {
      shapes = `<rect width="36" height="24" fill="${c1}"/><polygon points="0,24 36,0 36,24" fill="${c3}"/><polygon points="0,20 30,0 36,0 36,4 6,24 0,24" fill="${c2}"/>`;
    } else {
      shapes = `<rect width="36" height="24" fill="${c1}"/><rect width="16" height="4" x="10" y="10" rx="2" fill="${c2}"/>`;
    }
    const tile = document.createElement("div");
    tile.className = large ? "flag-tile is-large" : "flag-tile";
    tile.innerHTML = `<svg viewBox="0 0 36 24" aria-hidden="true">${shapes}</svg><div class="flag-sheen"></div>`;
    return tile;
  }

  function applyChrome(code) {
    const copy = t(code);
    const total = String(languages.length);
    document.documentElement.lang = code;
    document.documentElement.dir = RTL.has(code) ? "rtl" : "ltr";
    document.title = copy.pageTitle;
    titleEl.textContent = copy.title;
    leadEl.textContent = fill(copy.lead, { n: total });
    headingEl.textContent = fill(copy.heading, { n: total });
    searchLabel.textContent = copy.search;
    searchInput.placeholder = copy.searchPlaceholder;
    searchInput.setAttribute("aria-label", copy.search);
    activeKicker.textContent = copy.selectedKicker;
    saveLabel.textContent = copy.continue;
    saveLabelDesktop.textContent = copy.continue;
    emptyState.textContent = copy.empty;
    regionFilters.setAttribute("aria-label", copy.regions);
    regionFilters.querySelectorAll(".region-chip").forEach((chip) => {
      const region = chip.dataset.region;
      chip.textContent = region === "all" ? copy.all : copy[region];
    });
  }

  function matches(item, query) {
    if (!query) return true;
    const meta = metaFor(item.code);
    const hay = [item.native, item.name, item.code, meta.iso]
      .concat(ALIASES[item.code] || [])
      .join(" ")
      .toLowerCase();
    return hay.includes(query);
  }

  function checkIcon(selected) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "check-icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    if (selected) {
      svg.innerHTML = '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.6L16.5 9"/>';
    } else {
      svg.innerHTML = '<circle cx="12" cy="12" r="9"/>';
    }
    return svg;
  }

  function rowOption(item) {
    const option = document.createElement("div");
    option.className = "lang-card";
    option.setAttribute("role", "option");
    option.tabIndex = -1;
    option.dataset.code = item.code;
    option.setAttribute("aria-selected", item.code === selectedCode ? "true" : "false");

    const main = document.createElement("div");
    main.className = "lang-main";
    main.appendChild(flagSvg(item.code, false));

    const text = document.createElement("div");
    text.className = "lang-text";
    const titleRow = document.createElement("div");
    titleRow.className = "lang-title-row";
    const native = document.createElement("p");
    const english = document.createElement("p");
    const code = document.createElement("span");
    native.className = "native";
    english.className = "english";
    code.className = "code";
    native.textContent = item.native;
    english.textContent = item.name;
    code.textContent = item.code.toUpperCase();
    titleRow.append(native, code);
    text.append(titleRow, english);
    main.appendChild(text);

    option.append(main, checkIcon(item.code === selectedCode));
    option.addEventListener("click", () => selectLanguage(item.code, option));
    return option;
  }

  function optionsIn(list) {
    return Array.from(list.querySelectorAll('[role="option"]'));
  }

  function focusOption(list, option) {
    optionsIn(list).forEach((item) => {
      item.tabIndex = item === option ? 0 : -1;
    });
    option.focus();
  }

  function moveOption(list, delta) {
    const options = optionsIn(list);
    if (!options.length) return;
    const current = options.findIndex((item) => item === document.activeElement);
    const nextIndex = current < 0 ? 0 : Math.max(0, Math.min(options.length - 1, current + delta));
    focusOption(list, options[nextIndex]);
  }

  function bindListKeyboard(list) {
    list.addEventListener("keydown", (event) => {
      const options = optionsIn(list);
      if (!options.length) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        moveOption(list, 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        moveOption(list, -1);
      } else if (event.key === "Home") {
        event.preventDefault();
        focusOption(list, options[0]);
      } else if (event.key === "End") {
        event.preventDefault();
        focusOption(list, options[options.length - 1]);
      } else if (event.key === "Enter" || event.key === " ") {
        const active = document.activeElement;
        if (active && active.getAttribute("role") === "option") {
          event.preventDefault();
          selectLanguage(active.dataset.code, active);
        }
      }
    });
    list.addEventListener("focus", () => {
      const options = optionsIn(list);
      const selected = options.find((item) => item.dataset.code === selectedCode);
      focusOption(list, selected || options[0]);
    });
  }

  function renderPreview() {
    const item = byCode.get(selectedCode) || byCode.get("tg");
    const copy = t(uiCode);
    activeName.textContent = languageName(item, uiCode);
    activeDetail.textContent = fill(copy.selectedDetail, { name: item.native });
    activeFlag.replaceChildren(flagSvg(item.code, true));
  }

  function renderLists() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = languages.filter((item) => {
      const regionOk = activeRegion === "all" || metaFor(item.code).region === activeRegion;
      return regionOk && matches(item, query);
    });

    allList.replaceChildren();
    filtered.forEach((item) => allList.appendChild(rowOption(item)));

    countBadge.textContent = filtered.length + " / " + languages.length;
    emptyState.hidden = filtered.length !== 0;
    allList.hidden = filtered.length === 0;
  }

  function setSaveEnabled(enabled) {
    continueBtn.disabled = !enabled;
    continueBtnDesktop.disabled = !enabled;
  }

  function selectLanguage(code, trigger) {
    selectedCode = code;
    uiCode = STRINGS[code] ? code : "en";
    applyChrome(uiCode);
    setSaveEnabled(true);
    statusLine.textContent = "";
    renderPreview();
    renderLists();
    const next = document.querySelector('.lang-card[data-code="' + code + '"]');
    (next || trigger).focus();
  }

  function saveLanguage() {
    if (!selectedCode) return;
    const saved = writeSavedLanguage(selectedCode);
    const copy = t(uiCode);
    if (saved) {
      savedCode = selectedCode;
      window.location.href = "learn.html";
    } else {
      statusLine.textContent = copy.saveError || STRINGS.en.saveError;
    }
  }

  continueBtn.addEventListener("click", saveLanguage);
  continueBtnDesktop.addEventListener("click", saveLanguage);

  searchInput.addEventListener("input", () => {
    renderLists();
  });

  document.querySelector(".searchbar").addEventListener("submit", (event) => {
    event.preventDefault();
  });

  regionFilters.addEventListener("click", (event) => {
    const chip = event.target.closest(".region-chip");
    if (!chip) return;
    activeRegion = chip.dataset.region;
    regionFilters.querySelectorAll(".region-chip").forEach((item) => {
      const on = item === chip;
      item.classList.toggle("is-active", on);
      item.setAttribute("aria-pressed", on ? "true" : "false");
    });
    renderLists();
  });

  if (savedCode && byCode.has(savedCode)) {
    selectedCode = savedCode;
    uiCode = STRINGS[savedCode] ? savedCode : "en";
  }

  setSaveEnabled(Boolean(selectedCode));
  bindListKeyboard(allList);
  applyChrome(uiCode);
  renderPreview();
  renderLists();
})();
