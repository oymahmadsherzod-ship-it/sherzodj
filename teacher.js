(function () {
  const APP_KEY = "appLanguage";
  const STUDY_KEY = "studyLanguage";
  const LEVEL_KEY = "studyLevel";
  const TEACHER_KEY = "studyTeacher";
  const TEACHER_NAME_KEY = "studyTeacherName";
  const SPEECH_KEY = "speechLanguage";
  const LANG_SHORT = {
    en: "Англисӣ",
    zh: "Хитоӣ",
    ru: "Русӣ",
    de: "Олмонӣ",
    fr: "Фаронсавӣ",
    es: "Испониёвӣ"
  };
  const LANG_NAMES = {
    tg: "Тоҷикӣ",
    ru: "Русӣ",
    en: "Англисӣ",
    zh: "Хитоӣ",
    de: "Олмонӣ",
    fr: "Фаронсавӣ",
    es: "Испониёвӣ"
  };
  const BCP47 = {
    tg: "tg-TJ",
    ru: "ru-RU",
    en: "en-US",
    zh: "zh-CN",
    de: "de-DE",
    fr: "fr-FR",
    es: "es-ES",
    uz: "uz-UZ",
    kk: "kk-KZ",
    ky: "ky-KG",
    tk: "tk-TM",
    fa: "fa-IR",
    prs: "fa-AF",
    ar: "ar-SA",
    tr: "tr-TR",
    az: "az-AZ",
    tt: "tt-RU",
    ug: "ug-CN",
    hi: "hi-IN",
    ur: "ur-PK",
    ps: "ps-AF",
    uk: "uk-UA",
    be: "be-BY",
    hy: "hy-AM",
    he: "he-IL",
    ja: "ja-JP",
    ko: "ko-KR",
    pt: "pt-PT",
    it: "it-IT",
    pl: "pl-PL",
    nl: "nl-NL",
    sv: "sv-SE",
    cs: "cs-CZ",
    ro: "ro-RO",
    hu: "hu-HU",
    el: "el-GR",
    bg: "bg-BG",
    sr: "sr-RS",
    hr: "hr-HR",
    sk: "sk-SK",
    sl: "sl-SI",
    fi: "fi-FI",
    da: "da-DK",
    nb: "nb-NO",
    no: "nb-NO",
    id: "id-ID",
    ms: "ms-MY",
    th: "th-TH",
    vi: "vi-VN",
    bn: "bn-BD",
    ta: "ta-IN",
    te: "te-IN",
    ml: "ml-IN",
    kn: "kn-IN",
    mr: "mr-IN",
    gu: "gu-IN",
    pa: "pa-IN",
    sw: "sw-KE",
    am: "am-ET",
    zu: "zu-ZA",
    af: "af-ZA",
    sq: "sq-AL",
    mk: "mk-MK",
    bs: "bs-BA",
    lt: "lt-LT",
    lv: "lv-LV",
    et: "et-EE",
    is: "is-IS",
    ga: "ga-IE",
    cy: "cy-GB",
    ca: "ca-ES",
    eu: "eu-ES",
    gl: "gl-ES",
    mn: "mn-MN",
    ne: "ne-NP",
    si: "si-LK",
    my: "my-MM",
    km: "km-KH",
    lo: "lo-LA"
  };
  const MENTORS = [
    { id: "amir", gender: "Мард", title: "Устод Амир", specialty: "Мард · Айнаки AI", desc: "Устод Амир — муаллими ором ва бовиқор бо симои 3D, айнаки ҳушманд ва гӯшмонаки AI.", img: "images/teacher_amir.svg" },
    { id: "somon", gender: "Мард", title: "Устод Сомон", specialty: "Мард · Гӯшмонак", desc: "Устод Сомон — устоди пурэнержӣ бо гӯшмонаки студиявӣ барои машқҳои шунавоӣ ва гуфтугӯ.", img: "images/teacher_somon.svg" },
    { id: "farid", gender: "Мард", title: "Устод Фарид", specialty: "Мард · Классикӣ", desc: "Устод Фарид — устоди расмӣ ва хушсухан бо костюми классикӣ ва гӯшмонаки омӯзишӣ.", img: "images/teacher_farid.svg" },
    { id: "nigina", gender: "Зан", title: "Устод Нигина", specialty: "Зан · Гӯшмонаки AI", desc: "Устод Нигина — муаллимаи зебои 3D бо мӯйҳои мавҷдори тиллоранг ва гӯшмонаки омӯзишӣ.", img: "images/teacher_nigina.svg" },
    { id: "madina", gender: "Зан", title: "Устод Мадина", specialty: "Зан · Марворид", desc: "Устод Мадина — муаллимаи бовиқор бо гӯшворҳои марворид, табассуми гарм ва садои равшан.", img: "images/teacher_madina.svg" },
    { id: "zarrina", gender: "Зан", title: "Устод Заррина", specialty: "Зан · Мӯйи дароз", desc: "Устод Заррина — муаллимаи дилкаш бо мӯйҳои дарозу тобон ва услуби муосири 3D.", img: "images/teacher_zarrina.svg" },
    { id: "sabina", gender: "Зан", title: "Устод Сабина", specialty: "Зан · Симои мулоим", desc: "Устод Сабина — муаллимаи меҳрубон бо нигоҳи дурахшон ва тарзи таълими фаҳмо.", img: "images/teacher_sabina.svg" }
  ];
  const GREETINGS = {
    tg: (name) => `Салом! Ман ${name} ҳастам — устоди шумо. Биёед якҷоя омӯзем!`,
    en: (name) => `Hello! I am ${name}, your AI teacher. Let's practice together!`,
    ru: (name) => `Привет! Я ${name}, твой учитель. Давай учить язык вместе!`,
    de: (name) => `Hallo! Ich bin ${name}, dein Lehrer. Lass uns zusammen lernen!`,
    es: (name) => `¡Hola! Soy ${name}, tu profesor. ¡Practiquemos juntos!`,
    fr: (name) => `Bonjour ! Je suis ${name}, ton professeur. Apprenons ensemble !`,
    zh: (name) => `你好！我是你的老师${name}。我们一起学习吧！`
  };
  const ANSWERS = {
    tg: (question, name) => `Саволи хуб дар бораи «${question}»! Ман ${name}. Ҳар рӯз 15 дақиқа бо ман машқ кунед.`,
    en: (question, name) => `Good question about "${question}". I am ${name}. Practice with me for 15 minutes.`,
    ru: (question, name) => `Хороший вопрос про «${question}»! Я ${name}. Занимайтесь со мной по 15 минут.`,
    de: (question, name) => `Gute Frage zu „${question}“! Ich bin ${name}. Übe jeden Tag 15 Minuten mit mir.`,
    es: (question, name) => `¡Buena pregunta sobre "${question}"! Soy ${name}. Practica 15 minutos conmigo.`,
    fr: (question, name) => `Excellente question sur « ${question} » ! Je suis ${name}. Pratique 15 minutes avec moi.`,
    zh: (question, name) => `关于“${question}”的好问题！我是${name}。每天和我练习15分钟。`
  };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nodesLayer = document.getElementById("orbit-nodes-layer");
  const shadowsLayer = document.getElementById("orbit-shadows-layer");
  const arena = document.getElementById("orbit-arena");
  const grid = document.getElementById("mentors-grid");
  const speechText = document.getElementById("speech-text");
  const selectedBadge = document.getElementById("selected-mentor-badge");
  const selectedTitle = document.getElementById("selected-mentor-title");
  const selectedSub = document.getElementById("selected-mentor-sub");
  const selectedDesc = document.getElementById("selected-mentor-desc");
  const nameInput = document.getElementById("teacher-name-input");
  const questionInput = document.getElementById("teacher-question-input");
  const langBar = document.getElementById("speech-lang-bar");
  const langCount = document.getElementById("speech-lang-count");
  const dockCounter = document.getElementById("dock-counter");
  const orbitBtn = document.getElementById("toggle-orbit-btn");
  const orbitLabel = document.getElementById("orbit-label");
  const statusLine = document.getElementById("status-line");
  const confirmButtons = [
    document.getElementById("confirm-mentor-btn"),
    document.getElementById("confirm-mentor-btn-desktop")
  ].filter(Boolean);
  const confirmTexts = document.querySelectorAll(".confirm-btn-text");
  const pills = [
    document.getElementById("active-lang-pill"),
    document.getElementById("active-lang-pill-desktop")
  ].filter(Boolean);

  let selectedIndex = 0;
  let teacherName = "";
  let speechLang = "en";
  let orbiting = !reduceMotion;
  let baseAngle = 0;
  let lastTs = 0;
  let dragging = false;
  let dragX = 0;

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

  function currentMentor() {
    return MENTORS[selectedIndex];
  }

  function displayName() {
    return teacherName || currentMentor().title;
  }

  function languageName(code) {
    if (LANG_NAMES[code]) return LANG_NAMES[code];
    const item = (window.APP_LANGUAGES || []).find((lang) => lang.code === code);
    return item ? item.native : code;
  }

  function speechPair() {
    const app = readStore(APP_KEY) || "tg";
    const study = readStore(STUDY_KEY) || "en";
    const pair = [
      { code: app, role: "Барнома", label: "Барнома · " + languageName(app) }
    ];
    if (study !== app) {
      pair.push({ code: study, role: "Омӯзиш", label: "Омӯзиш · " + languageName(study) });
    }
    return pair;
  }

  function phrasePack(code) {
    const packs = window.TEACHER_PHRASES || {};
    if (packs[code]) return packs[code];
    if (GREETINGS[code]) {
      return { greetFn: GREETINGS[code], answerFn: ANSWERS[code] };
    }
    if (packs.tg) return packs.tg;
    return { greetFn: GREETINGS.tg, answerFn: ANSWERS.tg };
  }

  function fillPhrase(template, name, question) {
    return String(template || "")
      .replaceAll("{name}", name)
      .replaceAll("{question}", question || "");
  }

  function greetingFor(code) {
    const pack = phrasePack(code);
    if (pack.greet) return fillPhrase(pack.greet, displayName());
    const greet = pack.greetFn || GREETINGS[code] || GREETINGS.tg;
    return greet(displayName());
  }

  function answerFor(code, question) {
    const pack = phrasePack(code);
    if (pack.answer) return fillPhrase(pack.answer, displayName(), question);
    const answer = pack.answerFn || ANSWERS[code] || ANSWERS.tg;
    return answer(question, displayName());
  }

  function findVoice(code) {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const want = (BCP47[code] || code).toLowerCase();
    const prefix = want.split("-")[0];
    return voices.find((voice) => voice.lang.toLowerCase() === want)
      || voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix + "-") || voice.lang.toLowerCase() === prefix)
      || null;
  }

  function greeting() {
    return greetingFor(speechLang);
  }

  let speakTicket = 0;
  let currentAudio = null;

  function stopSpeech() {
    speakTicket += 1;
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  function speakWithVoice(part) {
    return new Promise((resolve) => {
      if (!("speechSynthesis" in window)) {
        resolve(false);
        return;
      }
      const utter = new SpeechSynthesisUtterance(part.text);
      const voice = findVoice(part.code);
      utter.lang = (voice && voice.lang) || BCP47[part.code] || part.code;
      if (voice) utter.voice = voice;
      utter.rate = 0.96;
      utter.onend = () => resolve(true);
      utter.onerror = () => resolve(false);
      window.speechSynthesis.speak(utter);
    });
  }

  function speakWithServer(part) {
    return new Promise((resolve) => {
      const url = "/tts?lang=" + encodeURIComponent(part.code) + "&text=" + encodeURIComponent(part.text);
      const audio = new Audio(url);
      currentAudio = audio;
      audio.onended = () => {
        if (currentAudio === audio) currentAudio = null;
        resolve(true);
      };
      audio.onerror = () => {
        if (currentAudio === audio) currentAudio = null;
        resolve(false);
      };
      const play = audio.play();
      if (play && typeof play.catch === "function") {
        play.catch(() => resolve(false));
      }
      window.setTimeout(() => resolve(false), 12000);
    });
  }

  async function speakParts(parts) {
    speechText.textContent = parts.map((part) => "«" + part.text + "»").join(" ");
    stopSpeech();
    const ticket = speakTicket;
    try {
      for (const part of parts) {
        if (ticket !== speakTicket) return;
        const voice = findVoice(part.code);
        if (voice) {
          await speakWithVoice(part);
        } else {
          const played = await speakWithServer(part);
          if (!played && ticket === speakTicket) await speakWithVoice(part);
        }
      }
    } catch (error) {
      return;
    }
  }

  function speak(phrase) {
    speakParts([{ code: speechLang, text: phrase }]);
  }

  function speakBoth(builder) {
    speakParts(speechPair().map((item) => ({
      code: item.code,
      text: builder(item.code)
    })));
  }

  function renderOrbit() {
    shadowsLayer.replaceChildren();
    nodesLayer.replaceChildren();
    MENTORS.forEach((mentor, index) => {
      const shadow = document.createElement("div");
      shadow.className = "orb-cast-shadow";
      shadow.id = "orbit-shadow-" + index;
      shadowsLayer.appendChild(shadow);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "orbit-node" + (index === selectedIndex ? " is-selected" : "");
      btn.id = "orbit-node-" + index;
      btn.setAttribute("aria-label", mentor.title + " (" + mentor.gender + ")");
      const img = document.createElement("img");
      img.src = mentor.img;
      img.alt = "";
      btn.appendChild(img);
      btn.addEventListener("click", () => selectMentor(index, true));
      nodesLayer.appendChild(btn);
    });
    positionOrbit();
  }

  function positionOrbit() {
    const desktop = window.innerWidth >= 960;
    const radius = desktop ? 196 : 118;
    const tiltCos = Math.cos((62 * Math.PI) / 180);
    MENTORS.forEach((mentor, index) => {
      const node = document.getElementById("orbit-node-" + index);
      const shadow = document.getElementById("orbit-shadow-" + index);
      if (!node) return;
      const deg = baseAngle + index * (360 / MENTORS.length);
      const rad = (deg * Math.PI) / 180;
      const r = index === selectedIndex ? radius + 12 : radius;
      const x = Math.cos(rad) * r;
      const z = Math.sin(rad);
      const y = z * r * tiltCos;
      const scale = 0.78 + (z + 1) * 0.18 + (index === selectedIndex ? 0.12 : 0);
      node.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(3)})`;
      node.style.zIndex = String(Math.round(50 + z * 30 + (index === selectedIndex ? 10 : 0)));
      node.classList.toggle("is-selected", index === selectedIndex);
      if (shadow) {
        shadow.style.transform = `translate(${x.toFixed(2)}px, ${(y + 28).toFixed(2)}px) scale(${scale.toFixed(3)})`;
      }
    });
  }

  function renderGrid() {
    grid.replaceChildren();
    MENTORS.forEach((mentor, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mentor-option" + (index === selectedIndex ? " is-selected" : "");
      btn.dataset.teacher = mentor.id;
      const img = document.createElement("img");
      img.className = "mentor-card-face";
      img.src = mentor.img;
      img.alt = "";
      const text = document.createElement("div");
      const title = document.createElement("strong");
      const sub = document.createElement("span");
      title.textContent = mentor.title;
      sub.textContent = mentor.specialty;
      text.append(title, sub);
      btn.append(img, text);
      btn.addEventListener("click", () => selectMentor(index, true));
      grid.appendChild(btn);
    });
  }

  function renderLangBar() {
    const pair = speechPair();
    langBar.replaceChildren();
    pair.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-pill" + (item.code === speechLang ? " is-active" : "");
      btn.dataset.lang = item.code;
      btn.textContent = item.label;
      btn.addEventListener("click", () => setSpeechLang(item.code));
      langBar.appendChild(btn);
    });
    langCount.textContent = pair.length + " забон";
  }

  function renderSelected() {
    const mentor = currentMentor();
    const num = String(selectedIndex + 1).padStart(2, "0");
    const study = LANG_SHORT[readStore(STUDY_KEY)] || "Англисӣ";
    const level = readStore(LEVEL_KEY) || "A1";
    pills.forEach((pill) => {
      pill.textContent = study + " · " + level;
    });
    selectedBadge.src = mentor.img;
    selectedBadge.alt = mentor.title;
    selectedTitle.textContent = teacherName ? teacherName + " · " + mentor.title : mentor.title;
    selectedSub.textContent = "Устоди AI · " + mentor.gender + " #" + num;
    selectedDesc.textContent = mentor.desc;
    dockCounter.textContent = "Устоди " + num + " аз 07";
    confirmTexts.forEach((node) => {
      node.textContent = "Интихоб: " + displayName();
    });
    speechText.textContent = speechPair().map((item) => "«" + greetingFor(item.code) + "»").join(" ");
    renderLangBar();
  }

  function selectMentor(index, shouldSpeak) {
    selectedIndex = index;
    statusLine.textContent = "";
    renderOrbit();
    renderGrid();
    renderSelected();
    if (shouldSpeak) speakBoth(greetingFor);
  }

  function stepMentor(delta) {
    selectMentor((selectedIndex + delta + MENTORS.length) % MENTORS.length, false);
  }

  function setSpeechLang(code) {
    speechLang = code || "en";
    writeStore(SPEECH_KEY, speechLang);
    renderSelected();
    speak(greeting());
  }

  function askQuestion() {
    const question = questionInput.value.trim() || "Чӣ тавр забонро тезтар омӯзам?";
    speakBoth((code) => answerFor(code, question));
  }

  function saveTeacher() {
    const mentor = currentMentor();
    const saved = writeStore(TEACHER_KEY, mentor.id);
    writeStore(TEACHER_NAME_KEY, teacherName);
    statusLine.textContent = saved
      ? displayName() + " интихоб шуд."
      : "Устод нигоҳ дошта нашуд. Бори дигар кӯшиш кунед.";
  }

  function animateOrbit(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(ts - lastTs, 50) / 1000;
    lastTs = ts;
    if (orbiting && !dragging) {
      baseAngle = (baseAngle + dt * 14) % 360;
      positionOrbit();
    }
    requestAnimationFrame(animateOrbit);
  }

  orbitBtn.addEventListener("click", () => {
    orbiting = !orbiting;
    orbitLabel.textContent = orbiting ? "Таваққуф" : "Гардиш";
    orbitBtn.setAttribute("aria-pressed", orbiting ? "true" : "false");
  });
  document.getElementById("prev-mentor-btn").addEventListener("click", () => stepMentor(-1));
  document.getElementById("next-mentor-btn").addEventListener("click", () => stepMentor(1));
  document.getElementById("speak-mentor-btn").addEventListener("click", () => speakBoth(greetingFor));
  document.getElementById("speak-selected-btn").addEventListener("click", () => speakBoth(greetingFor));
  document.getElementById("ask-teacher-btn").addEventListener("click", askQuestion);
  nameInput.addEventListener("input", () => {
    teacherName = nameInput.value.trim();
    renderSelected();
  });
  questionInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") askQuestion();
  });
  confirmButtons.forEach((button) => button.addEventListener("click", saveTeacher));

  arena.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    dragging = true;
    dragX = event.clientX;
  });
  window.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    baseAngle = (baseAngle + (event.clientX - dragX) * 0.45) % 360;
    dragX = event.clientX;
    positionOrbit();
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
  });
  window.addEventListener("resize", positionOrbit);

  const savedTeacher = readStore(TEACHER_KEY);
  const savedIndex = MENTORS.findIndex((mentor) => mentor.id === savedTeacher);
  if (savedIndex >= 0) selectedIndex = savedIndex;
  teacherName = readStore(TEACHER_NAME_KEY);
  nameInput.value = teacherName;
  const pairCodes = speechPair().map((item) => item.code);
  const savedSpeech = readStore(SPEECH_KEY);
  speechLang = pairCodes.includes(savedSpeech) ? savedSpeech : (readStore(APP_KEY) || pairCodes[0]);
  const appLang = readStore(APP_KEY);
  if (appLang) document.documentElement.lang = appLang;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      window.speechSynthesis.getVoices();
    });
  }

  renderOrbit();
  renderGrid();
  renderSelected();
  orbitLabel.textContent = orbiting ? "Таваққуф" : "Гардиш";
  if (!reduceMotion) requestAnimationFrame(animateOrbit);
})();
