(function () {
  const APP_KEY = "appLanguage";
  const STUDY_KEY = "studyLanguage";
  const FACES = [
    { id: 0, code: "en", faceClass: "face-front", rx: 0, ry: 0, nameTj: "Забони англисӣ", native: "English", greeting: "Hello!", countryTj: "Британияи Кабир" },
    { id: 1, code: "zh", faceClass: "face-right", rx: 0, ry: -90, nameTj: "Забони хитоӣ", native: "中文", greeting: "你好!", countryTj: "Чин" },
    { id: 2, code: "ru", faceClass: "face-back", rx: 0, ry: -180, nameTj: "Забони русӣ", native: "Русский", greeting: "Привет!", countryTj: "Русия" },
    { id: 3, code: "de", faceClass: "face-left", rx: 0, ry: 90, nameTj: "Забони олмонӣ", native: "Deutsch", greeting: "Hallo!", countryTj: "Олмон" },
    { id: 4, code: "fr", faceClass: "face-top", rx: -90, ry: 0, nameTj: "Забони фаронсавӣ", native: "Français", greeting: "Bonjour!", countryTj: "Фаронса" },
    { id: 5, code: "es", faceClass: "face-bottom", rx: 90, ry: 0, nameTj: "Забони испониёвӣ", native: "Español", greeting: "¡Hola!", countryTj: "Испания" }
  ];
  const CORE = ["core-front", "core-right", "core-back", "core-left", "core-top", "core-bottom"];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cube = document.getElementById("lang-cube");
  const dots = document.getElementById("stage-dots");
  const grid = document.getElementById("faces-grid");
  const selectedFlag = document.getElementById("selected-flag-box");
  const selectedTitle = document.getElementById("selected-lang-title");
  const selectedSub = document.getElementById("selected-lang-sub");
  const confirmButtons = [
    document.getElementById("confirm-cube-btn"),
    document.getElementById("confirm-cube-btn-desktop")
  ].filter(Boolean);
  const confirmTexts = document.querySelectorAll(".confirm-btn-text");
  const statusLine = document.getElementById("status-line");
  const shadow = document.querySelector(".cube-shadow");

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

  function currentFace() {
    return FACES[selectedFace];
  }

  function renderCube() {
    cube.replaceChildren();
    CORE.forEach((cls) => {
      const core = document.createElement("div");
      core.className = "cube-core " + cls;
      cube.appendChild(core);
    });
    FACES.forEach((face) => {
      const el = document.createElement("div");
      el.className = "cube-face " + face.faceClass;
      el.appendChild(flagNode(face.code, "face-flag"));
      const labels = document.createElement("div");
      const country = document.createElement("div");
      const name = document.createElement("div");
      country.className = "face-country";
      name.className = "face-name";
      country.textContent = face.countryTj;
      name.textContent = face.nameTj;
      labels.append(country, name);
      el.appendChild(labels);
      cube.appendChild(el);
    });
  }

  function renderDots() {
    dots.replaceChildren();
    FACES.forEach((face) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stage-dot" + (face.id === selectedFace ? " is-active" : "");
      btn.setAttribute("aria-label", face.nameTj);
      btn.addEventListener("click", () => focusFace(face.id));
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
    FACES.forEach((face) => {
      const option = document.createElement("div");
      option.className = "lang-card";
      option.setAttribute("role", "option");
      option.tabIndex = -1;
      option.dataset.code = face.code;
      option.setAttribute("aria-selected", face.id === selectedFace ? "true" : "false");
      const main = document.createElement("div");
      main.className = "lang-main";
      main.appendChild(flagNode(face.code, "flag-tile"));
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
      title.textContent = face.nameTj;
      sub.textContent = face.native + " · " + face.greeting;
      code.textContent = face.code.toUpperCase();
      titleRow.append(title, code);
      text.append(titleRow, sub);
      main.appendChild(text);
      option.append(main, checkIcon(face.id === selectedFace));
      option.addEventListener("click", () => focusFace(face.id));
      grid.appendChild(option);
    });
  }

  function renderSelected() {
    const face = currentFace();
    selectedFlag.replaceChildren(flagNode(face.code, "flag-tile is-large"));
    selectedTitle.textContent = face.nameTj;
    selectedSub.textContent = face.native + " · " + face.greeting;
    confirmTexts.forEach((node) => {
      node.textContent = "Интихоби " + face.nameTj;
    });
  }

  function applyCubeTransform(floatY) {
    const lift = floatY || 0;
    cube.style.transform = `translateY(${lift.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
  }

  function focusFace(id) {
    selectedFace = id;
    autoSpin = false;
    cube.classList.remove("is-spinning");
    const face = FACES[id];
    const deltaY = ((face.ry - rotY + 540) % 360) - 180;
    rotX = face.rx;
    rotY = rotY + deltaY;
    applyCubeTransform(0);
    if (shadow) {
      shadow.style.transform = "scaleX(1)";
      shadow.style.opacity = "0.9";
    }
    renderSelected();
    renderGrid();
    renderDots();
    statusLine.textContent = "";
  }

  function stepFace(delta) {
    focusFace((selectedFace + delta + FACES.length) % FACES.length);
  }

  function animateCube(ts) {
    if (!lastFrameTime) lastFrameTime = ts;
    const dt = Math.min(ts - lastFrameTime, 50) / 1000;
    lastFrameTime = ts;
    if (autoSpin) {
      spinPhase += dt;
      rotY = (rotY + dt * 16) % 360;
      rotX = Math.sin(spinPhase * 0.42) * 68;
      const floatY = Math.sin(spinPhase * 0.84) * 3.5;
      applyCubeTransform(floatY);
      if (shadow) {
        shadow.style.transform = `scaleX(${(1 - floatY * 0.012).toFixed(3)})`;
        shadow.style.opacity = (0.88 - floatY * 0.025).toFixed(2);
      }
    }
    requestAnimationFrame(animateCube);
  }

  document.getElementById("prev-face-btn").addEventListener("click", () => stepFace(-1));
  document.getElementById("next-face-btn").addEventListener("click", () => stepFace(1));

  cube.addEventListener("pointerdown", (event) => {
    dragging = true;
    dragMoved = false;
    startX = event.clientX;
    startY = event.clientY;
    autoSpin = false;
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
      focusFace(FACES.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      confirmButtons[0].click();
    }
  });

  function saveStudyLanguage() {
    const face = currentFace();
    if (writeStore(STUDY_KEY, face.code)) {
      window.location.href = "level.html";
    } else {
      statusLine.textContent = "Забон нигоҳ дошта нашуд. Бори дигар кӯшиш кунед.";
    }
  }

  confirmButtons.forEach((button) => {
    button.addEventListener("click", saveStudyLanguage);
  });

  const savedStudy = readStore(STUDY_KEY);
  const savedIndex = FACES.findIndex((face) => face.code === savedStudy);
  if (savedIndex >= 0) selectedFace = savedIndex;

  const appLang = readStore(APP_KEY);
  if (appLang) document.documentElement.lang = appLang;

  renderCube();
  renderSelected();
  renderGrid();
  renderDots();
  if (reduceMotion) {
    autoSpin = false;
    cube.classList.remove("is-spinning");
    applyCubeTransform(0);
  } else {
    requestAnimationFrame(animateCube);
  }
})();
