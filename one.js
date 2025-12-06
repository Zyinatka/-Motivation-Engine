// ======= Minimal app logic (single-file) =======
// Features implemented:
// - tasks with localStorage
// - visible progress bar
// - pomodoro timer (custom minutes)
// - achievements / level up
// - diary quick-save
// - browser notifications (permission asked)
// - reminder by time
// - confetti animation when task completed

/* ---------- Helpers ---------- */
const qs = (s) => document.querySelector(s);
const qsa = (s) => document.querySelectorAll(s);

// state
const state = {
  tasks: JSON.parse(localStorage.getItem("me_tasks") || "[]"),
  level: Number(localStorage.getItem("me_level") || 1),
  xp: Number(localStorage.getItem("me_xp") || 0),
  diary: JSON.parse(localStorage.getItem("me_diary") || "{}"),
  pom: { running: false, remaining: 25 * 60, interval: null, phase: "work" },
};

const taskList = qs("#taskList");
const newTaskInput = qs("#newTaskInput");
const addTaskBtn = qs("#addTaskBtn");
const progressFill = qs("#progressFill");
const percentLabel = qs("#percentLabel");
const doneCountEl = qs("#doneCount");
const totalCountEl = qs("#totalCount");
const todayCountEl = qs("#todayCount");
const streakEl = qs("#streak");
const timeDisplay = qs("#timeDisplay");
const startBtn = qs("#startBtn");
const pauseBtn = qs("#pauseBtn");
const stopBtn = qs("#stopBtn");
const workMinInput = qs("#workMin");
const phaseEl = qs("#phase");
const diaryEl = qs("#diary");
const saveDiaryBtn = qs("#saveDiary");
const diaryDate = qs("#diaryDate");
const levelEl = qs("#level");
const levelFill = qs("#levelFill");
const achList = qs("#achList");
const percentLabelText = qs("#percentLabel");
const longGoal = qs("#longGoal");
const reminderTime = qs("#reminderTime");
const setReminder = qs("#setReminder");
const confettiCanvas = qs("#confetti");

function saveState() {
  localStorage.setItem("me_tasks", JSON.stringify(state.tasks));
  localStorage.setItem("me_level", state.level);
  localStorage.setItem("me_xp", state.xp);
  localStorage.setItem("me_diary", JSON.stringify(state.diary));
}

function formatTime(s) {
  const m = Math.floor(s / 60)
    .toString()
    .padStart(2, "0");
  const ss = (s % 60).toString().padStart(2, "0");
  return `${m}:${ss}`;
}

function renderTasks() {
  taskList.innerHTML = "";
  state.tasks.forEach((t, i) => {
    const el = document.createElement("div");
    el.className = "task";
    el.innerHTML = `
  <input type="checkbox" ${t.done ? "checked" : ""} data-i="${i}">
  <div class="meta">
  <div class="title">${escapeHtml(t.title)}</div>
  <div class="small">${t.note || ""} ${
      t.deadline ? " · дедлайн: " + t.deadline : ""
    }</div>
  </div>
  <div>
  <button class="btn" data-i="${i}">Complete</button>
  </div>
  `;
    taskList.appendChild(el);
  });
  attachTaskHandlers();
  updateProgress();
}

function escapeHtml(s) {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function attachTaskHandlers() {
  qsa(".task input[type=checkbox]").forEach((cb) => {
    cb.onchange = (e) => {
      const i = Number(cb.dataset.i);
      state.tasks[i].done = cb.checked;
      state.tasks[i].completedAt = cb.checked ? Date.now() : null;
      saveState();
      renderTasks();
      if (cb.checked) onTaskComplete(state.tasks[i]);
    };
  });
  qsa(".task .btn").forEach((b) => {
    b.onclick = (e) => {
      const i = Number(b.dataset.i);
      state.tasks[i].done = true;
      state.tasks[i].completedAt = Date.now();
      saveState();
      renderTasks();
      onTaskComplete(state.tasks[i]);
    };
  });
}

function updateProgress() {
  const total = state.tasks.length;
  const done = state.tasks.filter((t) => t.done).length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  progressFill.style.width = percent + "%";
  percentLabel.innerText = percent + "%";
  doneCountEl.innerText = done;
  totalCountEl.innerText = total;
  todayCountEl.innerText = state.tasks.filter((t) =>
    isToday(t.createdAt)
  ).length;
  // level xp
  levelEl.innerText = state.level;
  levelFill.style.width = Math.min(100, state.xp) + "%";
}

function onTaskComplete(task) {
  // give xp
  state.xp += 10;
  if (state.xp >= 100) {
    state.level++;
    state.xp -= 100;
    showToast("Level up! 🎉");
  }
  saveState();
  renderAchievements();
  playConfetti();
  notify(`Тапшырма аткарылды: ${task.title}`, {
    body: "Жакшы жумуш! Бир белек алдың.",
  });
  // small reward animation
  showMiniReward(task.title);
}

function isToday(ts) {
  if (!ts) return false;
  const d = new Date(ts);
  const n = new Date();
  return (
    d.getFullYear() === n.getFullYear() &&
    d.getMonth() === n.getMonth() &&
    d.getDate() === n.getDate()
  );
}

// ---------- Achievements / visual rewards ----------
function renderAchievements() {
  achList.innerHTML = "";
  const base = [];
  base.push({ title: "First Task", unlocked: state.tasks.length > 0 });
  base.push({
    title: "5 Tasks",
    unlocked: state.tasks.filter((t) => t.done).length >= 5,
  });
  base.push({ title: "Streak 7", unlocked: false });
  base.forEach((a) => {
    const b = document.createElement("div");
    b.className = "badge";
    b.innerText = a.unlocked ? "🏆 " + a.title : "🔒 " + a.title;
    achList.appendChild(b);
  });
}

function showMiniReward(title) {
  // small animated toast inside page
  const el = document.createElement("div");
  el.style.position = "fixed";
  el.style.right = "20px";
  el.style.bottom = "20px";
  el.style.background = "linear-gradient(90deg,var(--accent),var(--accent-2))";
  el.style.color = "white";
  el.style.padding = "12px 16px";
  el.style.borderRadius = "12px";
  el.style.boxShadow = "0 8px 30px rgba(79,70,229,0.18)";
  el.innerText = `+10 XP — ${title}`;
  document.body.appendChild(el);
  setTimeout(() => {
    el.style.transition = "transform .5s,opacity .5s";
    el.style.transform = "translateY(30px)";
    el.style.opacity = "0";
  }, 1700);
  setTimeout(() => el.remove(), 2300);
}

// ---------- Diary ----------
function loadDiary() {
  const today = new Date().toISOString().slice(0, 10);
  diaryDate.innerText = today;
  diaryEl.value = state.diary[today] || "";
}
saveDiaryBtn.onclick = () => {
  const today = new Date().toISOString().slice(0, 10);
  state.diary[today] = diaryEl.value;
  saveState();
  showToast("Diary saved ✍️");
};

// ---------- Add task ----------
addTaskBtn.onclick = () => {
  const v = newTaskInput.value.trim();
  if (!v) return showToast("Задача пустая");
  const t = { title: v, note: "", done: false, createdAt: Date.now() };
  state.tasks.push(t);
  newTaskInput.value = "";
  saveState();
  renderTasks();
  showToast("Task added");
};
qs("#clearDone").onclick = () => {
  state.tasks = state.tasks.filter((t) => !t.done);
  saveState();
  renderTasks();
  showToast("Done cleaned");
};
qs("#exportBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(state.tasks, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "tasks.json";
  a.click();
  URL.revokeObjectURL(url);
};

// ---------- Pomodoro ----------
function startPom() {
  if (state.pom.running) return;
  const mins = Number(workMinInput.value) || 25;
  state.pom.remaining = mins * 60;
  state.pom.phase = "work";
  phaseEl.innerText = "Work";
  state.pom.running = true;
  state.pom.interval = setInterval(() => {
    state.pom.remaining--;
    timeDisplay.innerText = formatTime(state.pom.remaining);
    if (state.pom.remaining <= 0) {
      clearInterval(state.pom.interval);
      state.pom.running = false;
      onPomEnd();
    }
  }, 1000);
}

function pausePom() {
  if (state.pom.interval) {
    clearInterval(state.pom.interval);
    state.pom.running = false;
    showToast("Paused");
  }
}
function stopPom() {
  if (state.pom.interval) {
    clearInterval(state.pom.interval);
  }
  state.pom.running = false;
  state.pom.remaining = Number(workMinInput.value || 25) * 60;
  timeDisplay.innerText = formatTime(state.pom.remaining);
  phaseEl.innerText = "Work";
}
function onPomEnd() {
  showToast("Pomodoro finished — small break! ✨");
  notify("Pomodoro finished", { body: "Отдохни 5 минут" });
  playConfetti();
  state.xp += 5;
  saveState();
  renderAchievements();
}

startBtn.onclick = startPom;
pauseBtn.onclick = pausePom;
stopBtn.onclick = stopPom;

// ---------- Notifications ----------
function ensureNotifications() {
  if ("Notification" in window) {
    if (Notification.permission === "default") Notification.requestPermission();
  }
}
function notify(title, opts) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, opts);
  }
}

// ---------- Reminder by time ----------
setReminder.onclick = () => {
  const t = reminderTime.value;
  if (!t) return showToast("Выберите время");
  localStorage.setItem("me_reminder", t);
  scheduleReminder(t);
  showToast("Reminder set " + t);
};
function scheduleReminder(timeStr) {
  // simple daily check
  localStorage.setItem("me_reminder", timeStr);
}

// check every minute
setInterval(() => {
  const now = new Date();
  const cur = now.toTimeString().slice(0, 5);
  const saved = localStorage.getItem("me_reminder");
  if (saved && saved === cur) {
    notify("Напоминание от Motivation Engine", {
      body: "Время проверить задачи!",
    });
    showBanner("Напоминание: проверяй свои задачи — время " + cur);
  }
  // check tasks close to deadline (simple: tasks with deadline == today show banner)
  const soon = state.tasks.filter(
    (t) =>
      t.deadline &&
      t.deadline === new Date().toISOString().slice(0, 10) &&
      !t.done
  );
  if (soon.length)
    showBanner("Кээде дедлайн жакында — " + soon.length + " нерсе жасала элек");
}, 60000);

// ---------- Banner / toasts ----------
function showBanner(text) {
  const b = document.createElement("div");
  b.style.position = "fixed";
  b.style.left = "50%";
  b.style.transform = "translateX(-50%)";
  b.style.top = "18px";
  b.style.background = "#fff";
  b.style.border = "1px solid #eef2ff";
  b.style.padding = "12px 16px";
  b.style.borderRadius = "12px";
  b.style.boxShadow = "0 8px 30px rgba(2,6,23,0.06)";
  b.innerText = text;
  document.body.appendChild(b);
  setTimeout(() => {
    b.style.transition = "opacity .6s, transform .6s";
    b.style.opacity = "0";
    b.style.transform = "translateX(-50%) translateY(-10px)";
  }, 2800);
  setTimeout(() => b.remove(), 3400);
}
function showToast(text) {
  showBanner(text);
}

// ---------- Confetti (simple) ----------
function playConfetti() {
  const w = (confettiCanvas.width = window.innerWidth);
  const h = (confettiCanvas.height = window.innerHeight);
  const ctx = confettiCanvas.getContext("2d");
  const pieces = [];
  for (let i = 0; i < 90; i++) {
    pieces.push({
      x: Math.random() * w,
      y: Math.random() * -h * 0.5,
      vy: 2 + Math.random() * 4,
      r: Math.random() * 6 + 4,
      c: ["#ff7ab6", "#ffd66b", "#7af5ff", "#9b8cff"][
        Math.floor(Math.random() * 4)
      ],
      rot: Math.random() * 360,
    });
  }
  let t = 0;
  function loop() {
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      p.y += p.vy;
      p.x += Math.sin(t / 10 + p.r);
      p.rot += 4;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6);
      ctx.restore();
    }
    t++;
    if (t < 140) requestAnimationFrame(loop);
    else ctx.clearRect(0, 0, w, h);
  }
  loop();
}

// ---------- tiny util: notify when overdue (simple) ----------
function checkOverdueAndRemind() {
  const overdue = state.tasks.filter(
    (t) => t.deadline && !t.done && new Date(t.deadline) < new Date()
  );
  if (overdue.length) {
    notify("Overdue tasks", {
      body: overdue.length + " tasks overdue — держись!",
    });
    showBanner("Сенде overdue: " + overdue.length);
  }
}
setInterval(checkOverdueAndRemind, 1000 * 60 * 15);

// ---------- small UI for long goal ----------
longGoal.addEventListener("click", () => {
  const g = prompt("Напиши крупный максат (мысалы: Английский +30 күн)");
  if (g) {
    longGoal.innerText = g;
    localStorage.setItem("me_longGoal", g);
    showToast("Saved");
  }
});

// ---------- init ----------
function init() {
  renderTasks();
  renderAchievements();
  loadDiary();
  ensureNotifications();
  const lg = localStorage.getItem("me_longGoal");
  if (lg) longGoal.innerText = lg;
  percentLabelText.innerText = "0%"; // restore xp
  state.level = Number(localStorage.getItem("me_level") || 1);
  state.xp = Number(localStorage.getItem("me_xp") || 0);
  updateProgress(); // set default pom
  timeDisplay.innerText = formatTime(state.pom.remaining);
  const savedReminder = localStorage.getItem("me_reminder");
  if (savedReminder) reminderTime.value = savedReminder;
  setTimeout(() => {
    checkOverdueAndRemind();
  }, 2000);
}
init();

// ---------- small UX niceties: request Notification permission on first interaction ----------
document.addEventListener("click", function onFirst() {
  ensureNotifications();
  document.removeEventListener("click", onFirst);
});

// reset achievements
qs("#resetAch").onclick = () => {
  localStorage.removeItem("me_level");
  localStorage.removeItem("me_xp");
  state.level = 1;
  state.xp = 0;
  saveState();
  renderAchievements();
  updateProgress();
  showToast("Achievements reset");
};

// small helper for responsive touch
window.addEventListener("resize", () => {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
});
