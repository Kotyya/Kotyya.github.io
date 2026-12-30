(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================= Гирлянда ================= */
  const garland = document.querySelector(".garland");
  const bulbColors = ["#ff4d5a", "#4da3ff", "#ffffff", "#ff7a85", "#8fc7ff"];
  const BULBS = 18;

  for (let i = 0; i < BULBS; i++) {
    const bulb = document.createElement("span");
    bulb.className = "bulb";
    bulb.style.setProperty("--c", bulbColors[i % bulbColors.length]);
    bulb.style.setProperty("--d", (i * 0.13).toFixed(2) + "s");
    garland.appendChild(bulb);
  }

  /* ================= Снег ================= */
  const snowCanvas = document.getElementById("snow");
  const sctx = snowCanvas.getContext("2d");
  let width = 0;
  let height = 0;
  let flakes = [];

  function sizeCanvas(canvas, ctx) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeFlakes() {
    const count = reduceMotion ? 35 : Math.min(170, Math.max(60, Math.floor(width / 9)));
    flakes = [];
    for (let i = 0; i < count; i++) {
      const r = 0.8 + Math.random() * 2.5;
      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r,
        speed: 0.25 + r * 0.28 + Math.random() * 0.35,
        drift: (Math.random() - 0.5) * 0.5,
        phase: Math.random() * Math.PI * 2,
        sway: 0.25 + Math.random() * 0.55,
        alpha: 0.35 + Math.random() * 0.6,
        tint: Math.random() < 0.75 ? "255, 255, 255" : "176, 214, 255",
      });
    }
  }

  function drawSnow() {
    sctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      sctx.beginPath();
      sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      sctx.fillStyle = `rgba(${f.tint}, ${f.alpha})`;
      sctx.fill();
    }
  }

  function updateSnow() {
    for (const f of flakes) {
      f.phase += 0.01 + f.r * 0.004;
      f.y += f.speed;
      f.x += f.drift + Math.sin(f.phase) * f.sway * 0.35;
      if (f.y - f.r > height + 4) {
        f.y = -f.r - Math.random() * 30;
        f.x = Math.random() * width;
      }
      if (f.x < -10) f.x = width + 10;
      if (f.x > width + 10) f.x = -10;
    }
  }

  let lastSnow = performance.now();
  function snowLoop(now) {
    const dt = Math.min(now - lastSnow, 50) / 16.67;
    lastSnow = now;
    if (dt > 0) {
      for (let k = 0; k < Math.ceil(dt); k++) updateSnow();
    }
    drawSnow();
    requestAnimationFrame(snowLoop);
  }

  /* ================= Салют ================= */
  const fwCanvas = document.getElementById("fireworks");
  const fctx = fwCanvas.getContext("2d");
  const palette = ["#ff4d5a", "#ff7a85", "#4da3ff", "#8fc7ff", "#ffffff", "#ffd166", "#ff2e63", "#7cc4ff", "#ffb347"];
  let particles = [];
  let rockets = [];
  let flashes = [];
  let fwRunning = false;
  let fwGen = 0;
  let showTimers = [];

  function fxScale() {
    return Math.max(0.7, Math.min(1.55, Math.min(width, height) / 760));
  }

  function ensureFwLoop() {
    if (!fwRunning) {
      fwRunning = true;
      const gen = fwGen;
      requestAnimationFrame((now) => fireworksLoop(now, gen));
    }
  }

  function stopFireworks() {
    fwGen += 1;
    showTimers.forEach((id) => clearTimeout(id));
    showTimers = [];
    particles = [];
    rockets = [];
    flashes = [];
    fwRunning = false;
    lastFw = 0;
    fctx.clearRect(0, 0, width, height);
  }

  function addBurst(x, y, baseColor) {
    const scale = fxScale();
    const primary = baseColor || palette[Math.floor(Math.random() * palette.length)];
    const secondary = palette[Math.floor(Math.random() * palette.length)];
    const count = Math.round((120 + Math.random() * 40) * Math.max(0.72, scale));
    const power = (6.4 + Math.random() * 2.6) * scale;
    const gravity = 0.028 + Math.random() * 0.022;

    // Яркая вспышка в центре взрыва
    flashes.push({ x, y, r: 12 * scale, maxR: 150 * scale, life: 1, color: primary });

    for (let i = 0; i < count; i++) {
      const innerRing = Math.random() < 0.3;
      const angle = Math.random() * Math.PI * 2;
      const speed = power * (innerRing ? 0.52 : 1) * (0.82 + Math.random() * 0.26);

      particles.push({
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.0055 + Math.random() * 0.0045,
        gravity,
        friction: 0.978,
        size: (2.0 + Math.random() * 2.1) * scale,
        color: Math.random() < 0.76 ? primary : secondary,
        twinkle: Math.random() < 0.25,
      });
    }

    ensureFwLoop();
  }

  function launchRocket() {
    const startX = width * (0.16 + Math.random() * 0.68);
    const targetX = startX + (Math.random() - 0.5) * width * 0.18;
    const targetY = height * (0.16 + Math.random() * 0.3);
    const color = palette[Math.floor(Math.random() * palette.length)];

    rockets.push({
      startX,
      startY: height + 8,
      targetX,
      targetY,
      x: startX,
      y: height + 8,
      p: 0,
      speed: 0.0125 + Math.random() * 0.0045,
      color,
    });

    ensureFwLoop();
  }

  function rocketPoint(r, p) {
    const e = 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 2.2);
    return {
      x: r.startX + (r.targetX - r.startX) * e,
      y: r.startY + (r.targetY - r.startY) * e,
    };
  }

  let lastFw = 0;

  function fireworksLoop(now, gen) {
    if (gen !== fwGen) return;
    const scale = fxScale();
    // Приводим скорость к 60 кадрам/с, чтобы салют одинаково выглядел
    // на 60, 120 и 144 Гц мониторах.
    const ts = typeof now === "number" ? now : performance.now();
    let step = lastFw ? (ts - lastFw) / 16.667 : 1;
    if (!(step > 0)) step = 1;
    step = Math.min(step, 3); // чтобы вкладка после паузы не «телепортировала» салют
    lastFw = ts;

    fctx.clearRect(0, 0, width, height);
    fctx.globalCompositeOperation = "lighter";
    fctx.lineCap = "round";

    // Вспышки от взрывов
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.life -= 0.055 * step;
      if (f.life <= 0) {
        flashes.splice(i, 1);
        continue;
      }
      const radius = f.r + (f.maxR - f.r) * (1 - f.life);
      const g = fctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius);
      g.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      g.addColorStop(0.35, f.color);
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      fctx.globalAlpha = f.life * 0.75;
      fctx.fillStyle = g;
      fctx.beginPath();
      fctx.arc(f.x, f.y, radius, 0, Math.PI * 2);
      fctx.fill();
    }

    // Ракеты с дымным шлейфом
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.p = Math.min(1, r.p + r.speed * step);
      const head = rocketPoint(r, r.p);
      const tail = rocketPoint(r, Math.max(0, r.p - 0.075));
      r.x = head.x;
      r.y = head.y;

      const grad = fctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      grad.addColorStop(0, "rgba(255, 255, 255, 0)");
      grad.addColorStop(1, r.color);
      fctx.globalAlpha = 0.95;
      fctx.strokeStyle = grad;
      fctx.lineWidth = 3.4 * scale;
      fctx.beginPath();
      fctx.moveTo(tail.x, tail.y);
      fctx.lineTo(head.x, head.y);
      fctx.stroke();

      fctx.globalAlpha = 1;
      fctx.fillStyle = "#ffffff";
      fctx.beginPath();
      fctx.arc(head.x, head.y, 2.6 * scale, 0, Math.PI * 2);
      fctx.fill();

      // Искры, осыпающиеся с ракеты
      const sparkCount = Math.max(1, Math.round(2 * step));
      for (let s = 0; s < sparkCount; s++) {
        particles.push({
          x: head.x + (Math.random() - 0.5) * 5,
          y: head.y + Math.random() * 8,
          px: head.x,
          py: head.y,
          vx: (Math.random() - 0.5) * 0.9,
          vy: 0.6 + Math.random() * 0.8,
          life: 0.55 + Math.random() * 0.3,
          decay: 0.026 + Math.random() * 0.018,
          gravity: 0.03,
          friction: 0.985,
          size: (1.1 + Math.random() * 1.4) * scale,
          color: Math.random() < 0.45 ? r.color : "#ffe0b0",
          twinkle: false,
        });
      }

      if (r.p >= 1) {
        addBurst(r.targetX, r.targetY, r.color);
        rockets.splice(i, 1);
      }
    }

    // Частицы взрывов
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.px = p.x;
      p.py = p.y;
      const fr = Math.pow(p.friction, step);
      p.vx *= fr;
      p.vy = p.vy * fr + p.gravity * step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.life -= p.decay * step;

      if (p.life <= 0 || p.y > height + 40) {
        particles.splice(i, 1);
        continue;
      }

      let alpha = Math.min(1, p.life * 1.25);
      if (p.twinkle && p.life < 0.45) {
        alpha *= 0.35 + Math.random() * 0.65;
      }

      const trail = 1.7 * Math.min(step, 2);
      fctx.globalAlpha = alpha;
      fctx.strokeStyle = p.color;
      fctx.lineWidth = p.size;
      fctx.beginPath();
      fctx.moveTo(p.x - p.vx * trail, p.y - p.vy * trail);
      fctx.lineTo(p.x, p.y);
      fctx.stroke();
    }

    fctx.globalAlpha = 1;
    fctx.globalCompositeOperation = "source-over";

    if (particles.length > 0 || rockets.length > 0 || flashes.length > 0) {
      requestAnimationFrame((n) => fireworksLoop(n, gen));
    } else {
      fwRunning = false;
      lastFw = 0;
      fctx.clearRect(0, 0, width, height);
    }
  }

  function launchShow(count = 10) {
    for (let i = 0; i < count; i++) {
      const id = setTimeout(() => launchRocket(), i * 300 + Math.random() * 180);
      showTimers.push(id);
    }
  }

  /* ================= Летящие сердечки и снежинки ================= */
  const floaters = document.getElementById("floaters");
  const floaterEmoji = ["❤️", "❤️", "❤️", "❄️", "✨", "🤍", "💙", "🎄"];
  let floaterTimer = null;

  function spawnFloater() {
    const el = document.createElement("span");
    el.className = "floater";
    el.textContent = floaterEmoji[Math.floor(Math.random() * floaterEmoji.length)];
    el.style.left = Math.random() * 96 + "vw";
    el.style.fontSize = 14 + Math.random() * 20 + "px";
    el.style.setProperty("--dx", (Math.random() - 0.5) * 120 + "px");
    el.style.setProperty("--rot", (Math.random() - 0.5) * 70 + "deg");
    el.style.animationDuration = 8 + Math.random() * 5 + "s";
    floaters.appendChild(el);
    el.addEventListener("animationend", () => el.remove(), { once: true });
  }

  function startFloaters() {
    if (floaterTimer || reduceMotion) return;
    spawnFloater();
    floaterTimer = setInterval(spawnFloater, 650);
  }

  function stopFloaters() {
    if (floaterTimer) {
      clearInterval(floaterTimer);
      floaterTimer = null;
    }
    floaters.innerHTML = "";
  }

  /* ================= Переключение экранов ================= */
  const screenStart = document.getElementById("screenStart");
  const screenLetter = document.getElementById("screenLetter");
  const screenQuiz = document.getElementById("screenQuiz");
  const yesBtn = document.getElementById("yesBtn");
  const noBtn = document.getElementById("noBtn");
  const fireworksBtn = document.getElementById("fireworksBtn");
  const notAllBtn = document.getElementById("notAllBtn");

  let screenTimer = null;

  function showScreen(id, immediate = false) {
    const next = document.getElementById(id);
    const current = document.querySelector(".screen.active");
    if (!next || current === next) return;

    clearTimeout(screenTimer);
    // Убираем «зависшие» экраны от предыдущих быстрых переходов
    document.querySelectorAll(".screen.leaving").forEach((el) => {
      if (el !== current) el.classList.remove("leaving");
    });

    if (!current || immediate) {
      if (current) current.classList.remove("active", "leaving");
      next.classList.add("active");
      window.scrollTo(0, 0);
      return;
    }

    current.classList.add("leaving");
    current.classList.remove("active");
    screenTimer = setTimeout(() => {
      current.classList.remove("leaving");
      next.classList.add("active");
      window.scrollTo(0, 0);
    }, 300);
  }

  function openLetter() {
    if (noBtn.classList.contains("dodging")) noBtn.remove();
    stopFireworks();
    showScreen("screenLetter");
    startFloaters();
  }

  fireworksBtn.addEventListener("click", () => launchShow(12));

  /* ================= Убегающие кнопки ================= */
  const DODGE_COOLDOWN = 350;
  const DODGE_MARGIN = 28;
  const pointer = { x: -9999, y: -9999 };
  let quizDodger = null;

  function createDodger(btn, options = {}) {
    let last = -Infinity;

    function dodge() {
      const now = performance.now();
      if (now - last < DODGE_COOLDOWN) return false;
      last = now;

      const rect = btn.getBoundingClientRect();
      const oldCx = rect.left + rect.width / 2;
      const oldCy = rect.top + rect.height / 2;

      if (!btn.classList.contains("dodging")) {
        // Переносим кнопку в body, чтобы position: fixed считался от окна,
        // а не от карточки с backdrop-filter / transform.
        document.body.appendChild(btn);
        btn.style.left = rect.left + "px";
        btn.style.top = rect.top + "px";
        if (options.lockSize) {
          // Кнопкам-ответам фиксируем размер, чтобы они не менялись при перелёте.
          // Кнопке «Нет» ширину не фиксируем — она растёт под новую надпись.
          btn.style.width = rect.width + "px";
          btn.style.minHeight = rect.height + "px";
        }
        btn.classList.add("dodging");
      }

      if (typeof options.onDodge === "function") options.onDodge(btn);

      const btnW = btn.offsetWidth || rect.width || 110;
      const btnH = btn.offsetHeight || rect.height || 50;
      const pad = 14;
      const topSafe = 48;
      const maxX = Math.max(pad, window.innerWidth - btnW - pad);
      const maxY = Math.max(topSafe, window.innerHeight - btnH - pad);
      const minDist = Math.min(window.innerWidth, window.innerHeight) * 0.35;

      // Выбираем место подальше и от курсора, и от прежней позиции,
      // чтобы кнопка не телепортировалась под курсор и не срабатывала повторно.
      let best = null;
      let bestScore = -1;
      for (let i = 0; i < 24; i++) {
        const x = pad + Math.random() * (maxX - pad);
        const y = topSafe + Math.random() * (maxY - topSafe);
        const cx = x + btnW / 2;
        const cy = y + btnH / 2;
        const dOld = Math.hypot(cx - oldCx, cy - oldCy);
        const dPtr = Math.hypot(cx - pointer.x, cy - pointer.y);
        const score = Math.min(dOld, dPtr * 1.2);
        if (score > bestScore) {
          bestScore = score;
          best = { x, y };
        }
        if (dOld > minDist && dPtr > minDist) break;
      }

      btn.style.left = Math.round(best.x) + "px";
      btn.style.top = Math.round(best.y) + "px";
      return true;
    }

    btn.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        const t = e.touches[0];
        if (t) {
          pointer.x = t.clientX;
          pointer.y = t.clientY;
        }
        dodge();
      },
      { passive: false }
    );

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      dodge();
    });

    return {
      btn,
      dodge,
      reset() {
        last = -Infinity;
      },
      near(x, y) {
        if (!btn.isConnected) return false;
        const r = btn.getBoundingClientRect();
        return (
          x >= r.left - DODGE_MARGIN &&
          x <= r.right + DODGE_MARGIN &&
          y >= r.top - DODGE_MARGIN &&
          y <= r.bottom + DODGE_MARGIN
        );
      },
    };
  }

  /* ================= Убегающая кнопка «Нет» ================= */
  const noTexts = ["Нет", "Точно нет?", "Подумай ещё :)", "Ну пожалуйста ❤️", "Ладно, жми «Да»"];
  let dodges = 0;

  const noBtnDodger = createDodger(noBtn, {
    onDodge: () => {
      dodges += 1;
      noBtn.textContent = noTexts[Math.min(dodges, noTexts.length - 1)];
    },
  });

  function resetNoBtn() {
    noBtn.style.left = "";
    noBtn.style.top = "";
    noBtn.style.width = "";
    noBtn.style.minHeight = "";
    noBtn.classList.remove("dodging");
    noBtn.textContent = noTexts[0];
    dodges = 0;
    yesBtn.insertAdjacentElement("afterend", noBtn);
    noBtnDodger.reset();
  }

  yesBtn.addEventListener("click", openLetter);

  // Реагируем на приближение курсора, а не на pointerenter:
  // так кнопки не «залипают» и не пролистывают все надписи разом.
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;

      if (screenStart.classList.contains("active") && noBtnDodger.near(e.clientX, e.clientY)) {
        noBtnDodger.dodge();
      }

      if (
        screenQuiz.classList.contains("active") &&
        quizDodger &&
        quizDodger.near(e.clientX, e.clientY)
      ) {
        quizDodger.dodge();
      }
    },
    { passive: true }
  );

  /* ================= Викторина ================= */
  const quizTop = document.getElementById("quizTop");
  const quizQuestion = document.getElementById("quizQuestion");
  const quizAnswers = document.getElementById("quizAnswers");
  const wrongMsg = document.getElementById("wrongMsg");
  const nextBtn = document.getElementById("nextBtn");
  const wishInput = document.getElementById("wishInput");
  const sendWishBtn = document.getElementById("sendWishBtn");
  const restartBtn = document.getElementById("restartBtn");

  const QUESTIONS = [
    {
      top: "НАЧНЁМ С ПРОСТОГО",
      question: "Какого цвета у тебя волосы?",
      answers: ["ванючие", "русые", "какашечные", "блондинка"],
      correct: [1],
    },
    {
      top: "НАЧНЁМ С ПРОСТОГО",
      question: "А у меня?",
      answers: ["самые красивые", "привлекательные", "Светлые", "ванючие"],
      correct: [0, 1, 2],
      dodge: 3,
    },
    {
      top: "ВОПРОС ПОСЛОЖНЕЕ",
      question: "На какой планете мы живём?",
      answers: ["Земля", "Марс", "TON-618", "На Юпитере"],
      correct: [0],
    },
  ];

  let questionIndex = 0;
  let afterInter = "question"; // "question" | "wish"
  let quizLocked = false;
  let quizTimers = [];

  function clearQuizTimers() {
    quizTimers.forEach((id) => clearTimeout(id));
    quizTimers = [];
  }

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    quizTimers.push(id);
  }

  function hideWrong() {
    wrongMsg.classList.remove("show");
  }

  function clearDodgeAnswers() {
    document.querySelectorAll(".answer-btn.dodging").forEach((el) => el.remove());
    quizDodger = null;
  }

  function handleAnswer(btn, index) {
    if (quizLocked) return;
    const q = QUESTIONS[questionIndex];

    if (q.correct.includes(index)) {
      quizLocked = true;
      hideWrong();
      clearDodgeAnswers();
      btn.classList.add("correct");
      later(() => {
        btn.classList.remove("correct");
        afterInter = questionIndex === QUESTIONS.length - 1 ? "wish" : "question";
        showScreen("screenInter");
      }, 1150);
    } else {
      quizLocked = true;
      btn.classList.add("wrong");
      later(() => wrongMsg.classList.add("show"), 300);
      later(() => {
        btn.classList.remove("wrong");
        quizLocked = false;
      }, 950);
    }
  }

  function renderQuestion() {
    clearQuizTimers();
    clearDodgeAnswers();
    quizLocked = false;
    hideWrong();

    const q = QUESTIONS[questionIndex];
    quizTop.textContent = q.top;
    quizQuestion.textContent = q.question;
    quizAnswers.innerHTML = "";

    q.answers.forEach((text, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "answer-btn";
      btn.dataset.index = String(i);

      const num = document.createElement("span");
      num.className = "answer-num";
      num.textContent = String(i + 1);

      const label = document.createElement("span");
      label.className = "answer-text";
      label.textContent = text;

      btn.append(num, label);

      if (q.dodge === i) {
        quizDodger = createDodger(btn, { lockSize: true });
      } else {
        btn.addEventListener("click", () => handleAnswer(btn, i));
      }

      quizAnswers.appendChild(btn);
    });
  }

  notAllBtn.addEventListener("click", () => {
    stopFireworks();
    stopFloaters();
    questionIndex = 0;
    afterInter = "question";
    renderQuestion();
    showScreen("screenQuiz");
  });

  nextBtn.addEventListener("click", () => {
    if (afterInter === "wish") {
      wishInput.value = "";
      updateSendState();
      showScreen("screenWish");
      if (window.matchMedia("(pointer: fine)").matches) {
        setTimeout(() => wishInput.focus(), 350);
      }
    } else {
      questionIndex += 1;
      renderQuestion();
      showScreen("screenQuiz");
    }
  });

  function updateSendState() {
    sendWishBtn.disabled = wishInput.value.trim().length === 0;
  }

  wishInput.addEventListener("input", updateSendState);

  sendWishBtn.addEventListener("click", () => {
    if (!wishInput.value.trim()) return;
    showScreen("screenFinal");
  });

  restartBtn.addEventListener("click", () => {
    clearQuizTimers();
    clearDodgeAnswers();
    questionIndex = 0;
    afterInter = "question";
    quizLocked = false;
    hideWrong();
    quizAnswers.innerHTML = "";
    wishInput.value = "";
    updateSendState();
    stopFireworks();
    stopFloaters();
    resetNoBtn();
    showScreen("screenStart");
  });

  /* ================= Ресайз и запуск ================= */
  function clampNoBtn() {
    if (!noBtn.classList.contains("dodging") || !noBtn.isConnected) return;
    const btnW = noBtn.offsetWidth || 110;
    const btnH = noBtn.offsetHeight || 50;
    const pad = 14;
    const topSafe = 44;
    const x = Math.min(
      Math.max(parseFloat(noBtn.style.left) || 0, pad),
      Math.max(pad, window.innerWidth - btnW - pad)
    );
    const y = Math.min(
      Math.max(parseFloat(noBtn.style.top) || 0, topSafe),
      Math.max(topSafe, window.innerHeight - btnH - pad)
    );
    noBtn.style.left = Math.round(x) + "px";
    noBtn.style.top = Math.round(y) + "px";
  }

  function handleResize() {
    width = window.innerWidth;
    height = window.innerHeight;
    sizeCanvas(snowCanvas, sctx);
    sizeCanvas(fwCanvas, fctx);
    makeFlakes();
    drawSnow();
    clampNoBtn();
  }

  window.addEventListener("resize", handleResize);
  handleResize();
  requestAnimationFrame(snowLoop);
})();
