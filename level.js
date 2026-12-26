(function () {
  const APP_KEY = "appLanguage";
  const STUDY_KEY = "studyLanguage";
  const LEVEL_KEY = "studyLevel";
  const LANGS = {
    en: { code: "en", nameTj: "Забони англисӣ", shortTj: "Англисӣ", sample: { A1: "Hello! My name is…", A2: "I would like a coffee.", B1: "I enjoy travelling by train.", B2: "In my view, this matters.", C1: "This analysis highlights…", C2: "Effortless, nuanced fluency." } },
    zh: { code: "zh", nameTj: "Забони хитоӣ", shortTj: "Хитоӣ", sample: { A1: "你好！我叫…", A2: "我想要一杯咖啡。", B1: "我喜欢坐火车旅行。", B2: "在我看来，这很重要。", C1: "这项分析阐明了…", C2: "地道而精准的表达。" } },
    ru: { code: "ru", nameTj: "Забони русӣ", shortTj: "Русӣ", sample: { A1: "Привет! Меня зовут…", A2: "Я хотел бы чашку кофе.", B1: "Мне нравится путешествовать.", B2: "На мой взгляд, это важно.", C1: "Данный анализ раскрывает…", C2: "Свободное владение языком." } },
    de: { code: "de", nameTj: "Забони олмонӣ", shortTj: "Олмонӣ", sample: { A1: "Hallo! Ich heiße…", A2: "Ich möchte einen Kaffee.", B1: "Ich reise gern mit dem Zug.", B2: "Meiner Meinung nach…", C1: "Diese Analyse verdeutlicht…", C2: "Stilsichere Sprachbeherrschung." } },
    fr: { code: "fr", nameTj: "Забони фаронсавӣ", shortTj: "Фаронсавӣ", sample: { A1: "Bonjour ! Je m'appelle…", A2: "Je voudrais un café.", B1: "J'aime voyager en train.", B2: "À mon avis, c'est essentiel.", C1: "Cette analyse met en lumière…", C2: "Maîtrise nuancée et idiomatique." } },
    es: { code: "es", nameTj: "Забони испониёвӣ", shortTj: "Испониёвӣ", sample: { A1: "¡Hola! Me llamo…", A2: "Quisiera un café, por favor.", B1: "Me gusta viajar en tren.", B2: "En mi opinión, es clave.", C1: "Este análisis pone de relieve…", C2: "Dominio pleno y natural." } }
  };
  const LANG_ORDER = ["fr", "en", "zh", "ru", "de", "es"];
  const LEVELS = [
    { id: 0, code: "A1", faceClass: "face-front", rx: 0, ry: 0, titleTj: "Савияи ибтидоӣ", shortMeaningTj: "Шиносоӣ ва ибораҳои содда", fullMeaningTj: "Фаҳмидан ва истифода бурдани ибораҳои оддии рӯзмарра, шиносоӣ ва саволҳои содда.", bg1: "#1E3A8A", bg2: "#2563EB" },
    { id: 1, code: "A2", faceClass: "face-right", rx: 0, ry: -90, titleTj: "Савияи асосӣ", shortMeaningTj: "Муоширати ҳаррӯза", fullMeaningTj: "Гуфтугӯ дар мавзӯъҳои маъмулии ҳаррӯза: оила, харид, роҳпурсӣ ва кор.", bg1: "#0F766E", bg2: "#14B8A6" },
    { id: 2, code: "B1", faceClass: "face-back", rx: 0, ry: -180, titleTj: "Савияи миёна", shortMeaningTj: "Сӯҳбати озод ва сафар", fullMeaningTj: "Баёни андеша оид ба кору таҳсил, сафар ва рӯйдодҳои маъмулӣ бо ҷумлаҳои равон.", bg1: "#9D174D", bg2: "#DB2777" },
    { id: 3, code: "B2", faceClass: "face-left", rx: 0, ry: 90, titleTj: "Болотар аз миёна", shortMeaningTj: "Баҳсу мулоҳизаи равон", fullMeaningTj: "Муоширати озоду боэътимод бо соҳибзабонон, фаҳмидани матнҳои мураккаб ва баҳси фаъол.", bg1: "#C2410C", bg2: "#F97316" },
    { id: 4, code: "C1", faceClass: "face-top", rx: -90, ry: 0, titleTj: "Савияи пешрафта", shortMeaningTj: "Забони илмӣ ва касбӣ", fullMeaningTj: "Истифодаи дақиқ ва гуногунранги забон дар муҳити касбӣ, илмӣ ва адабӣ.", bg1: "#1E1B4B", bg2: "#312E81" },
    { id: 5, code: "C2", faceClass: "face-bottom", rx: 90, ry: 0, titleTj: "Савияи олӣ", shortMeaningTj: "Фаҳмиш ва баёни комил", fullMeaningTj: "Донистани нозукиҳои забон мисли соҳибзабон: фаҳмиши пурраи ҳар гуна матн ва сухан.", bg1: "#6B21A8", bg2: "#A855F7" }
  ];
  const CORE = ["core-front", "core-right", "core-back", "core-left", "core-top", "core-bottom"];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cube = document.getElementById("level-cube");
  const spinBtn = document.getElementById("toggle-spin-btn");
  const spinLabel = document.getElementById("spin-label");
  const spinIcon = document.getElementById("spin-icon");
  const dots = document.getElementById("stage-dots");
  const grid = document.getElementById("levels-grid");
  const switcher = document.getElementById("lang-switcher");
  const selectedBadge = document.getElementById("selected-level-badge");
  const selectedTitle = document.getElementById("selected-level-title");
  const selectedSub = document.getElementById("selected-level-sub");
  const selectedMeaning = document.getElementById("selected-level-meaning");
  const confirmButtons = [
    document.getElementById("confirm-level-btn"),
    document.getElementById("confirm-level-btn-desktop")
  ].filter(Boolean);
  const confirmTexts = document.querySelectorAll(".confirm-btn-text");
  const statusLine = document.getElementById("status-line");
  const shadow = document.querySelector(".cube-shadow");
  const pills = [
    document.getElementById("active-lang-pill"),
    document.getElementById("active-lang-pill-desktop")
  ].filter(Boolean);

  let activeLang = "en";
  let selectedFace = 0;
  let autoSpin = !reduceMotion;
  let rotX = -18;
  let rotY = 28;
  let spinPhase = 0;
  let lastFrameTime = 0;
  let dragging = false;
  let dragMoved = false;
  let startX = 0;
  let startY = 0;

  function readStore(key) {
    try {
      return localStorage.getItem(key) || "";
    } catch (error) {
      return "";
    }
  }

  function writeStore(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  function flagShapes(code) {
    if (code === "en") {
      return '<rect width="36" height="24" fill="#012169"/><path d="M0,0 L36,24 M36,0 L0,24" stroke="#FFFFFF" stroke-width="4.8"/><path d="M0,0 L36,24 M36,0 L0,24" stroke="#C8102E" stroke-width="2.4"/><path d="M18,0 L18,24 M0,12 L36,12" stroke="#FFFFFF" stroke-width="7.2"/><path d="M18,0 L18,24 M0,12 L36,12" stroke="#C8102E" stroke-width="4.2"/>';
    }
    if (code === "zh") {
      return '<rect width="36" height="24" fill="#DE2910"/><polygon points="6,4.2 6.9,6.8 9.6,6.8 7.4,8.4 8.3,11 6,9.4 3.7,11 4.6,8.4 2.4,6.8 5.1,6.8" fill="#FFDE00"/>';
    }
    if (code === "es") {
      return '<rect width="36" height="6" y="0" fill="#AA151B"/><rect width="36" height="12" y="6" fill="#F1BF00"/><rect width="36" height="6" y="18" fill="#AA151B"/>';
    }
    const meta = (window.APP_LANG_META || {})[code];
    const flag = meta ? meta.flag : ["solid", "#005C55", "#FFFFFF", "#005C55"];
    const [pat, c1, c2, c3] = flag;
    if (pat === "h3") {
      return `<rect width="36" height="8" y="0" fill="${c1}"/><rect width="36" height="8" y="8" fill="${c2}"/><rect width="36" height="8" y="16" fill="${c3}"/>`;
    }
    if (pat === "v3") {
      return `<rect width="12" height="24" x="0" fill="${c1}"/><rect width="12" height="24" x="12" fill="${c2}"/><rect width="12" height="24" x="24" fill="${c3}"/>`;
    }
    return `<rect width="36" height="24" fill="${c1}"/>`;
  }

  function flagNode(code, className) {
    const wrap = document.createElement("div");
    wrap.className = className;
    wrap.innerHTML = `<svg viewBox="0 0 36 24" aria-hidden="true">${flagShapes(code)}</svg>`;
    return wrap;
  }

  function currentLang() {
    return LANGS[activeLang];
  }

  function currentLevel() {
    return LEVELS[selectedFace];
  }

  function levelTile(level, compact) {
    const tile = document.createElement("div");
    tile.className = compact ? "level-tile is-compact" : "level-tile is-face";
    tile.style.background = `linear-gradient(135deg, ${level.bg1} 0%, ${level.bg2} 100%)`;
    if (!compact) {
      const cefr = document.createElement("span");
      cefr.className = "level-cefr";
      cefr.textContent = "CEFR";
      tile.appendChild(cefr);
      tile.appendChild(flagNode(activeLang, "level-flag"));
    }
    const code = document.createElement("span");
    code.className = "level-tile-code";
    code.textContent = level.code;
    tile.appendChild(code);
    return tile;
  }

  function renderSwitcher() {
    switcher.replaceChildren();
    LANG_ORDER.forEach((code) => {
      const lang = LANGS[code];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-chip" + (code === activeLang ? " is-active" : "");
      btn.dataset.code = code;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", code === activeLang ? "true" : "false");
      btn.append(flagNode(code, "flag-tile"), document.createTextNode(lang.shortTj));
      btn.addEventListener("click", () => setLanguage(code));
      switcher.appendChild(btn);
    });
  }

  function renderCube() {
    cube.replaceChildren();
    CORE.forEach((cls) => {
      const core = document.createElement("div");
      core.className = "cube-core " + cls;
      cube.appendChild(core);
    });
    LEVELS.forEach((level) => {
      const el = document.createElement("div");
      el.className = "cube-face " + level.faceClass;
      el.appendChild(levelTile(level, false));
      const labels = document.createElement("div");
      const title = document.createElement("div");
      const meaning = document.createElement("div");
      title.className = "face-country";
      meaning.className = "face-name";
      title.textContent = level.titleTj;
      meaning.textContent = level.shortMeaningTj;
      labels.append(title, meaning);
      el.appendChild(labels);
      cube.appendChild(el);
    });
  }

  function renderDots() {
    dots.replaceChildren();
    LEVELS.forEach((level) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stage-dot" + (level.id === selectedFace ? " is-active" : "");
      btn.setAttribute("aria-label", level.code + " — " + level.titleTj);
      btn.addEventListener("click", () => focusFace(level.id));
      dots.appendChild(btn);
    });
  }

  function checkIcon(selected) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "check-icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.innerHTML = selected
      ? '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.6L16.5 9"/>'
      : '<circle cx="12" cy="12" r="9"/>';
    return svg;
  }

  function renderGrid() {
    grid.replaceChildren();
    LEVELS.forEach((level) => {
      const option = document.createElement("div");
      option.className = "lang-card";
      option.setAttribute("role", "option");
      option.tabIndex = -1;
      option.dataset.code = level.code;
      option.setAttribute("aria-selected", level.id === selectedFace ? "true" : "false");
      const main = document.createElement("div");
      main.className = "lang-main";
      main.appendChild(levelTile(level, true));
      const text = document.createElement("div");
      text.className = "lang-text";
      const titleRow = document.createElement("div");
      titleRow.className = "lang-title-row";
      const title = document.createElement("p");
      const sub = document.createElement("p");
      const code = document.createElement("span");
      title.className = "native";
      sub.className = "english";
      code.className = "code";
      title.textContent = level.titleTj;
      sub.textContent = level.shortMeaningTj;
      code.textContent = level.code;
      titleRow.append(title, code);
      text.append(titleRow, sub);
      main.appendChild(text);
      option.append(main, checkIcon(level.id === selectedFace));
      option.addEventListener("click", () => focusFace(level.id));
      grid.appendChild(option);
    });
  }

  function renderSelected() {
    const lang = currentLang();
    const level = currentLevel();
    pills.forEach((pill) => {
      pill.textContent = lang.shortTj + " · A1–C2";
    });
    selectedBadge.replaceChildren(levelTile(level, true));
    selectedTitle.textContent = level.code + " — " + level.titleTj;
    selectedSub.textContent = lang.nameTj + " · " + lang.sample[level.code];
    selectedMeaning.textContent = level.fullMeaningTj;
    confirmTexts.forEach((node) => {
      node.textContent = "Интихоби сатҳи " + level.code;
    });
  }

  function updateSpinButton() {
    spinLabel.textContent = autoSpin ? "Таваққуф" : "Гардиш";
    spinBtn.setAttribute("aria-pressed", autoSpin ? "true" : "false");
    spinIcon.innerHTML = autoSpin
      ? '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>'
      : '<path d="M8 5.5v13l11-6.5L8 5.5Z"/>';
  }

  function applyCubeTransform(floatY) {
    const lift = floatY || 0;
    cube.style.transform = `translateY(${lift.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
  }

  function triggerLevelAnim() {
    selectedBadge.classList.remove("level-pop");
    selectedMeaning.classList.remove("level-slide");
    void selectedBadge.offsetWidth;
    selectedBadge.classList.add("level-pop");
    selectedMeaning.classList.add("level-slide");
  }

  function focusFace(id) {
    selectedFace = id;
    autoSpin = false;
    updateSpinButton();
    cube.classList.remove("is-spinning");
    const level = LEVELS[id];
    const deltaY = ((level.ry - rotY + 540) % 360) - 180;
    rotX = level.rx;
    rotY = rotY + deltaY;
    applyCubeTransform(0);
    if (shadow) {
      shadow.style.transform = "scaleX(1)";
      shadow.style.opacity = "0.9";
    }
    renderSelected();
    renderGrid();
    renderDots();
    triggerLevelAnim();
    statusLine.textContent = "";
  }

  function stepFace(delta) {
    focusFace((selectedFace + delta + LEVELS.length) % LEVELS.length);
  }

  function setLanguage(code) {
    if (!LANGS[code]) return;
    activeLang = code;
    writeStore(STUDY_KEY, code);
    renderSwitcher();
    renderCube();
    renderSelected();
    renderGrid();
    statusLine.textContent = "";
  }

  function animateCube(ts) {
    if (!lastFrameTime) lastFrameTime = ts;
    const dt = Math.min(ts - lastFrameTime, 50) / 1000;
    lastFrameTime = ts;
    if (autoSpin) {
      spinPhase += dt;
      rotY = (rotY + dt * 18) % 360;
      rotX = Math.sin(spinPhase * 0.55) * 76;
      const floatY = Math.sin(spinPhase * 1.1) * 4;
      applyCubeTransform(floatY);
      if (shadow) {
        shadow.style.transform = `scaleX(${(1 - floatY * 0.012).toFixed(3)})`;
        shadow.style.opacity = (0.88 - floatY * 0.025).toFixed(2);
      }
    }
    requestAnimationFrame(animateCube);
  }

  spinBtn.addEventListener("click", () => {
    autoSpin = !autoSpin;
    cube.classList.toggle("is-spinning", autoSpin);
    updateSpinButton();
  });

  document.getElementById("prev-face-btn").addEventListener("click", () => stepFace(-1));
  document.getElementById("next-face-btn").addEventListener("click", () => stepFace(1));

  cube.addEventListener("pointerdown", (event) => {
    dragging = true;
    dragMoved = false;
    startX = event.clientX;
    startY = event.clientY;
    autoSpin = false;
    updateSpinButton();
    cube.classList.add("is-spinning");
  });

  window.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;
    rotY += dx * 0.6;
    rotX = Math.max(-88, Math.min(88, rotX - dy * 0.6));
    startX = event.clientX;
    startY = event.clientY;
    applyCubeTransform(0);
  });

  window.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    if (!dragMoved) stepFace(1);
  });

  grid.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      stepFace(1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      stepFace(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusFace(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusFace(LEVELS.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      confirmButtons[0].click();
    }
  });

  function saveLevel() {
    const level = currentLevel();
    const langSaved = writeStore(STUDY_KEY, activeLang);
    const levelSaved = writeStore(LEVEL_KEY, level.code);
    if (langSaved && levelSaved) {
      window.location.href = "teacher.html";
    } else {
      statusLine.textContent = "Сатҳ нигоҳ дошта нашуд. Бори дигар кӯшиш кунед.";
    }
  }

  confirmButtons.forEach((button) => {
    button.addEventListener("click", saveLevel);
  });

  const savedLang = readStore(STUDY_KEY);
  if (LANGS[savedLang]) activeLang = savedLang;
  const savedLevel = readStore(LEVEL_KEY);
  const savedIndex = LEVELS.findIndex((level) => level.code === savedLevel);
  if (savedIndex >= 0) selectedFace = savedIndex;

  const appLang = readStore(APP_KEY);
  if (appLang) document.documentElement.lang = appLang;

  renderSwitcher();
  renderCube();
  renderSelected();
  renderGrid();
  renderDots();
  updateSpinButton();
  if (reduceMotion) {
    autoSpin = false;
    cube.classList.remove("is-spinning");
    applyCubeTransform(0);
    updateSpinButton();
  } else {
    requestAnimationFrame(animateCube);
  }
})();
