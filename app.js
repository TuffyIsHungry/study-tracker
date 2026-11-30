'use strict';

/* =========================================================
   StudyQuest: study timer, streaks, daily goals, XP.
   All data lives in localStorage on the phone.
   ========================================================= */

const APP_VERSION = '1.0.0';
const STORE_KEY = 'studyquest.v1';

// XP rules (shown to the user on the Stats screen)
const XP_GOAL_BONUS = 50;      // reaching the daily goal
const XP_STREAK_PER_DAY = 5;   // per day of streak, on each streak day
const XP_STREAK_CAP = 100;     // max streak bonus per day
const MIN_SESSION_MS = 60 * 1000;

const COLORS = ['#6C9BFF', '#4CD7A0', '#FF7B7B', '#B88CFF', '#F27BC4', '#4FD1E8', '#FFB547', '#A3E36B', '#FF9F6B', '#9AA5C8'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WD_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TITLES = [
  [1, 'Freshman'], [3, 'Note taker'], [5, 'Problem solver'], [8, 'Lab regular'],
  [12, 'Scholar'], [16, 'Exam slayer'], [20, 'Theorem tamer'], [25, 'Professor'], [30, 'Legend'],
];

const ICONS = {
  flame: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5c1.9 3.1 6 6 6 11a6 6 0 0 1-12 0c0-2.6 1.3-4.4 2.5-5.7.2 2 1.1 3.3 2.2 3.7-.5-3.2.1-6.1 1.3-9z"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
};

/* ---------------- Small helpers ---------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const DAY_MS = 86400000;
const pad = (n) => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = (n) => Math.round(n).toLocaleString('en-US');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function fmtDur(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}
function fmtCompact(sec) {
  if (sec >= 3600) return `${(sec / 3600).toFixed(1).replace(/\.0$/, '')}h`;
  return `${Math.floor(sec / 60)}m`;
}
function fmtClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return h ? `${h}:${pad(m)}:${pad(ss)}` : `${pad(m)}:${pad(ss)}`;
}
const fmtTime = (ts) => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/* Day keys ("2026-11-30"). A new day starts at settings.dayStartHour,
   so a session at 1am still counts for the evening before. */
const fmtKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function dateKey(ts) { return fmtKey(new Date(ts - state.settings.dayStartHour * 3600000)); }
function keyToDate(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(key, n) { const d = keyToDate(key); d.setDate(d.getDate() + n); return fmtKey(d); }
function daysBetween(a, b) { return Math.round((keyToDate(b) - keyToDate(a)) / DAY_MS); }
function weekdayIdx(key) { return (keyToDate(key).getDay() + 6) % 7; } // 0 = Monday
const todayKey = () => dateKey(Date.now());

function fmtDayLong(key) { const d = keyToDate(key); return `${WEEKDAYS[weekdayIdx(key)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; }
function fmtDayShort(key) { const d = keyToDate(key); return `${WD_SHORT[weekdayIdx(key)]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; }
function relDay(key, long = false) {
  const t = todayKey();
  if (key === t) return 'Today';
  if (key === addDays(t, -1)) return 'Yesterday';
  return long ? fmtDayLong(key) : fmtDayShort(key);
}

/* ---------------- State ---------------- */

function defaultState() {
  return {
    version: 1,
    firstDay: null,
    courses: [
      { id: 'analysis', name: 'Analysis', color: '#6C9BFF' },
      { id: 'programming', name: 'Programming', color: '#4CD7A0' },
      { id: 'physics', name: 'Physics', color: '#FF7B7B' },
      { id: 'linalg', name: 'Linear algebra', color: '#B88CFF' },
      { id: 'aicc', name: 'AICC', color: '#F27BC4' },
    ],
    sessions: [],          // {id, courseId, start, end, duration (sec), mode, pomodoros, manual}
    settings: {
      goals: [120, 120, 120, 120, 120, 60, 60], // minutes, Monday..Sunday (0 = rest day)
      streakMin: 60,                            // minutes needed for a day to count
      pomodoro: { work: 25, short: 5, long: 15, every: 4 },
      dayStartHour: 4,
      keepAwake: true,
      sound: true,
      lastCourse: 'analysis',
      lastMode: 'free',
    },
    days: {},       // dateKey -> {goal, streakMin}: settings frozen once the day is over
    overrides: {},  // dateKey -> goal minutes for one specific day
    celebrated: {}, // dateKey -> true once the goal confetti has played
    seenLevel: 1,
    installHintDismissed: false,
    timer: null,
  };
}

function migrate(s) {
  const d = defaultState();
  return {
    ...d,
    ...s,
    settings: { ...d.settings, ...(s.settings || {}), pomodoro: { ...d.settings.pomodoro, ...((s.settings || {}).pomodoro || {}) } },
    days: s.days || {},
    overrides: s.overrides || {},
    celebrated: s.celebrated || {},
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? migrate(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    toast('Couldn’t save. Your phone’s storage may be full.');
  }
}

let state = load();
const ui = {
  tab: 'today',
  timerOpen: !!state.timer,
  sheetOpen: false,
  statsPeriod: 'week',
  historyDays: 30,
  selectedDay: null,
  lastMinute: -1,
  lastDay: null,
  editing: null,
  editColor: null,
  renderedTab: null,
};

/* ---------------- Courses ---------------- */

function courseOf(id) {
  return state.courses.find((c) => c.id === id) || { id, name: 'Deleted course', color: '#5A6385', archived: true };
}
const activeCourses = () => state.courses.filter((c) => !c.archived);
function defaultCourseId() {
  const active = activeCourses();
  return (active.find((c) => c.id === state.settings.lastCourse) || active[0] || {}).id;
}
function orderedEntries(byCourse) {
  const order = (id) => { const i = state.courses.findIndex((c) => c.id === id); return i < 0 ? 999 : i; };
  return Object.keys(byCourse)
    .filter((id) => byCourse[id].sec > 0)
    .sort((a, b) => order(a) - order(b))
    .map((id) => [courseOf(id), byCourse[id]]);
}

/* ---------------- Goals, streaks, XP ---------------- */

const weekdayGoal = (key) => state.settings.goals[weekdayIdx(key)];
function dayGoal(key) {
  if (key in state.overrides) return state.overrides[key];
  if (state.days[key]) return state.days[key].goal;
  return weekdayGoal(key);
}
function dayStreakMin(key) {
  return state.days[key] ? state.days[key].streakMin : state.settings.streakMin;
}
function ringScale(key) {
  const g = dayGoal(key);
  return (g > 0 ? g : Math.max(dayStreakMin(key), 30)) * 60;
}

// Freeze the goal and streak minimum of every finished day, so changing
// settings later doesn't rewrite your past.
function snapshotPastDays() {
  if (!state.firstDay) return;
  const today = todayKey();
  let k = state.firstDay;
  let guard = 0;
  while (k < today && guard++ < 5000) {
    if (!state.days[k]) state.days[k] = { goal: weekdayGoal(k), streakMin: state.settings.streakMin };
    k = addDays(k, 1);
  }
}

function ensureFirstDay() {
  let first = state.firstDay || todayKey();
  for (const s of state.sessions) {
    const k = dateKey(s.start);
    if (k < first) first = k;
  }
  state.firstDay = first;
  snapshotPastDays();
}

const emptyDay = () => ({ total: 0, count: 0, byCourse: {} });

function buildDayTotals() {
  const map = new Map();
  const add = (key, cid, sec, n) => {
    let d = map.get(key);
    if (!d) { d = emptyDay(); map.set(key, d); }
    d.total += sec;
    d.count += n;
    const b = d.byCourse[cid] || (d.byCourse[cid] = { sec: 0, n: 0 });
    b.sec += sec;
    b.n += n;
  };
  for (const s of state.sessions) add(dateKey(s.start), s.courseId, s.duration, 1);
  const t = state.timer;
  if (t) add(dateKey(t.sessionStart), t.courseId, timerStudyMs(t, Date.now()) / 1000, 0);
  return map;
}

/* Walk every day from the first one to today.
   - A day "counts" when you studied at least the streak minimum.
   - A rest day (goal 0) that doesn't count leaves the streak as it is.
   - Today never breaks the streak: it's still in progress. */
function computeProgress(totals) {
  const today = todayKey();
  let k = state.firstDay || today;
  let streak = 0, best = 0, xp = 0, guard = 0;
  while (k <= today && guard++ < 5000) {
    const sec = totals.get(k)?.total || 0;
    const goal = dayGoal(k);
    const counts = sec > 0 && sec >= dayStreakMin(k) * 60;
    xp += Math.floor(sec / 60);
    if (goal > 0 && sec >= goal * 60) xp += XP_GOAL_BONUS;
    if (counts) {
      streak += 1;
      best = Math.max(best, streak);
      xp += Math.min(XP_STREAK_PER_DAY * streak, XP_STREAK_CAP);
    } else if (goal !== 0 && k !== today) {
      streak = 0;
    }
    k = addDays(k, 1);
  }
  const todaySec = totals.get(today)?.total || 0;
  const todayCounts = todaySec > 0 && todaySec >= dayStreakMin(today) * 60;
  return { streak, best, xp, todayCounts };
}

// Level L starts at 50·L·(L−1) XP: level 2 at 100, 3 at 300, 4 at 600, …
const xpForLevel = (L) => 50 * L * (L - 1);
const levelFromXp = (xp) => Math.max(1, Math.floor((1 + Math.sqrt(1 + 0.08 * xp)) / 2 + 1e-9));
function titleFor(level) {
  let t = TITLES[0][1];
  for (const [min, name] of TITLES) if (level >= min) t = name;
  return t;
}
function levelInfo(xp) {
  const level = levelFromXp(xp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, title: titleFor(level), into: xp - base, need: next - base, pct: (xp - base) / (next - base) };
}

/* ---------------- Timer ----------------
   timer = { courseId, mode: 'free'|'pomodoro', sessionStart,
             studyMs      study time from finished pomodoros,
             phase        'study' | 'break',
             phaseNo      pomodoro number,
             phaseAcc     ms spent in this phase before the current run,
             runStart     timestamp of the current run, null when paused/waiting,
             waiting      a phase ended and waits for a tap,
             pomos        finished pomodoros }
   Everything is computed from timestamps, so the timer keeps going
   correctly even when iOS closes the app in the background. */

function timerPhaseLen(t) {
  if (t.mode !== 'pomodoro') return Infinity;
  const p = state.settings.pomodoro;
  if (t.phase === 'study') return p.work * 60000;
  return (t.phaseNo % p.every === 0 ? p.long : p.short) * 60000;
}
const timerPhaseElapsed = (t, now) => t.phaseAcc + (t.runStart ? now - t.runStart : 0);
function timerStudyMs(t, now) {
  let ms = t.studyMs;
  if (t.phase === 'study') ms += Math.min(timerPhaseElapsed(t, now), timerPhaseLen(t));
  return ms;
}
const isLongBreak = (t) => t.phase === 'break' && t.phaseNo % state.settings.pomodoro.every === 0;
const breakMinutes = (t) => (isLongBreak(t) ? state.settings.pomodoro.long : state.settings.pomodoro.short);

// If the current pomodoro or break is over, stop and wait for the user.
function settleTimer(now = Date.now()) {
  const t = state.timer;
  if (!t || !t.runStart) return false;
  const len = timerPhaseLen(t);
  if (timerPhaseElapsed(t, now) < len) return false;
  if (t.phase === 'study') {
    t.studyMs += len;
    t.pomos = (t.pomos || 0) + 1;
    t.phase = 'break';
  } else {
    t.phase = 'study';
    t.phaseNo += 1;
  }
  t.phaseAcc = 0;
  t.runStart = null;
  t.waiting = true;
  save();
  return true;
}

function timerDisplay(t, now) {
  const studied = timerStudyMs(t, now);
  if (t.mode !== 'pomodoro') return { clock: fmtClock(studied), studied, frac: 0 };
  const len = timerPhaseLen(t);
  const el = Math.min(timerPhaseElapsed(t, now), len);
  return { clock: fmtClock(Math.ceil((len - el) / 1000) * 1000), studied, frac: el / len };
}

function startTimer() {
  const cid = defaultCourseId();
  if (!cid) return toast('Add a course in Settings first.');
  unlockAudio();
  const now = Date.now();
  state.timer = {
    courseId: cid, mode: state.settings.lastMode, sessionStart: now,
    studyMs: 0, phase: 'study', phaseNo: 1, phaseAcc: 0, runStart: now, waiting: false, pomos: 0,
  };
  ui.timerOpen = true;
  ui.lastMinute = 0;
  save();
  renderAll();
  updateWakeLock();
}

function pauseTimer() {
  const t = state.timer;
  if (!t || !t.runStart) return;
  if (!settleTimer()) {
    t.phaseAcc = timerPhaseElapsed(t, Date.now());
    t.runStart = null;
    save();
  }
  renderTimer();
  renderView();
}

function resumeTimer() {
  const t = state.timer;
  if (!t || t.runStart) return;
  unlockAudio();
  t.waiting = false;
  t.runStart = Date.now();
  save();
  renderTimer();
  renderView();
}

function skipBreak() {
  const t = state.timer;
  if (!t || t.phase !== 'break') return;
  unlockAudio();
  t.phase = 'study';
  t.phaseNo += 1;
  t.phaseAcc = 0;
  t.waiting = false;
  t.runStart = Date.now();
  save();
  renderTimer();
  renderView();
}

function finishTimer() {
  const t = state.timer;
  if (!t) return;
  settleTimer();
  const now = Date.now();
  const ms = timerStudyMs(t, now);
  if (ms < MIN_SESSION_MS) {
    if (!confirm('This session is shorter than a minute, so it won’t be saved. Discard it?')) return;
    state.timer = null;
    save();
    afterTimerEnd();
    toast('Session discarded');
    return;
  }
  const s = {
    id: uid(), courseId: t.courseId, start: t.sessionStart, end: now,
    duration: Math.round(ms / 1000), mode: t.mode, pomodoros: t.pomos || 0,
  };
  state.sessions.push(s);
  state.timer = null;
  ensureFirstDay();
  save();
  afterTimerEnd();
  toast(`Saved ${fmtDur(s.duration)} of ${courseOf(s.courseId).name}`);
  checkCelebrations();
}

function discardTimer() {
  if (!state.timer) return;
  if (!confirm('Discard this session? Its time won’t be saved.')) return;
  state.timer = null;
  save();
  afterTimerEnd();
  toast('Session discarded');
}

function afterTimerEnd() {
  ui.timerOpen = false;
  ui.lastMinute = -1;
  renderAll();
  updateWakeLock();
}

function onPhaseEnd() {
  const t = state.timer;
  if (!t) return;
  if (t.phase === 'break') {
    beep('done');
    toast(`Pomodoro ${t.phaseNo} done. Take a ${breakMinutes(t)}-minute break.`);
  } else {
    beep('back');
    toast('Break over. Ready for the next pomodoro?');
  }
  renderTimer();
  renderView();
}

/* ---------------- Sound, screen, celebrations ---------------- */

let audioCtx = null;
function unlockAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch { /* no audio */ }
}
function beep(kind) {
  if (!state.settings.sound || !audioCtx) return;
  try {
    const notes = kind === 'done' ? [660, 880, 1100] : [880, 660];
    notes.forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const t0 = audioCtx.currentTime + i * 0.18;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + 0.4);
    });
  } catch { /* ignore */ }
}

let wakeLock = null;
async function updateWakeLock() {
  const want = !!state.timer && state.settings.keepAwake && document.visibilityState === 'visible';
  try {
    if (want && !wakeLock && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!want && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch { wakeLock = null; }
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = [...activeCourses().map((c) => c.color), '#FFB547', '#FFD584'];
  for (let i = 0; i < 80; i++) {
    const p = document.createElement('i');
    p.style.left = `${Math.random() * 100}vw`;
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${Math.random() * 0.5}s`;
    p.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
    p.style.setProperty('--dx', `${(Math.random() * 2 - 1) * 90}px`);
    p.style.setProperty('--rot', `${Math.random() * 900}deg`);
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4000);
}

function checkCelebrations() {
  const totals = buildDayTotals();
  const prog = computeProgress(totals);
  const today = todayKey();
  const goal = dayGoal(today);
  const sec = totals.get(today)?.total || 0;
  if (goal > 0 && sec >= goal * 60 && !state.celebrated[today]) {
    state.celebrated[today] = true;
    save();
    confetti();
    toast(`Daily goal reached! +${XP_GOAL_BONUS} XP`);
  }
  const level = levelFromXp(prog.xp);
  if (level > state.seenLevel) {
    state.seenLevel = level;
    save();
    confetti();
    toast(`Level ${level}! You’re now a ${titleFor(level)}.`);
  } else if (level < state.seenLevel) {
    state.seenLevel = level;
    save();
  }
}

function afterGoalChange() {
  const today = todayKey();
  const sec = buildDayTotals().get(today)?.total || 0;
  if (sec < dayGoal(today) * 60) delete state.celebrated[today];
}

/* ---------------- Toast ---------------- */

const toastQueue = [];
let toastBusy = false;
function toast(msg) {
  toastQueue.push(msg);
  if (!toastBusy) nextToast();
}
function nextToast() {
  const msg = toastQueue.shift();
  const el = $('#toast');
  if (!msg) { toastBusy = false; return; }
  toastBusy = true;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(nextToast, 350);
  }, 2600);
}

/* ---------------- Shared pieces of UI ---------------- */

function ringSvg(day, scaleSec, size = 260, stroke = 18) {
  const cx = size / 2;
  const r = cx - stroke / 2 - 8;
  const C = 2 * Math.PI * r;
  const entries = orderedEntries(day.byCourse);
  const gap = entries.length > 1 ? 3 : 0;
  let off = 0;
  let segs = '';
  for (const [c, b] of entries) {
    const len = Math.min((b.sec / scaleSec) * C, C - off);
    if (len <= 0) break;
    const drawn = Math.max(0.01, len - gap);
    segs += `<circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${c.color}" stroke-width="${stroke}" stroke-dasharray="${drawn.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${cx} ${cx})"/>`;
    off += len;
  }
  const done = day.total >= scaleSec;
  const halo = done ? `<circle class="halo" cx="${cx}" cy="${cx}" r="${r + stroke / 2 + 5}" fill="none" stroke-width="2.5"/>` : '';
  return `<svg viewBox="0 0 ${size} ${size}" class="ring${done ? ' done' : ''}" aria-hidden="true">
    <circle class="ring-track" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke-width="${stroke}"/>
    ${halo}${segs}
  </svg>`;
}

function miniRing(pct) {
  const r = 16;
  const C = 2 * Math.PI * r;
  return `<svg viewBox="0 0 40 40" aria-hidden="true">
    <circle class="track" cx="20" cy="20" r="${r}" fill="none" stroke-width="4"/>
    <circle class="fill" cx="20" cy="20" r="${r}" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="${Math.max(0.01, pct * C).toFixed(2)} ${C.toFixed(2)}"/>
  </svg>`;
}

function fmtStep(fmt, v) {
  switch (fmt) {
    case 'goal': return v === 0 ? 'Rest day' : fmtDur(v * 60);
    case 'dur': return fmtDur(v * 60);
    case 'min': return `${v} min`;
    case 'every': return `${v} pomodoros`;
    case 'hour': return `${v}:00`;
    default: return String(v);
  }
}

function stepper({ key = '', field = '', value, step, min, max, fmt }) {
  return `<div class="stepper" ${key ? `data-key="${key}"` : ''} ${field ? `data-field="${field}"` : ''} data-value="${value}" data-initial="${value}" data-step="${step}" data-min="${min}" data-max="${max}" data-fmt="${fmt}">
    <button class="st-btn" data-action="step" data-dir="-1" aria-label="Less">−</button>
    <span class="stepper-val">${fmtStep(fmt, value)}</span>
    <button class="st-btn" data-action="step" data-dir="1" aria-label="More">+</button>
  </div>`;
}

const row = (label, control) => `<div class="row"><span class="row-label">${label}</span>${control}</div>`;
const switchBtn = (key) => `<button class="switch" role="switch" aria-checked="${!!state.settings[key]}" data-action="toggle" data-key="${key}" aria-label="Toggle"></button>`;

function sessionRow(s) {
  const c = courseOf(s.courseId);
  const meta = [`${fmtTime(s.start)}–${fmtTime(s.end)}`];
  if (s.pomodoros) meta.push(plural(s.pomodoros, 'pomodoro'));
  if (s.manual) meta.push('added by hand');
  return `<button class="session-row" style="--c:${c.color}" data-action="edit-session" data-id="${s.id}">
    <span class="sr-bar"></span>
    <span class="sr-main"><span class="sr-name">${esc(c.name)}</span><span class="sr-meta">${meta.join(', ')}</span></span>
    <span class="sr-dur">${fmtDur(s.duration)}</span>
  </button>`;
}

const isStandalone = () => window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/* ---------------- Today ---------------- */

function streakHint(prog, today, sec) {
  const min = dayStreakMin(today) * 60;
  if (prog.todayCounts) return prog.streak > 1 ? 'Today counts. See you tomorrow.' : 'Streak started. Come back tomorrow.';
  if (dayGoal(today) === 0) return `Rest day, your streak is safe. ${fmtDur(min - sec)} would still add a day.`;
  const left = Math.max(60, min - sec);
  if (prog.streak > 0) return `Study ${fmtDur(left)} more today to keep it going.`;
  return sec > 0 ? `${fmtDur(left)} more today starts a streak.` : `Study ${fmtDur(min)} today to start a streak.`;
}

function renderToday() {
  const totals = buildDayTotals();
  const prog = computeProgress(totals);
  const today = todayKey();
  const day = totals.get(today) || emptyDay();
  const goal = dayGoal(today);
  const L = levelInfo(prog.xp);
  const t = state.timer;

  let sub;
  let reached = false;
  if (goal === 0) sub = 'Rest day';
  else if (day.total >= goal * 60) {
    reached = true;
    const extra = day.total - goal * 60;
    sub = extra >= 60 ? `Goal reached, +${fmtDur(extra)}` : 'Goal reached';
  } else sub = `of ${fmtDur(goal * 60)}`;

  const legend = orderedEntries(day.byCourse)
    .map(([c, b]) => `<span style="--c:${c.color}"><i class="dot"></i>${esc(c.name)} ${fmtDur(b.sec)}</span>`)
    .join('');

  const install = !isStandalone() && !state.installHintDismissed
    ? `<div class="install"><p>Install it first: tap Share, then <b>Add to Home Screen</b>. The installed app keeps its own data, separate from Safari.</p><button data-action="dismiss-install">Got it</button></div>`
    : '';

  let start;
  if (t) {
    const c = courseOf(t.courseId);
    const status = t.waiting ? 'Waiting for you' : t.runStart ? (t.phase === 'break' ? 'On a break' : 'Studying now') : 'Paused';
    start = `<button class="active-session" style="--c:${c.color}" data-action="timer-open">
      <i class="dot"></i>
      <span class="as-main">${esc(c.name)}<small>${status}</small></span>
      <span class="as-clock" data-live="clock">${timerDisplay(t, Date.now()).clock}</span>
    </button>`;
  } else {
    const courses = activeCourses();
    const cid = defaultCourseId();
    const mode = state.settings.lastMode;
    const p = state.settings.pomodoro;
    start = courses.length ? `<section class="start">
      <h2>Start studying</h2>
      <div class="chips" role="radiogroup" aria-label="Course">
        ${courses.map((c) => `<button class="chip${c.id === cid ? ' sel' : ''}" style="--c:${c.color}" role="radio" aria-checked="${c.id === cid}" data-action="pick-course" data-id="${c.id}"><i class="dot"></i>${esc(c.name)}</button>`).join('')}
      </div>
      <div class="segmented" role="radiogroup" aria-label="Timer mode">
        <button class="${mode === 'free' ? 'sel' : ''}" role="radio" aria-checked="${mode === 'free'}" data-action="pick-mode" data-mode="free">Free timer</button>
        <button class="${mode === 'pomodoro' ? 'sel' : ''}" role="radio" aria-checked="${mode === 'pomodoro'}" data-action="pick-mode" data-mode="pomodoro">Pomodoro</button>
      </div>
      <p class="mode-note">${mode === 'pomodoro'
        ? `${p.work} min of focus, then a ${p.short} min break. Every ${p.every} pomodoros, a ${p.long} min break.`
        : 'Counts up until you finish. Pause whenever you need.'}</p>
      <button class="btn primary" data-action="start">Start session</button>
    </section>` : `<section class="start"><h2>Start studying</h2><div class="list"><p class="empty">Add a course in Settings to start your first session.</p></div></section>`;
  }

  const todaySessions = state.sessions.filter((s) => dateKey(s.start) === today).sort((a, b) => b.start - a.start);

  return `
    <header class="top">
      <div><div class="date">${fmtDayLong(today)}</div><h1>Today</h1></div>
      <button class="lv-chip" data-action="tab" data-tab="stats" aria-label="Level ${L.level}, open stats">
        <span class="lv-mini">${miniRing(L.pct)}<b>${L.level}</b></span>
        <span class="lv-text"><b>${L.title}</b><small>${fmtNum(L.need - L.into)} XP to go</small></span>
      </button>
    </header>
    ${install}
    <button class="ring-wrap" data-action="edit-goal" aria-label="Studied ${fmtDur(day.total)} today. Change today's goal">
      ${ringSvg(day, ringScale(today))}
      <span class="ring-center">
        <span class="ring-big">${fmtDur(day.total)}</span>
        <span class="ring-sub${reached ? ' reached' : ''}">${sub}</span>
        <span class="ring-hint">Tap to change today’s goal</span>
      </span>
    </button>
    <div class="legend">${legend}</div>
    <section class="streak${prog.todayCounts ? ' lit' : ''}">
      <div class="flame">${ICONS.flame}</div>
      <div>
        <div class="streak-num">${prog.streak > 0 ? `${prog.streak}-day streak` : 'No streak yet'}</div>
        <div class="streak-hint">${streakHint(prog, today, day.total)}</div>
      </div>
      <div class="streak-best"><b>${prog.best}</b>best</div>
    </section>
    ${start}
    <section class="group">
      <h2>Today’s sessions</h2>
      <div class="list">${todaySessions.length ? todaySessions.map(sessionRow).join('') : '<p class="empty">Nothing yet. Your first session will show up here.</p>'}</div>
      <button class="text-btn" data-action="add-session">Add a session by hand</button>
    </section>`;
}

/* ---------------- Stats ---------------- */

function heatLevel(key, sec) {
  if (sec <= 0) return 0;
  const ratio = sec / ringScale(key);
  if (ratio < 0.34) return 1;
  if (ratio < 0.67) return 2;
  if (ratio < 1) return 3;
  return 4;
}

function heatmapHtml(totals) {
  const today = todayKey();
  const WEEKS = 26;
  const startKey = addDays(today, -weekdayIdx(today) - (WEEKS - 1) * 7);
  let months = '';
  let cells = '';
  let prevMonth = -1;
  for (let w = 0; w < WEEKS; w++) {
    const col = addDays(startKey, w * 7);
    const m = keyToDate(col).getMonth();
    const nextM = keyToDate(addDays(col, 7)).getMonth();
    const showLabel = m !== prevMonth && !(w === 0 && nextM !== m);
    months += `<span>${showLabel ? MONTHS[m].slice(0, 3) : ''}</span>`;
    prevMonth = m;
    for (let r = 0; r < 7; r++) {
      const k = addDays(col, r);
      if (k > today) { cells += '<span class="cell future"></span>'; continue; }
      const sec = totals.get(k)?.total || 0;
      const cls = [`cell l${heatLevel(k, sec)}`];
      if (k === today) cls.push('today');
      if (k === ui.selectedDay) cls.push('sel');
      if (state.firstDay && k < state.firstDay && !sec) cls.push('before');
      cells += `<button class="${cls.join(' ')}" data-action="select-day" data-key="${k}" aria-label="${fmtDayLong(k)}: ${fmtDur(sec)}"></button>`;
    }
  }
  return `<div class="heatmap">
      <div class="hm-days"><span></span><span>M</span><span></span><span>W</span><span></span><span>F</span><span></span><span></span></div>
      <div class="heatmap-scroll"><div class="hm-months">${months}</div><div class="hm-grid">${cells}</div></div>
    </div>
    <div class="hm-legend">Less<span class="cell"></span><span class="cell l1"></span><span class="cell l2"></span><span class="cell l3"></span><span class="cell l4"></span>Goal</div>`;
}

function dayDetailHtml(key, totals) {
  const d = totals.get(key) || emptyDay();
  const goal = dayGoal(key);
  const reached = goal > 0 && d.total >= goal * 60;
  const entries = orderedEntries(d.byCourse);
  return `<div class="day-detail">
    <div class="dd-head"><b>${relDay(key, true)}</b><span class="${reached ? 'ok' : ''}">${fmtDur(d.total)}${goal > 0 ? ` of ${fmtDur(goal * 60)}` : ', rest day'}${reached ? ' ✓' : ''}</span></div>
    ${entries.length
      ? entries.map(([c, b]) => `<div class="dd-row" style="--c:${c.color}"><i class="dot"></i>${esc(c.name)}<b>${fmtDur(b.sec)}</b></div>`).join('')
      : '<div class="dd-row">No study time logged.</div>'}
  </div>`;
}

function weekChartHtml(totals) {
  const today = todayKey();
  const keys = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const max = Math.max(3600, ...keys.map((k) => Math.max(totals.get(k)?.total || 0, dayGoal(k) * 60)));
  const cols = keys.map((k) => {
    const d = totals.get(k) || emptyDay();
    const goal = dayGoal(k) * 60;
    const segs = orderedEntries(d.byCourse)
      .map(([c, b]) => `<i style="--c:${c.color};height:${((b.sec / d.total) * 100).toFixed(2)}%"></i>`)
      .join('');
    return `<div class="bar-col">
      <div class="bar-val">${d.total >= 60 ? fmtCompact(d.total) : ''}</div>
      <div class="bar-track">
        <div class="bar-stack" style="height:${((d.total / max) * 100).toFixed(2)}%">${segs}</div>
        ${goal > 0 ? `<div class="goal-mark" style="bottom:${((goal / max) * 100).toFixed(2)}%"></div>` : ''}
      </div>
      <div class="bar-lbl${k === today ? ' today' : ''}">${WD_SHORT[weekdayIdx(k)][0]}</div>
    </div>`;
  });
  return `<div class="chart">${cols.join('')}</div><p class="chart-note">Dashed lines are your daily goals.</p>`;
}

function courseBreakdownHtml(totals) {
  const today = todayKey();
  const period = ui.statsPeriod;
  let from;
  if (period === 'week') from = addDays(today, -weekdayIdx(today));
  else if (period === 'month') { const d = keyToDate(today); from = fmtKey(new Date(d.getFullYear(), d.getMonth(), 1)); }
  else from = state.firstDay || today;
  const agg = {};
  let total = 0, sessions = 0;
  for (const [k, d] of totals) {
    if (k < from || k > today) continue;
    total += d.total;
    sessions += d.count;
    for (const [id, b] of Object.entries(d.byCourse)) {
      const a = agg[id] || (agg[id] = { sec: 0, n: 0 });
      a.sec += b.sec;
      a.n += b.n;
    }
  }
  const startDay = state.firstDay && state.firstDay > from ? state.firstDay : from;
  const days = Math.max(1, daysBetween(startDay, today) + 1);
  const entries = orderedEntries(agg).sort((a, b) => b[1].sec - a[1].sec);
  const max = entries.length ? entries[0][1].sec : 1;
  const label = { week: 'this week', month: 'this month', all: 'yet' }[period];
  const seg = (p, name) => `<button class="${period === p ? 'sel' : ''}" data-action="period" data-period="${p}">${name}</button>`;
  return `
    <div class="segmented three">${seg('week', 'Week')}${seg('month', 'Month')}${seg('all', 'All time')}</div>
    <div class="summary">
      <div><b>${fmtDur(total)}</b><span>Total</span></div>
      <div><b>${sessions}</b><span>Sessions</span></div>
      <div><b>${fmtDur(total / days)}</b><span>Per day</span></div>
    </div>
    <div class="list">${entries.length ? entries.map(([c, b]) => `
      <div class="cb-row" style="--c:${c.color}">
        <div class="cb-top"><i class="dot"></i>${esc(c.name)}<b>${fmtDur(b.sec)}</b></div>
        <div class="cb-bar"><span style="width:${((b.sec / max) * 100).toFixed(1)}%"></span></div>
        <div class="cb-meta">${Math.round((b.sec / total) * 100)}% of your time, ${plural(b.n, 'session')}${b.n ? `, ${fmtDur(b.sec / b.n)} on average` : ''}</div>
      </div>`).join('') : `<p class="empty">No study time ${label}.</p>`}
    </div>`;
}

function renderStats() {
  const totals = buildDayTotals();
  const prog = computeProgress(totals);
  const L = levelInfo(prog.xp);
  const sel = ui.selectedDay || todayKey();
  return `
    <header class="page-head"><h1>Stats</h1></header>
    <section class="level-card">
      <div class="lv-badge">${L.level}</div>
      <div class="lv-info">
        <div class="lv-title">${L.title}</div>
        <div class="lv-bar"><span style="width:${(L.pct * 100).toFixed(1)}%"></span></div>
        <div class="lv-sub">${fmtNum(L.need - L.into)} XP to level ${L.level + 1}, ${fmtNum(prog.xp)} XP in total</div>
      </div>
    </section>
    <div class="duo">
      <div class="stat"><b>${prog.streak}</b><span>Day streak</span></div>
      <div class="stat"><b>${prog.best}</b><span>Best streak</span></div>
    </div>
    <section class="group">
      <h2>Last 6 months</h2>
      ${heatmapHtml(totals)}
      ${dayDetailHtml(sel, totals)}
    </section>
    <section class="group">
      <h2>Last 7 days</h2>
      ${weekChartHtml(totals)}
    </section>
    <section class="group">
      <h2>By course</h2>
      ${courseBreakdownHtml(totals)}
    </section>
    <section class="group">
      <h2>How XP works</h2>
      <p class="fine">You get 1 XP for every minute you study and ${XP_GOAL_BONUS} XP each day you reach your goal. Every day that counts for your streak adds a bonus of ${XP_STREAK_PER_DAY} XP per streak day, up to ${XP_STREAK_CAP} XP. Each level needs 100 XP more than the one before.</p>
    </section>`;
}

/* ---------------- History ---------------- */

function renderHistory() {
  const groups = new Map();
  [...state.sessions].sort((a, b) => b.start - a.start).forEach((s) => {
    const k = dateKey(s.start);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(s);
  });
  let body = '';
  const cutoff = addDays(todayKey(), -ui.historyDays);
  let hidden = 0;
  for (const [k, list] of groups) {
    if (k < cutoff) { hidden += list.length; continue; }
    const total = list.reduce((sum, s) => sum + s.duration, 0);
    const goal = dayGoal(k);
    const reached = goal > 0 && total >= goal * 60;
    body += `<section class="day-group">
      <div class="day-head"><h3>${relDay(k)}</h3><span class="${reached ? 'ok' : ''}">${fmtDur(total)}${goal > 0 ? ` / ${fmtDur(goal * 60)}` : ''}${reached ? ' ✓' : ''}</span></div>
      <div class="list">${list.map(sessionRow).join('')}</div>
    </section>`;
  }
  return `
    <header class="page-head"><h1>History</h1></header>
    <section class="group"><div class="list"><button class="list-btn" data-action="add-session">Add a session by hand</button></div></section>
    ${body || (hidden ? '' : '<div class="list"><p class="empty">No sessions yet. Start one from Today, or add one you forgot to time.</p></div>')}
    ${hidden ? `<button class="text-btn" data-action="more-history">Show older sessions (${hidden})</button>` : ''}`;
}

/* ---------------- Settings ---------------- */

function renderSettings() {
  const s = state.settings;
  const goalRows = WEEKDAYS.map((d, i) => row(d, stepper({ key: `goals.${i}`, value: s.goals[i], step: 15, min: 0, max: 720, fmt: 'goal' }))).join('');
  const courseRows = state.courses.map((c) => `
    <button class="course-row" data-action="edit-course" data-id="${c.id}" style="--c:${c.color}">
      <i class="dot"></i><span class="name">${esc(c.name)}</span>${c.archived ? '<span class="tag">Hidden</span>' : ''}<span class="chev" aria-hidden="true">›</span>
    </button>`).join('');
  return `
    <header class="page-head"><h1>Settings</h1></header>
    <section class="group">
      <h2>Daily goals</h2>
      <p class="fine">How long you want to study each day. Set a day to rest: it won’t break your streak.</p>
      <div class="list">${goalRows}</div>
    </section>
    <section class="group">
      <h2>Streak</h2>
      <p class="fine">A day adds to your streak only when you study at least this long.</p>
      <div class="list">${row('Minimum per day', stepper({ key: 'streakMin', value: s.streakMin, step: 15, min: 15, max: 480, fmt: 'dur' }))}</div>
    </section>
    <section class="group">
      <h2>Pomodoro</h2>
      <div class="list">
        ${row('Focus', stepper({ key: 'pomodoro.work', value: s.pomodoro.work, step: 5, min: 5, max: 90, fmt: 'min' }))}
        ${row('Short break', stepper({ key: 'pomodoro.short', value: s.pomodoro.short, step: 1, min: 1, max: 30, fmt: 'min' }))}
        ${row('Long break', stepper({ key: 'pomodoro.long', value: s.pomodoro.long, step: 5, min: 5, max: 60, fmt: 'min' }))}
        ${row('Long break after', stepper({ key: 'pomodoro.every', value: s.pomodoro.every, step: 1, min: 2, max: 8, fmt: 'every' }))}
      </div>
    </section>
    <section class="group">
      <h2>Timer</h2>
      <div class="list">
        ${row('Keep the screen on while studying', switchBtn('keepAwake'))}
        ${row('Sound when a pomodoro or break ends', switchBtn('sound'))}
        ${row('New day starts at', stepper({ key: 'dayStartHour', value: s.dayStartHour, step: 1, min: 0, max: 6, fmt: 'hour' }))}
      </div>
      <p class="fine" style="margin-top:8px">Sessions before this hour count for the day before, so a late night stays one day.</p>
    </section>
    <section class="group">
      <h2>Courses</h2>
      <div class="list">${courseRows}<button class="list-btn" data-action="add-course">Add a course</button></div>
    </section>
    <section class="group">
      <h2>Backup</h2>
      <p class="fine">Your data is stored only on this phone. Export a backup now and then, and before you delete the app.</p>
      <div class="list">
        <button class="list-btn" data-action="export">Export backup</button>
        <button class="list-btn" data-action="import">Import backup</button>
        <button class="list-btn danger" data-action="erase">Erase all data</button>
      </div>
    </section>
    <p class="version">StudyQuest ${APP_VERSION}</p>`;
}

/* ---------------- Timer screen ---------------- */

function timerSheetHtml(t) {
  const c = courseOf(t.courseId);
  const pomo = t.mode === 'pomodoro';
  const every = state.settings.pomodoro.every;
  let phase;
  let note = '';
  let main;
  if (t.waiting && t.phase === 'break') {
    phase = `Pomodoro ${t.phaseNo} done`;
    note = `Take a ${breakMinutes(t)}-minute ${isLongBreak(t) ? 'long ' : ''}break. Breaks don’t count as study time.`;
    main = `<button class="btn primary" data-action="resume">Start break</button><button class="btn soft" data-action="skip-break">Skip break</button>`;
  } else if (t.waiting) {
    phase = 'Break over';
    note = `Ready for pomodoro ${t.phaseNo}?`;
    main = `<button class="btn primary" data-action="resume">Start pomodoro ${t.phaseNo}</button>`;
  } else if (!t.runStart) {
    phase = 'Paused';
    main = '<button class="btn primary" data-action="resume">Resume</button>';
  } else {
    phase = pomo ? (t.phase === 'study' ? `Pomodoro ${t.phaseNo}` : isLongBreak(t) ? 'Long break' : 'Short break') : 'Studying';
    main = t.phase === 'break'
      ? '<button class="btn soft" data-action="skip-break">End break early</button>'
      : '<button class="btn soft" data-action="pause">Pause</button>';
  }
  const filled = t.phase === 'break' ? ((t.phaseNo - 1) % every) + 1 : (t.phaseNo - 1) % every;
  const dots = pomo ? `<div class="ts-dots" aria-label="${filled} of ${every} pomodoros in this round">${Array.from({ length: every }, (_, i) => `<i class="${i < filled ? 'on' : ''}"></i>`).join('')}</div>` : '';
  return `
    <div class="ts-top">
      <button class="icon-btn" data-action="timer-minimize" aria-label="Minimize timer">${ICONS.down}</button>
      <span class="ts-course"><i class="dot" style="--c:${c.color}"></i>${esc(c.name)}</span>
      <span class="spacer"></span>
    </div>
    <div class="ts-body">
      <div class="ts-ringbox">
        <div id="ts-ring"></div>
        <div class="ts-center">
          <div class="ts-phase">${phase}</div>
          <div class="ts-clock" data-live="clock"></div>
          ${pomo ? '<div class="ts-phasebar"><span data-live="phase-bar"></span></div>' : ''}
        </div>
      </div>
      ${dots}
      <div class="ts-sub" data-live="studied"></div>
      <div class="ts-goal-note" data-live="goal-note"></div>
      ${note ? `<p class="ts-note">${note}</p>` : ''}
    </div>
    <div class="ts-actions">
      ${main}
      <button class="btn finish" data-action="finish">Finish and save</button>
      <button class="btn ghost" data-action="discard">Discard session</button>
    </div>`;
}

function renderTimer() {
  const sheet = $('#timer-sheet');
  const mini = $('#mini-timer');
  const t = state.timer;
  if (!t) {
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    mini.hidden = true;
    lockScroll();
    return;
  }
  const c = courseOf(t.courseId);
  sheet.style.setProperty('--c', c.color);
  mini.style.setProperty('--c', c.color);
  sheet.innerHTML = timerSheetHtml(t);
  sheet.classList.toggle('open', ui.timerOpen);
  sheet.setAttribute('aria-hidden', String(!ui.timerOpen));
  mini.hidden = ui.timerOpen || ui.tab === 'today';
  const state2 = t.waiting ? 'Ready' : !t.runStart ? 'Paused' : t.phase === 'break' ? 'Break' : '';
  mini.innerHTML = `<i class="dot" style="--c:${c.color}"></i><span>${esc(c.name)}</span><span class="mini-clock" data-live="clock"></span>${state2 ? `<span class="mini-state">${state2}</span>` : ''}`;
  lockScroll();
  updateLive();
}

function updateLive() {
  const t = state.timer;
  if (!t) return;
  const now = Date.now();
  const d = timerDisplay(t, now);
  $$('[data-live="clock"]').forEach((e) => {
    e.textContent = d.clock;
    e.classList.toggle('long', d.clock.length > 5);
  });
  const studied = $('[data-live="studied"]');
  if (studied) studied.textContent = `${fmtDur(d.studied / 1000)} studied this session`;
  const bar = $('[data-live="phase-bar"]');
  if (bar) bar.style.transform = `scaleX(${d.frac.toFixed(4)})`;
  if (ui.timerOpen) {
    const key = dateKey(t.sessionStart);
    const day = buildDayTotals().get(key) || emptyDay();
    const ring = $('#ts-ring');
    if (ring) ring.innerHTML = ringSvg(day, ringScale(key), 320, 14);
    const note = $('[data-live="goal-note"]');
    const goal = dayGoal(key);
    if (note) note.textContent = goal > 0 ? `${fmtDur(day.total)} of your ${fmtDur(goal * 60)} goal today` : `${fmtDur(day.total)} today (rest day)`;
  }
}

/* ---------------- Sheets ---------------- */

function openSheet(html) {
  const s = $('#sheet');
  s.innerHTML = `<div class="sheet-grip"></div>${html}`;
  s.scrollTop = 0;
  s.classList.add('open');
  $('#backdrop').classList.add('open');
  ui.sheetOpen = true;
  lockScroll();
}
function closeSheet() {
  $('#sheet').classList.remove('open');
  $('#backdrop').classList.remove('open');
  ui.sheetOpen = false;
  lockScroll();
}
function lockScroll() {
  document.body.classList.toggle('locked', ui.sheetOpen || (!!state.timer && ui.timerOpen));
}

function openGoalSheet() {
  const today = todayKey();
  const wd = WEEKDAYS[weekdayIdx(today)];
  openSheet(`
    <h2>Today’s goal</h2>
    <p class="fine">This only changes today. Your usual ${wd} goal is ${fmtStep('goal', weekdayGoal(today)).toLowerCase()}; change usual goals in Settings.</p>
    <div class="goal-stepper">${stepper({ field: 'goal', value: dayGoal(today), step: 15, min: 0, max: 720, fmt: 'goal' })}</div>
    <div class="sheet-actions">
      <button class="btn primary" data-action="save-goal">Save goal</button>
      ${today in state.overrides ? `<button class="btn ghost" data-action="reset-goal">Use my usual ${wd} goal</button>` : ''}
      <button class="btn ghost" data-action="close-sheet">Cancel</button>
    </div>`);
}

function openSessionSheet(id) {
  const s = id ? state.sessions.find((x) => x.id === id) : null;
  if (id && !s) return;
  const start = new Date(s ? s.start : Date.now() - 3600000);
  const dur = s ? Math.max(1, Math.round(s.duration / 60)) : 60;
  const selected = s ? s.courseId : defaultCourseId();
  const options = state.courses
    .filter((c) => !c.archived || c.id === selected)
    .map((c) => `<option value="${c.id}"${c.id === selected ? ' selected' : ''}>${esc(c.name)}</option>`)
    .join('');
  ui.editing = id;
  openSheet(`
    <h2>${s ? 'Edit session' : 'Add a session'}</h2>
    <label class="field"><span>Course</span><select id="f-course">${options}</select></label>
    <div class="field-row">
      <label class="field"><span>Date</span><input type="date" id="f-date" value="${fmtKey(start)}" max="${fmtKey(new Date())}"></label>
      <label class="field"><span>Start time</span><input type="time" id="f-time" value="${pad(start.getHours())}:${pad(start.getMinutes())}"></label>
    </div>
    <div class="field"><span>Study time</span><div>${stepper({ field: 'duration', value: dur, step: 5, min: 5, max: 720, fmt: 'dur' })}</div></div>
    <div class="sheet-actions">
      <button class="btn primary" data-action="save-session">${s ? 'Save changes' : 'Add session'}</button>
      ${s ? '<button class="btn danger-ghost" data-action="delete-session">Delete session</button>' : ''}
      <button class="btn ghost" data-action="close-sheet">Cancel</button>
    </div>`);
}

function saveSession() {
  const cid = $('#f-course')?.value;
  const dv = $('#f-date').value;
  const tv = $('#f-time').value;
  if (!cid) return toast('Pick a course first.');
  if (!dv || !tv) return toast('Pick a date and a start time.');
  const [y, m, d] = dv.split('-').map(Number);
  const [hh, mm] = tv.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm).getTime();
  const box = $('#sheet .stepper[data-field="duration"]');
  const mins = Number(box.dataset.value);
  const existing = ui.editing ? state.sessions.find((x) => x.id === ui.editing) : null;
  const durSec = existing && mins === Number(box.dataset.initial) ? existing.duration : mins * 60;
  if (start + durSec * 1000 > Date.now() + 60000) return toast('That session would end in the future. Pick an earlier time.');
  if (existing) {
    const changed = existing.start !== start || existing.duration !== durSec;
    existing.courseId = cid;
    if (changed) {
      existing.start = start;
      existing.duration = durSec;
      existing.end = start + durSec * 1000;
    }
  } else {
    state.sessions.push({ id: uid(), courseId: cid, start, end: start + durSec * 1000, duration: durSec, mode: 'manual', pomodoros: 0, manual: true });
  }
  ensureFirstDay();
  afterGoalChange();
  save();
  closeSheet();
  renderView();
  toast(existing ? 'Session saved' : 'Session added');
  checkCelebrations();
}

function openCourseSheet(id) {
  const c = id ? courseOf(id) : { name: '', color: COLORS.find((col) => !state.courses.some((x) => x.color === col)) || COLORS[0] };
  const used = id ? state.sessions.some((s) => s.courseId === id) || state.timer?.courseId === id : false;
  ui.editing = id;
  ui.editColor = c.color;
  let extra = '';
  if (id && used) extra = `<button class="btn ghost" data-action="archive-course">${c.archived ? 'Show it in the timer again' : 'Hide it from the timer'}</button>`;
  else if (id) extra = '<button class="btn danger-ghost" data-action="delete-course">Delete course</button>';
  openSheet(`
    <h2>${id ? 'Edit course' : 'Add a course'}</h2>
    <label class="field"><span>Name</span><input id="f-name" maxlength="24" value="${esc(c.name)}" placeholder="e.g. Discrete maths" autocomplete="off"></label>
    <div class="field"><span>Colour</span><div class="swatches">
      ${COLORS.map((col) => `<button class="swatch${col === c.color ? ' sel' : ''}" style="background:${col}" data-action="pick-color" data-color="${col}" aria-label="Colour ${col}"></button>`).join('')}
    </div></div>
    <div class="sheet-actions">
      <button class="btn primary" data-action="save-course">${id ? 'Save changes' : 'Add course'}</button>
      ${extra}
      <button class="btn ghost" data-action="close-sheet">Cancel</button>
    </div>
    ${id && used ? '<p class="fine" style="margin-top:8px;text-align:center">This course has sessions, so you can hide it but not delete it. Its stats stay.</p>' : ''}`);
}

/* ---------------- Backup ---------------- */

async function exportData() {
  const name = `studyquest-backup-${todayKey()}.json`;
  const json = JSON.stringify(state, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function onImportFile(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  file.text().then((txt) => {
    let data;
    try { data = JSON.parse(txt); } catch { data = null; }
    if (!data || !Array.isArray(data.sessions) || !Array.isArray(data.courses)) {
      toast('That file isn’t a StudyQuest backup.');
      return;
    }
    if (!confirm(`Replace everything in the app with this backup (${plural(data.sessions.length, 'session')})?`)) return;
    state = migrate(data);
    state.timer = null;
    ui.timerOpen = false;
    ensureFirstDay();
    save();
    renderAll();
    toast('Backup imported');
  });
}

function eraseAll() {
  if (!confirm('Erase all sessions, courses and settings? This can’t be undone.')) return;
  if (!confirm('Really erase everything? Export a backup first if you might want it back.')) return;
  state = defaultState();
  state.firstDay = todayKey();
  ui.timerOpen = false;
  save();
  renderAll();
  updateWakeLock();
  toast('All data erased');
}

/* ---------------- Rendering ---------------- */

function renderView() {
  const view = $('#view');
  const sameTab = ui.renderedTab === ui.tab;
  const hm = $('.heatmap-scroll');
  const prevScroll = sameTab && hm ? hm.scrollLeft : null;
  const fn = { today: renderToday, stats: renderStats, history: renderHistory, settings: renderSettings }[ui.tab];
  view.innerHTML = fn();
  ui.renderedTab = ui.tab;
  const newHm = $('.heatmap-scroll');
  if (newHm) newHm.scrollLeft = prevScroll ?? newHm.scrollWidth;
}

function renderTabbar() {
  $$('#tabbar button').forEach((b) => b.classList.toggle('sel', b.dataset.tab === ui.tab));
}

function renderAll() {
  renderView();
  renderTabbar();
  renderTimer();
}

/* ---------------- Actions ---------------- */

function setByPath(obj, path, val) {
  const parts = path.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
  o[parts[parts.length - 1]] = val;
}

const actions = {
  tab(el) {
    ui.tab = el.dataset.tab;
    if (ui.tab === 'stats') ui.selectedDay = todayKey();
    renderView();
    renderTabbar();
    renderTimer();
    window.scrollTo(0, 0);
  },
  'pick-course'(el) { state.settings.lastCourse = el.dataset.id; save(); renderView(); },
  'pick-mode'(el) { state.settings.lastMode = el.dataset.mode; save(); renderView(); },
  start: startTimer,
  'timer-open'() { ui.timerOpen = true; renderTimer(); },
  'timer-minimize'() { ui.timerOpen = false; renderTimer(); renderView(); },
  pause: pauseTimer,
  resume: resumeTimer,
  'skip-break': skipBreak,
  finish: finishTimer,
  discard: discardTimer,

  'edit-goal': openGoalSheet,
  'save-goal'() {
    const today = todayKey();
    const v = Number($('#sheet .stepper[data-field="goal"]').dataset.value);
    if (v === weekdayGoal(today)) delete state.overrides[today];
    else state.overrides[today] = v;
    afterGoalChange();
    save();
    closeSheet();
    renderView();
    toast(v === 0 ? 'Today is a rest day' : `Today’s goal: ${fmtDur(v * 60)}`);
    checkCelebrations();
  },
  'reset-goal'() {
    delete state.overrides[todayKey()];
    afterGoalChange();
    save();
    closeSheet();
    renderView();
    checkCelebrations();
  },

  step(el) {
    const box = el.closest('.stepper');
    const step = Number(box.dataset.step);
    const v = Math.min(Number(box.dataset.max), Math.max(Number(box.dataset.min), Number(box.dataset.value) + Number(el.dataset.dir) * step));
    box.dataset.value = v;
    box.querySelector('.stepper-val').textContent = fmtStep(box.dataset.fmt, v);
    if (box.dataset.key) {
      snapshotPastDays();
      setByPath(state.settings, box.dataset.key, v);
      if (box.dataset.key === 'dayStartHour') ensureFirstDay();
      afterGoalChange();
      save();
    }
  },
  toggle(el) {
    const k = el.dataset.key;
    state.settings[k] = !state.settings[k];
    el.setAttribute('aria-checked', String(state.settings[k]));
    save();
    if (k === 'keepAwake') updateWakeLock();
  },

  'add-session'() { openSessionSheet(null); },
  'edit-session'(el) { openSessionSheet(el.dataset.id); },
  'save-session': saveSession,
  'delete-session'() {
    if (!confirm('Delete this session? This can’t be undone.')) return;
    state.sessions = state.sessions.filter((s) => s.id !== ui.editing);
    afterGoalChange();
    save();
    closeSheet();
    renderView();
    toast('Session deleted');
    checkCelebrations();
  },

  'add-course'() { openCourseSheet(null); },
  'edit-course'(el) { openCourseSheet(el.dataset.id); },
  'pick-color'(el) {
    ui.editColor = el.dataset.color;
    $$('#sheet .swatch').forEach((s) => s.classList.toggle('sel', s === el));
  },
  'save-course'() {
    const name = $('#f-name').value.trim();
    if (!name) return toast('Give the course a name.');
    if (ui.editing) {
      const c = state.courses.find((x) => x.id === ui.editing);
      if (c) { c.name = name; c.color = ui.editColor; }
    } else {
      state.courses.push({ id: `c-${uid()}`, name, color: ui.editColor });
    }
    save();
    closeSheet();
    renderAll();
    toast(ui.editing ? 'Course saved' : 'Course added');
  },
  'archive-course'() {
    const c = state.courses.find((x) => x.id === ui.editing);
    if (!c) return;
    c.archived = !c.archived;
    save();
    closeSheet();
    renderView();
    toast(c.archived ? `${c.name} is hidden from the timer` : `${c.name} is back in the timer`);
  },
  'delete-course'() {
    const c = state.courses.find((x) => x.id === ui.editing);
    if (!c || !confirm(`Delete ${c.name}?`)) return;
    state.courses = state.courses.filter((x) => x.id !== c.id);
    save();
    closeSheet();
    renderView();
    toast('Course deleted');
  },

  'more-history'() { ui.historyDays += 60; renderView(); },
  period(el) { ui.statsPeriod = el.dataset.period; renderView(); },
  'select-day'(el) { ui.selectedDay = el.dataset.key; renderView(); },
  'close-sheet': closeSheet,
  export: exportData,
  import() { $('#import-file').click(); },
  erase: eraseAll,
  'dismiss-install'() { state.installHintDismissed = true; save(); renderView(); },
};

/* ---------------- Clock tick ---------------- */

function tick() {
  const today = todayKey();
  if (today !== ui.lastDay) {
    ui.lastDay = today;
    snapshotPastDays();
    save();
    if (!ui.sheetOpen) renderView();
  }
  const t = state.timer;
  if (!t) return;
  if (settleTimer()) onPhaseEnd();
  updateLive();
  const minute = Math.floor(timerStudyMs(t, Date.now()) / 60000);
  if (minute !== ui.lastMinute) {
    ui.lastMinute = minute;
    if (ui.tab === 'today' && !ui.sheetOpen) renderView();
    checkCelebrations();
  }
}

/* ---------------- Start ---------------- */

function init() {
  ensureFirstDay();
  save();
  ui.lastDay = todayKey();
  ui.selectedDay = todayKey();

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const fn = actions[el.dataset.action];
    if (fn) {
      e.preventDefault();
      fn(el, e);
    }
  });
  $('#import-file').addEventListener('change', onImportFile);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') tick();
    updateWakeLock();
  });

  renderAll();
  setInterval(tick, 1000);
  updateWakeLock();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

init();
