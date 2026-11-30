'use strict';

/* =========================================================
   StudyQuest: study timer, streaks, daily goals, XP, badges.
   All data lives in localStorage on the phone.
   ========================================================= */

const APP_VERSION = '1.2.0';
const STORE_KEY = 'studyquest.v1';

// XP rules (shown to the user on the Stats screen)
const XP_GOAL_BONUS = 50;      // reaching the daily goal
const XP_STREAK_PER_DAY = 5;   // per day of streak, on each streak day
const XP_STREAK_CAP = 100;     // max streak bonus per day
const MIN_SESSION_MS = 60 * 1000;
const STREAK_MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365];

const COLORS = ['#6C9BFF', '#4CD7A0', '#FF7B7B', '#B88CFF', '#F27BC4', '#4FD1E8', '#FFB547', '#A3E36B', '#FF9F6B', '#9AA5C8'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WD_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TABS = ['today', 'stats', 'history', 'settings'];
const TITLES = [
  [1, 'Freshman'], [3, 'Note taker'], [5, 'Problem solver'], [8, 'Lab regular'],
  [12, 'Scholar'], [16, 'Exam slayer'], [20, 'Theorem tamer'], [25, 'Professor'], [30, 'Legend'],
];

// Badges: prog(stats) returns [current, target]
const BADGES = [
  { id: 'first', emoji: '🌱', name: 'First step', desc: 'Finish your first study session.', prog: (s) => [s.sessions, 1] },
  { id: 'streak3', emoji: '🔥', name: 'Warming up', desc: 'Reach a 3-day streak.', prog: (s) => [s.best, 3] },
  { id: 'streak7', emoji: '⚡', name: 'Week warrior', desc: 'Reach a 7-day streak.', prog: (s) => [s.best, 7] },
  { id: 'streak14', emoji: '🚀', name: 'Unstoppable', desc: 'Reach a 14-day streak.', prog: (s) => [s.best, 14] },
  { id: 'streak30', emoji: '👑', name: 'Habit formed', desc: 'Reach a 30-day streak.', prog: (s) => [s.best, 30] },
  { id: 'goal5', emoji: '🎯', name: 'Goal getter', desc: 'Reach your daily goal on 5 days.', prog: (s) => [s.goalsHit, 5] },
  { id: 'goal25', emoji: '🏹', name: 'Sharpshooter', desc: 'Reach your daily goal on 25 days.', prog: (s) => [s.goalsHit, 25] },
  { id: 'focus90', emoji: '🧘', name: 'Deep focus', desc: 'Study 90 minutes in a single session.', prog: (s) => [Math.floor(s.longest / 60), 90] },
  { id: 'day4h', emoji: '🏃', name: 'Marathon', desc: 'Study 4 hours in one day.', prog: (s) => [Math.floor(s.maxDay / 60), 240] },
  { id: 'pomo4', emoji: '🍅', name: 'Tomato stack', desc: 'Finish 4 pomodoros in one session.', prog: (s) => [s.maxPomos, 4] },
  { id: 'early', emoji: '🐦', name: 'Early bird', desc: 'Start a session before 8:00.', prog: (s) => [s.early ? 1 : 0, 1] },
  { id: 'late', emoji: '🦉', name: 'Night owl', desc: 'Finish a session after 22:00.', prog: (s) => [s.late ? 1 : 0, 1] },
  { id: 'mix3', emoji: '🎨', name: 'All-rounder', desc: 'Study 3 different courses in one day.', prog: (s) => [s.maxCourses, 3] },
  { id: 'h10', emoji: '⏳', name: '10 hours', desc: 'Study 10 hours in total.', prog: (s) => [Math.floor(s.total / 3600), 10] },
  { id: 'h50', emoji: '📚', name: 'Bookworm', desc: 'Study 50 hours in total.', prog: (s) => [Math.floor(s.total / 3600), 50] },
  { id: 'h100', emoji: '💯', name: 'Centurion', desc: 'Study 100 hours in total.', prog: (s) => [Math.floor(s.total / 3600), 100] },
  { id: 'lvl10', emoji: '⭐', name: 'Double digits', desc: 'Reach level 10.', prog: (s) => [s.level, 10] },
];

const ICONS = {
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l12-7.2a1 1 0 0 0 0-1.72l-12-7.2A1 1 0 0 0 7 4.8z"/></svg>',
  checkRing: '<svg class="check-ring" viewBox="0 0 48 48" fill="none" stroke="#2A1A00" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="18" stroke-opacity=".35"/><path d="M16 24.5l5.5 5.5L32.5 18"/></svg>',
};
function flameSvg(lit, size = 1) {
  return `<svg viewBox="0 0 24 24" class="flame-svg${lit ? ' lit' : ''}" style="--fs:${size}" aria-hidden="true">
    <path class="f-outer" d="M12 2.5c1.9 3.1 6 6 6 11a6 6 0 0 1-12 0c0-2.6 1.3-4.4 2.5-5.7.2 2 1.1 3.3 2.2 3.7-.5-3.2.1-6.1 1.3-9z"/>
    <path class="f-inner" d="M12.2 10.2c1 1.6 3 3.1 3 5.4a3.2 3.2 0 0 1-6.4 0c0-1.3.6-2.2 1.2-2.9.1 1 .6 1.6 1.1 1.8-.2-1.6.2-3 1.1-4.3z"/>
  </svg>`;
}

/* ---------------- Small helpers ---------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const DAY_MS = 86400000;
const pad = (n) => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = (n) => Math.round(n).toLocaleString('en-US');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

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
function timeOfDay() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 18) return 'afternoon';
  if (h >= 18 && h < 23) return 'evening';
  return 'night';
}
function greeting() {
  return {
    morning: ['Good morning', '☀️'],
    afternoon: ['Good afternoon', '👋'],
    evening: ['Good evening', '🌆'],
    night: ['Late night', '🌙'],
  }[timeOfDay()];
}
// Small progress ring for one day (week strip, history)
function dayRingSvg(key, sec, { size = 40, r = 15, w = 5, check = false } = {}) {
  const C = 2 * Math.PI * r;
  const c = size / 2;
  const goal = dayGoal(key);
  const pct = Math.min(1, sec / ringScale(key));
  const done = goal > 0 && sec >= goal * 60;
  return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle class="t" cx="${c}" cy="${c}" r="${r}" fill="none" stroke-width="${w}"/>
    ${pct > 0 ? `<circle class="p" cx="${c}" cy="${c}" r="${r}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 ${c} ${c})"/>` : ''}
    ${check && done ? `<path class="ck" d="M${c - 5.5} ${c + 0.5}l3.5 3.5 7-7.5"/>` : ''}
  </svg>`;
}
function rollText(el, prev, next) {
  if (!el || !prev || prev === next || reducedMotion()) return;
  el.innerHTML = [...next].map((ch, i) => `<span class="d${prev[i] !== ch ? ' roll' : ''}" style="display:inline-block">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  el.classList.add('clock');
}
function hashStr(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }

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
      haptics: true,
      fancyBg: true,
      lastCourse: 'analysis',
      lastMode: 'free',
    },
    days: {},             // dateKey -> {goal, streakMin}: settings frozen once the day is over
    overrides: {},        // dateKey -> goal minutes for one specific day
    celebrated: {},       // dateKey -> true once the goal celebration has played
    streakCelebrated: {}, // dateKey -> true once "streak extended" has played
    badges: {},           // badge id -> timestamp unlocked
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
    streakCelebrated: s.streakCelebrated || {},
    badges: s.badges || {},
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
  enterTimer: null,
  prevRingText: null,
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

function buildDayTotals(includeTimer = true) {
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
  if (t && includeTimer) add(dateKey(t.sessionStart), t.courseId, timerStudyMs(t, Date.now()) / 1000, 0);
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

function badgeStats(totals, prog) {
  const s = { sessions: state.sessions.length, total: 0, longest: 0, early: false, late: false, maxPomos: 0, maxDay: 0, goalsHit: 0, maxCourses: 0, best: prog.best, level: levelFromXp(prog.xp) };
  for (const x of state.sessions) {
    s.total += x.duration;
    s.longest = Math.max(s.longest, x.duration);
    s.maxPomos = Math.max(s.maxPomos, x.pomodoros || 0);
    const sh = new Date(x.start).getHours();
    const eh = new Date(x.end).getHours();
    if (sh >= 4 && sh < 8) s.early = true;
    if (eh >= 22 || eh < 4) s.late = true;
  }
  for (const [k, d] of totals) {
    s.maxDay = Math.max(s.maxDay, d.total);
    const g = dayGoal(k);
    if (g > 0 && d.total >= g * 60) s.goalsHit += 1;
    s.maxCourses = Math.max(s.maxCourses, Object.values(d.byCourse).filter((b) => b.sec >= 60).length);
  }
  return s;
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

function startTimer(btn) {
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
  renderView();
  const sheet = $('#timer-sheet');
  if (btn && sheet.animate && !reducedMotion()) {
    // Grow the timer screen out of the Start button
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    sheet.classList.add('reveal');
    renderTimer();
    const anim = sheet.animate(
      [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }],
      { duration: 700, easing: 'cubic-bezier(.65,0,.35,1)' }
    );
    const done = () => sheet.classList.remove('reveal');
    anim.onfinish = done;
    anim.oncancel = done;
  } else {
    renderTimer();
  }
  revealRing($('#timer-sheet svg.ring'), 300);
  chime('start');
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
  const before = computeProgress(buildDayTotals(false));
  const s = {
    id: uid(), courseId: t.courseId, start: t.sessionStart, end: now,
    duration: Math.round(ms / 1000), mode: t.mode, pomodoros: t.pomos || 0,
  };
  state.sessions.push(s);
  state.timer = null;
  ensureFirstDay();
  save();
  afterTimerEnd();
  const totals = buildDayTotals(false);
  const after = computeProgress(totals);
  const key = dateKey(s.start);
  celebrate({
    type: 'session', course: courseOf(s.courseId), sec: s.duration,
    xp: after.xp - before.xp, before: levelInfo(before.xp), after: levelInfo(after.xp),
    daySec: totals.get(key)?.total || 0, goal: dayGoal(key),
  });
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
    chime('done');
    toast(`🍅 Pomodoro ${t.phaseNo} done! Take a ${breakMinutes(t)}-minute break.`);
  } else {
    chime('back');
    toast('⏰ Break over. Ready for the next one?');
  }
  renderTimer();
  renderView();
  const sheet = $('#timer-sheet');
  if (ui.timerOpen) {
    sheet.classList.remove('flash');
    void sheet.offsetWidth;
    sheet.classList.add('flash');
    if (t.phase === 'break') {
      const box = $('.ts-ringbox')?.getBoundingClientRect();
      if (box) confetti({ x: box.left + box.width / 2, y: box.top + box.height / 2, count: 70, colors: [courseOf(t.courseId).color, '#FFD584', '#FFFFFF'] });
    }
  }
}

/* ---------------- Sound, haptics, screen ---------------- */

let audioCtx = null;
function unlockAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch { /* no audio */ }
}
function chime(kind) {
  if (!state.settings.sound || !audioCtx) return;
  const tunes = {
    start: [[523, 0], [784, 0.09]],
    done: [[660, 0], [880, 0.16], [1100, 0.32]],
    back: [[880, 0], [660, 0.18]],
    goal: [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]],
    level: [[392, 0], [523, 0.1], [659, 0.2], [784, 0.3], [1047, 0.42], [1319, 0.56]],
    badge: [[784, 0], [1175, 0.12]],
  };
  try {
    for (const [f, at] of tunes[kind] || []) {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const t0 = audioCtx.currentTime + at;
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + 0.5);
    }
  } catch { /* ignore */ }
}

// Haptics: Android has vibrate(); on iPhone (iOS 18+), tapping a hidden
// switch control makes Safari play a short system haptic.
function haptic() {
  if (!state.settings.haptics) return;
  try {
    if (navigator.vibrate) { navigator.vibrate(8); return; }
    const label = document.createElement('label');
    label.ariaHidden = 'true';
    label.style.display = 'none';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    label.appendChild(input);
    document.head.appendChild(label);
    label.click();
    label.remove();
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

/* ---------------- Motion helpers ---------------- */

function confetti({ x = innerWidth / 2, y = innerHeight * 0.4, count = 140, colors } = {}) {
  if (reducedMotion()) return;
  const palette = colors || [...activeCourses().map((c) => c.color), '#FFB547', '#FFD584', '#FFFFFF'];
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const parts = Array.from({ length: count }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
    const speed = 5 + Math.random() * 11;
    return {
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.35,
      w: 5 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      color: palette[Math.floor(Math.random() * palette.length)],
      round: Math.random() < 0.3,
      wobble: Math.random() * 10,
    };
  });
  const start = performance.now();
  const frame = (now) => {
    const t = now - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    let alive = false;
    for (const p of parts) {
      p.vy += 0.32;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx + Math.sin((t / 160) + p.wobble) * 0.6;
      p.y += p.vy;
      p.rot += p.vr;
      if (p.y < innerHeight + 30) alive = true;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, 1.6 - t / 2600));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 2);
      ctx.restore();
    }
    if (alive && t < 4200) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

// Animate a number from 0 to data-count
function countUp(el, delay = 0, dur = 1000) {
  const to = Number(el.dataset.count);
  const f = el.dataset.fmt === 'dur' ? fmtDur : fmtNum;
  if (reducedMotion() || !to) { el.textContent = f(to); return; }
  el.textContent = f(0);
  let start = null;
  const step = (ts) => {
    if (start === null) start = ts + delay;
    const p = Math.min(1, Math.max(0, (ts - start) / dur));
    el.textContent = f(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Sweep a ring in from zero
function revealRing(svg, delay = 0) {
  if (!svg || reducedMotion()) return;
  const m = svg.querySelector('.ring-reveal');
  if (!m || !m.animate) return;
  const C = Number(m.dataset.c);
  m.animate([{ strokeDashoffset: C }, { strokeDashoffset: 0 }], { duration: 1300, delay, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
}

// Odometer-style clock: changed digits roll in
function setClock(el, text) {
  const prev = el.dataset.text || '';
  if (prev === text) return;
  el.dataset.text = text;
  el.classList.add('clock');
  el.classList.toggle('long', text.length > 5);
  el.innerHTML = [...text].map((ch, i) => `<span class="d${prev[i] !== ch && prev.length === text.length ? ' roll' : ''}">${ch}</span>`).join('');
}

/* ---------------- Celebrations ---------------- */

const celebQueue = [];
let celebShowing = false;
function celebrate(c) {
  celebQueue.push(c);
  if (!celebShowing) nextCelebration();
}
function nextCelebration() {
  const el = $('#celebrate');
  const c = celebQueue.shift();
  if (!c) {
    celebShowing = false;
    el.classList.remove('open', 'closing');
    return;
  }
  celebShowing = true;
  el.classList.remove('closing');
  el.style.setProperty('--c', c.color || c.course?.color || '#FFB547');
  el.innerHTML = celebrationHtml(c);
  el.classList.add('open');
  $$('[data-count]', el).forEach((n, i) => countUp(n, 350 + i * 150, 1100));
  const fill = $('.sum-fill', el);
  if (fill) nextFrame().then(() => { fill.style.width = `${fill.dataset.to}%`; });
  const card = $('.cb-card', el);
  setTimeout(() => {
    const r = card.getBoundingClientRect();
    const big = c.type !== 'session';
    confetti({ x: r.left + r.width / 2, y: r.top + 90, count: big ? 160 : 70, colors: c.type === 'session' ? [c.course.color, '#FFD584', '#FFFFFF'] : undefined });
  }, 250);
  chime({ level: 'level', goal: 'goal', streak: 'goal', badge: 'badge', session: 'badge' }[c.type]);
}
function closeCelebration() {
  const el = $('#celebrate');
  el.classList.add('closing');
  setTimeout(nextCelebration, 230);
}

function celebrationHtml(c) {
  const rays = '<div class="cb-rays"></div>';
  const btn = (label) => `<button class="btn primary" data-action="celebrate-next">${label}</button>`;
  if (c.type === 'level') {
    return `<div class="cb-card">
      <div class="cb-visual">${rays}<div class="cb-badge">${c.level}</div></div>
      <div class="cb-kicker">Level up</div>
      <h2>Level ${c.level}!</h2>
      <p>You’re now a <b>${titleFor(c.level)}</b>. Keep stacking those hours.</p>
      ${btn('Let’s go')}
    </div>`;
  }
  if (c.type === 'goal') {
    return `<div class="cb-card">
      <div class="cb-visual">${rays}<div class="cb-badge gold">${ICONS.checkRing}</div></div>
      <div class="cb-kicker">+${XP_GOAL_BONUS} XP</div>
      <h2>Daily goal reached!</h2>
      <p>${fmtDur(c.goal * 60)} done. Everything from here is bonus XP.</p>
      ${btn('Keep going')}
    </div>`;
  }
  if (c.type === 'streak') {
    return `<div class="cb-card">
      <div class="cb-visual">${rays}<div class="cb-badge ember">${flameSvg(true)}</div></div>
      <div class="cb-kicker">Streak milestone</div>
      <h2>${c.n}-day streak!</h2>
      <p>${c.n} days in a row. Don’t break the chain now.</p>
      ${btn('Keep it burning')}
    </div>`;
  }
  if (c.type === 'badge') {
    return `<div class="cb-card">
      <div class="cb-visual">${rays}<div class="cb-badge round">${c.badge.emoji}</div></div>
      <div class="cb-kicker">Badge unlocked</div>
      <h2>${c.badge.name}</h2>
      <p>${c.badge.desc}</p>
      ${btn('Nice')}
    </div>`;
  }
  // Session summary
  const lvlUp = c.after.level > c.before.level;
  const from = (c.before.pct * 100).toFixed(1);
  const to = lvlUp ? 100 : (c.after.pct * 100).toFixed(1);
  const dayLine = c.goal > 0
    ? (c.daySec >= c.goal * 60 ? `Today: ${fmtDur(c.daySec)}, goal reached ✓` : `Today: ${fmtDur(c.daySec)} of ${fmtDur(c.goal * 60)}, ${fmtDur(c.goal * 60 - c.daySec)} to go`)
    : `Today: ${fmtDur(c.daySec)} on a rest day`;
  return `<div class="cb-card">
    <div class="cb-kicker"><i class="dot" style="--c:${c.course.color}"></i>${esc(c.course.name)}</div>
    <h2>Session saved</h2>
    <div class="sum-big" data-count="${c.sec}" data-fmt="dur">${fmtDur(c.sec)}</div>
    <div class="sum-xp">+<span data-count="${c.xp}">${fmtNum(c.xp)}</span> XP</div>
    <div class="sum-level">
      <div>Level ${c.before.level}${lvlUp ? ` → ${c.after.level}` : ''}</div>
      <div class="lv-bar"><span class="sum-fill" style="width:${from}%" data-to="${to}"></span></div>
    </div>
    <p>${dayLine}</p>
    ${btn('Nice')}
  </div>`;
}

function checkCelebrations() {
  const totals = buildDayTotals();
  const prog = computeProgress(totals);
  const today = todayKey();
  const goal = dayGoal(today);
  const sec = totals.get(today)?.total || 0;
  let changed = false;

  if (goal > 0 && sec >= goal * 60 && !state.celebrated[today]) {
    state.celebrated[today] = true;
    changed = true;
    celebrate({ type: 'goal', goal, color: '#FFB547' });
  }
  if (prog.todayCounts && !state.streakCelebrated[today]) {
    state.streakCelebrated[today] = true;
    changed = true;
    if (STREAK_MILESTONES.includes(prog.streak)) celebrate({ type: 'streak', n: prog.streak, color: '#FF8A3D' });
    else toast(prog.streak === 1 ? '🔥 Streak started! Come back tomorrow.' : `🔥 Streak extended: ${prog.streak} days`);
  }
  const level = levelFromXp(prog.xp);
  if (level > state.seenLevel) {
    state.seenLevel = level;
    changed = true;
    celebrate({ type: 'level', level, color: '#FFB547' });
  } else if (level < state.seenLevel) {
    state.seenLevel = level;
    changed = true;
  }

  const savedTotals = buildDayTotals(false);
  const stats = badgeStats(savedTotals, computeProgress(savedTotals));
  const fresh = BADGES.filter((b) => { const [cur, target] = b.prog(stats); return cur >= target && !state.badges[b.id]; });
  fresh.forEach((b) => { state.badges[b.id] = Date.now(); });
  if (fresh.length) changed = true;
  fresh.slice(0, 3).forEach((b) => celebrate({ type: 'badge', badge: b, color: '#B88CFF' }));
  if (fresh.length > 3) toast(`🏅 ${fresh.length - 3} more badges unlocked. See Stats.`);

  if (changed) save();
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
    setTimeout(nextToast, 400);
  }, 2700);
}

/* ---------------- Shared pieces of UI ---------------- */

// Ring segments (one per course), plus a glowing head at the end of the progress
function ringSegments(day, scaleSec, cx, r, stroke, live) {
  const C = 2 * Math.PI * r;
  const entries = orderedEntries(day.byCourse);
  const gap = entries.length > 1 ? 3 : 0;
  let off = 0;
  let html = '';
  let lastColor = null;
  for (const [c, b] of entries) {
    const len = Math.min((b.sec / scaleSec) * C, C - off);
    if (len <= 0) break;
    const drawn = Math.max(0.01, len - gap);
    html += `<circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${c.color}" stroke-width="${stroke}" stroke-dasharray="${drawn.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${cx} ${cx})"/>`;
    off += len;
    lastColor = c.color;
  }
  if (lastColor && off < C - 1) {
    const a = (off / C) * 2 * Math.PI - Math.PI / 2;
    const hx = cx + r * Math.cos(a);
    const hy = cx + r * Math.sin(a);
    html += `<g class="head" style="--hc:${lastColor}"><circle cx="${hx.toFixed(2)}" cy="${hy.toFixed(2)}" r="${stroke / 2}" fill="${lastColor}"/><circle class="head-core" cx="${hx.toFixed(2)}" cy="${hy.toFixed(2)}" r="${(stroke / 4.5).toFixed(2)}"/></g>`;
  }
  return { html, done: day.total >= scaleSec, live };
}

function ringSvg(day, scaleSec, { size = 260, stroke = 18, id = 'r', live = false } = {}) {
  const cx = size / 2;
  const r = cx - stroke / 2 - 8;
  const C = 2 * Math.PI * r;
  const seg = ringSegments(day, scaleSec, cx, r, stroke, live);
  const halo = seg.done ? `<circle class="halo" cx="${cx}" cy="${cx}" r="${r + stroke / 2 + 5}" fill="none" stroke-width="2.5"/>` : '';
  return `<svg viewBox="0 0 ${size} ${size}" class="ring${seg.done ? ' done' : ''}${live ? ' live' : ''}" aria-hidden="true">
    <defs><mask id="${id}-mask"><circle class="ring-reveal" data-c="${C.toFixed(2)}" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="#fff" stroke-width="${stroke + 10}" stroke-dasharray="${C.toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 ${cx} ${cx})"/></mask></defs>
    <circle class="ring-track" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke-width="${stroke}"/>
    ${halo}
    <g mask="url(#${id}-mask)">${seg.html}</g>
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

function segmented(options, selected, action, attr) {
  const idx = Math.max(0, options.findIndex(([v]) => v === selected));
  return `<div class="segmented" role="radiogroup" style="--n:${options.length};--idx:${idx}">
    <span class="seg-thumb" aria-hidden="true"></span>
    ${options.map(([v, label]) => `<button class="${v === selected ? 'sel' : ''}" role="radio" aria-checked="${v === selected}" data-action="${action}" data-${attr}="${v}">${label}</button>`).join('')}
  </div>`;
}
function moveSegmented(btn) {
  const seg = btn.closest('.segmented');
  const buttons = $$('button', seg);
  const idx = buttons.indexOf(btn);
  seg.style.setProperty('--idx', idx);
  buttons.forEach((b) => { b.classList.toggle('sel', b === btn); b.setAttribute('aria-checked', String(b === btn)); });
}

const row = (label, control) => `<div class="row"><span class="row-label">${label}</span>${control}</div>`;
const switchBtn = (key) => `<button class="switch" role="switch" aria-checked="${!!state.settings[key]}" data-action="toggle" data-key="${key}" aria-label="Toggle"></button>`;

function sessionRow(s, i = 0) {
  const c = courseOf(s.courseId);
  const meta = [`${fmtTime(s.start)}–${fmtTime(s.end)}`];
  if (s.pomodoros) meta.push(`${s.pomodoros} 🍅`);
  if (s.manual) meta.push('added by hand');
  return `<button class="session-row" style="--c:${c.color};--i:${Math.min(i, 10)}" data-action="edit-session" data-id="${s.id}">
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
  if (dayGoal(today) === 0) return `Rest day, your streak is safe. ${fmtDur(Math.max(60, min - sec))} would still add a day.`;
  const left = Math.max(60, min - sec);
  if (prog.streak > 0) return `Study ${fmtDur(left)} more today to keep it alive.`;
  return sec > 0 ? `${fmtDur(left)} more today starts a streak.` : `Study ${fmtDur(min)} today to start a streak.`;
}

function nudge(totals, today) {
  const sec = totals.get(today)?.total || 0;
  const goal = dayGoal(today) * 60;
  const yest = totals.get(addDays(today, -1))?.total || 0;
  const pick = (list) => list[hashStr(today) % list.length];
  if (state.timer && state.timer.runStart && state.timer.phase === 'study') return ['🎧', 'In the zone. Keep going.'];
  if (goal === 0) return sec ? ['🌙', 'Rest day, and you still showed up. Respect.'] : ['🌙', 'Rest day. Recharge, you earned it.'];
  if (sec === 0) {
    return pick([
      ['☀️', 'Fresh day. Start with one 25-minute block.'],
      ['🚀', 'The first session is the hardest. Just start.'],
      ['🎯', `${fmtDur(goal)} today. You’ve got this.`],
      ['🧠', 'Future you will thank you. Start a session.'],
    ]);
  }
  if (sec >= goal) return sec >= goal * 1.5 ? ['🏆', 'Way past your goal. Legendary.'] : ['🏆', 'Goal crushed. Anything more is bonus XP.'];
  const left = Math.max(60, goal - sec);
  if (yest > sec && yest - sec < left) return ['📈', `${fmtDur(Math.max(60, yest - sec))} more and you beat yesterday.`];
  if (sec / goal >= 0.8) return ['🔥', `Almost there, only ${fmtDur(left)} left!`];
  if (sec / goal >= 0.5) return ['💪', `Over halfway. ${fmtDur(left)} to go.`];
  return ['✨', `Good start. ${fmtDur(left)} to go.`];
}

function renderToday() {
  const totals = buildDayTotals();
  const prog = computeProgress(totals);
  const today = todayKey();
  const day = totals.get(today) || emptyDay();
  const goal = dayGoal(today);
  const L = levelInfo(prog.xp);
  const t = state.timer;
  const running = !!(t && t.runStart && t.phase === 'study');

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
  const [nEmoji, nText] = nudge(totals, today);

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
      <span class="as-clock" data-live="clock"></span>
    </button>`;
  } else {
    const courses = activeCourses();
    const cid = defaultCourseId();
    const mode = state.settings.lastMode;
    const cur = courseOf(cid || '');
    start = courses.length ? `<section class="start" style="--c:${cur.color}">
      <h2>Start studying</h2>
      <div class="chips" role="radiogroup" aria-label="Course">
        ${courses.map((c) => {
          const t = day.byCourse[c.id]?.sec || 0;
          return `<button class="chip${c.id === cid ? ' sel' : ''}" style="--c:${c.color}" role="radio" aria-checked="${c.id === cid}" data-action="pick-course" data-id="${c.id}"><i class="dot"></i>${esc(c.name)}${t >= 60 ? `<span class="chip-t">${fmtDur(t)}</span>` : ''}</button>`;
        }).join('')}
      </div>
      ${segmented([['free', 'Free timer'], ['pomodoro', 'Pomodoro 🍅']], mode, 'pick-mode', 'mode')}
      <p class="mode-note">${modeNote(mode)}</p>
      <button class="btn go" data-action="start">${ICONS.play}<span class="go-label">Start ${esc(cur.name)}</span></button>
    </section>` : `<section class="start"><h2>Start studying</h2><div class="list"><p class="empty">Add a course in Settings to start your first session.</p></div></section>`;
  }

  const todaySessions = state.sessions.filter((s) => dateKey(s.start) === today).sort((a, b) => b.start - a.start);
  const flameSize = 1 + Math.min(prog.streak, 30) / 60;

  const [greet, greetEmoji] = greeting();
  const monday = addDays(today, -weekdayIdx(today));
  const week = Array.from({ length: 7 }, (_, i) => {
    const k = addDays(monday, i);
    const sec = totals.get(k)?.total || 0;
    const cls = ['wd'];
    if (k === today) cls.push('today');
    if (k > today) cls.push('future');
    if (dayGoal(k) === 0) cls.push('rest');
    if (dayGoal(k) > 0 && sec >= dayGoal(k) * 60) cls.push('done');
    return `<button class="${cls.join(' ')}" style="--i:${i}" data-action="open-day" data-key="${k}" aria-label="${fmtDayLong(k)}: ${fmtDur(sec)}">
      <span class="wd-l">${WD_SHORT[i][0]}</span>${dayRingSvg(k, k > today ? 0 : sec, { check: true })}
    </button>`;
  }).join('');
  return `
    <header class="top">
      <div class="date">${fmtDayLong(today)}</div>
      <button class="lv-chip" data-action="tab" data-tab="stats" aria-label="Level ${L.level}, open stats">
        <span class="lv-mini">${miniRing(L.pct)}<b>${L.level}</b></span>
        <span class="lv-text"><b>${L.title}</b><small>${fmtNum(L.need - L.into)} XP to go</small></span>
      </button>
    </header>
    <h1 class="greet">${greet}<span class="e">${greetEmoji}</span></h1>
    ${install}
    <div class="week-strip glass" aria-label="This week">${week}</div>
    <button class="ring-wrap" data-action="edit-goal" aria-label="Studied ${fmtDur(day.total)} today. Change today's goal">
      ${ringSvg(day, ringScale(today), { id: 'today', live: running })}
      <span class="ring-center">
        <span class="ring-big" data-count="${Math.floor(day.total)}" data-fmt="dur">${fmtDur(day.total)}</span>
        <span class="ring-sub${reached ? ' reached' : ''}">${sub}</span>
        ${state.goalHintSeen ? '' : '<span class="ring-hint">Tap to change today\u2019s goal</span>'}
      </span>
    </button>
    <div class="legend">${legend}</div>
    <p class="nudge"><span class="e">${nEmoji}</span>${nText}</p>
    <section class="streak${prog.todayCounts ? ' lit' : ''}">
      <div class="flame">${flameSvg(prog.todayCounts, flameSize)}${prog.todayCounts ? '<span class="sparks"><i></i><i></i><i></i></span>' : ''}</div>
      <div>
        <div class="streak-num">${prog.streak > 0 ? `${prog.streak}-day streak` : 'No streak yet'}</div>
        <div class="streak-hint">${streakHint(prog, today, day.total)}</div>
      </div>
      <div class="streak-best"><b>${prog.best}</b>best</div>
    </section>
    ${start}
    <section class="group">
      <h2>Today’s sessions</h2>
      <div class="list">${todaySessions.length ? todaySessions.map(sessionRow).join('') : '<p class="empty"><span class="e">📖</span>Nothing yet. Your first session will show up here.</p>'}</div>
      <button class="text-btn" data-action="add-session">Add a session by hand</button>
    </section>`;
}

function modeNote(mode) {
  const p = state.settings.pomodoro;
  return mode === 'pomodoro'
    ? `${p.work} min of focus, then a ${p.short} min break. Every ${p.every} pomodoros, a ${p.long} min break.`
    : 'Counts up until you finish. Pause whenever you need.';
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
      cells += `<button class="${cls.join(' ')}" style="--i:${w - (WEEKS - 14) > 0 ? w - (WEEKS - 14) : 0};--r:${r}" data-action="select-day" data-key="${k}" aria-label="${fmtDayLong(k)}: ${fmtDur(sec)}"></button>`;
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
  const cols = keys.map((k, i) => {
    const d = totals.get(k) || emptyDay();
    const goal = dayGoal(k) * 60;
    const segs = orderedEntries(d.byCourse)
      .map(([c, b]) => `<i style="--c:${c.color};height:${((b.sec / d.total) * 100).toFixed(2)}%"></i>`)
      .join('');
    return `<div class="bar-col">
      <div class="bar-val">${d.total >= 60 ? fmtCompact(d.total) : ''}</div>
      <div class="bar-track">
        <div class="bar-stack" style="--i:${i};height:${((d.total / max) * 100).toFixed(2)}%">${segs}</div>
        ${goal > 0 ? `<div class="goal-mark" style="bottom:${((goal / max) * 100).toFixed(2)}%"></div>` : ''}
      </div>
      <div class="bar-lbl${k === today ? ' today' : ''}">${WD_SHORT[weekdayIdx(k)][0]}</div>
    </div>`;
  });
  return `<div class="chart">${cols.join('')}</div><p class="chart-note">Dashed lines are your daily goals.</p>`;
}

function courseBodyHtml(totals) {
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
  return `
    <div class="summary">
      <div><b data-count="${Math.floor(total)}" data-fmt="dur">${fmtDur(total)}</b><span>Total</span></div>
      <div><b data-count="${sessions}">${sessions}</b><span>Sessions</span></div>
      <div><b data-count="${Math.floor(total / days)}" data-fmt="dur">${fmtDur(total / days)}</b><span>Per day</span></div>
    </div>
    <div class="list">${entries.length ? entries.map(([c, b], i) => `
      <div class="cb-row" style="--c:${c.color};--i:${i}">
        <div class="cb-top"><i class="dot"></i>${esc(c.name)}<b>${fmtDur(b.sec)}</b></div>
        <div class="cb-bar"><span style="width:${((b.sec / max) * 100).toFixed(1)}%"></span></div>
        <div class="cb-meta">${Math.round((b.sec / total) * 100)}% of your time, ${plural(b.n, 'session')}${b.n ? `, ${fmtDur(b.sec / b.n)} on average` : ''}</div>
      </div>`).join('') : `<p class="empty">No study time ${label}.</p>`}
    </div>`;
}

function badgesHtml(stats) {
  const got = BADGES.filter((b) => state.badges[b.id]).length;
  return `<p class="fine">${got} of ${BADGES.length} unlocked. Tap one to see how to get it.</p>
    <div class="badges">${BADGES.map((b, i) => {
      const unlocked = !!state.badges[b.id];
      const [cur, target] = b.prog(stats);
      return `<button class="badge${unlocked ? ' got' : ''}" style="--i:${i}" data-action="badge" data-id="${b.id}">
        <span class="b-icon">${b.emoji}</span>
        <span class="b-name">${b.name}</span>
        ${unlocked ? '' : `<span class="b-prog"><span style="width:${Math.min(100, (cur / target) * 100).toFixed(0)}%"></span></span>`}
      </button>`;
    }).join('')}</div>`;
}

function renderStats() {
  const totals = buildDayTotals();
  const prog = computeProgress(totals);
  const L = levelInfo(prog.xp);
  const sel = ui.selectedDay || todayKey();
  const saved = buildDayTotals(false);
  const stats = badgeStats(saved, computeProgress(saved));
  return `
    <header class="page-head"><h1>Stats</h1></header>
    <section class="level-card">
      <div class="lv-badge">${L.level}</div>
      <div class="lv-info">
        <div class="lv-title">${L.title}</div>
        <div class="lv-bar"><span style="width:${(L.pct * 100).toFixed(1)}%"></span></div>
        <div class="lv-sub">${fmtNum(L.need - L.into)} XP to level ${L.level + 1}, <span data-count="${prog.xp}">${fmtNum(prog.xp)}</span> XP in total</div>
      </div>
    </section>
    <div class="duo">
      <div class="stat fire"><b><span data-count="${prog.streak}">${prog.streak}</span><span class="e">🔥</span></b><span>Day streak</span></div>
      <div class="stat trophy"><b><span data-count="${prog.best}">${prog.best}</span><span class="e">🏆</span></b><span>Best streak</span></div>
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
      ${segmented([['week', 'Week'], ['month', 'Month'], ['all', 'All time']], ui.statsPeriod, 'period', 'period')}
      <div id="cb-body">${courseBodyHtml(totals)}</div>
    </section>
    <section class="group">
      <h2>Badges</h2>
      ${badgesHtml(stats)}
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
  let n = 0;
  for (const [k, list] of groups) {
    if (k < cutoff) { hidden += list.length; continue; }
    const total = list.reduce((sum, s) => sum + s.duration, 0);
    const goal = dayGoal(k);
    const reached = goal > 0 && total >= goal * 60;
    body += `<section class="day-group">
      <div class="day-head"><h3><span class="day-ring">${dayRingSvg(k, total, { size: 20, r: 7.5, w: 3 })}</span>${relDay(k)}</h3><span class="${reached ? 'ok' : ''}">${fmtDur(total)}${goal > 0 ? ` / ${fmtDur(goal * 60)}` : ''}${reached ? ' ✓' : ''}</span></div>
      <div class="list">${list.map((s) => sessionRow(s, n++)).join('')}</div>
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
        ${row('Sounds', switchBtn('sound'))}
        ${row('New day starts at', stepper({ key: 'dayStartHour', value: s.dayStartHour, step: 1, min: 0, max: 6, fmt: 'hour' }))}
      </div>
      <p class="fine" style="margin-top:8px">Sessions before this hour count for the day before, so a late night stays one day.</p>
    </section>
    <section class="group">
      <h2>Look and feel</h2>
      <div class="list">
        ${row('Haptic feedback', switchBtn('haptics'))}
        ${row('Animated background', switchBtn('fancyBg'))}
      </div>
      <p class="fine" style="margin-top:8px">Turn off the animated background to save a little battery.</p>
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

function timerRingHtml(t) {
  const key = dateKey(t.sessionStart);
  const day = buildDayTotals().get(key) || emptyDay();
  const size = 320, stroke = 14, cx = 160;
  const r = cx - stroke / 2 - 8;
  const C = 2 * Math.PI * r;
  const ri = r - 24;
  const Ci = 2 * Math.PI * ri;
  const seg = ringSegments(day, ringScale(key), cx, r, stroke, true);
  const running = !!t.runStart;
  let inner;
  if (t.mode === 'pomodoro') {
    inner = `<circle id="ts-phase" cx="${cx}" cy="${cx}" r="${ri}" fill="none" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 ${Ci.toFixed(2)}" transform="rotate(-90 ${cx} ${cx})"/>`;
  } else {
    const secInMin = Math.floor(timerStudyMs(t, Date.now()) / 1000) % 60;
    inner = `<g class="orbit${running ? '' : ' paused'}" style="animation-delay:-${secInMin}s">
      <circle class="orbit-trail" cx="${cx}" cy="${cx}" r="${ri}" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 ${(Ci - 70).toFixed(2)} 70 0" transform="rotate(-90 ${cx} ${cx})"/>
      <circle class="orbit-dot" cx="${cx}" cy="${cx - ri}" r="5"/>
    </g>`;
  }
  return `<svg viewBox="0 0 ${size} ${size}" class="ring live${seg.done ? ' done' : ''}" aria-hidden="true">
    <defs><mask id="ts-mask"><circle class="ring-reveal" data-c="${C.toFixed(2)}" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="#fff" stroke-width="${stroke + 10}" stroke-dasharray="${C.toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 ${cx} ${cx})"/></mask></defs>
    <circle class="ring-track" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke-width="${stroke}"/>
    ${seg.done ? `<circle class="halo" cx="${cx}" cy="${cx}" r="${r + stroke / 2 + 5}" fill="none" stroke-width="2.5"/>` : ''}
    <g mask="url(#ts-mask)"><g id="ts-segs" data-cx="${cx}" data-r="${r}" data-stroke="${stroke}">${seg.html}</g></g>
    <circle class="inner-track" cx="${cx}" cy="${cx}" r="${ri}" fill="none" stroke-width="5" data-ci="${Ci.toFixed(2)}"/>
    ${inner}
  </svg>`;
}

function timerSheetHtml(t) {
  const c = courseOf(t.courseId);
  const pomo = t.mode === 'pomodoro';
  const every = state.settings.pomodoro.every;
  let phase;
  let note = '';
  let main;
  if (t.waiting && t.phase === 'break') {
    phase = `Pomodoro ${t.phaseNo} done 🎉`;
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
    phase = pomo ? (t.phase === 'study' ? `Pomodoro ${t.phaseNo}` : isLongBreak(t) ? 'Long break ☕' : 'Short break ☕') : 'Studying';
    main = t.phase === 'break'
      ? '<button class="btn soft" data-action="skip-break">End break early</button>'
      : '<button class="btn soft" data-action="pause">Pause</button>';
  }
  const filled = t.phase === 'break' ? ((t.phaseNo - 1) % every) + 1 : (t.phaseNo - 1) % every;
  const nowIdx = t.phase === 'study' && t.runStart ? filled : -1;
  const dots = pomo ? `<div class="ts-dots" aria-label="${filled} of ${every} pomodoros in this round">${Array.from({ length: every }, (_, i) => `<i class="${i < filled ? 'on' : ''}${i === nowIdx ? ' now' : ''}"></i>`).join('')}</div>` : '';
  return `
    <div class="ts-top">
      <button class="icon-btn" data-action="timer-minimize" aria-label="Minimize timer">${ICONS.down}</button>
      <span class="ts-course"><i class="dot" style="--c:${c.color}"></i>${esc(c.name)}</span>
      <span class="spacer"></span>
    </div>
    <div class="ts-body${t.runStart ? '' : ' paused'}">
      <div class="ts-ringbox">
        <div class="ts-glow"></div>
        <div id="ts-ring">${timerRingHtml(t)}</div>
        <div class="ts-center">
          <div class="ts-phase">${phase}</div>
          <div class="ts-clock" data-live="clock"></div>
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
  const label = t.waiting ? 'Ready' : !t.runStart ? 'Paused' : t.phase === 'break' ? 'Break' : '';
  mini.innerHTML = `<i class="dot" style="--c:${c.color}"></i><span>${esc(c.name)}</span><span class="mini-clock" data-live="clock"></span>${label ? `<span class="mini-state">${label}</span>` : ''}`;
  lockScroll();
  updateLive();
}

function updateLive() {
  const t = state.timer;
  if (!t) return;
  const now = Date.now();
  const d = timerDisplay(t, now);
  $$('[data-live="clock"]').forEach((e) => setClock(e, d.clock));
  const studied = $('[data-live="studied"]');
  if (studied) studied.textContent = `${fmtDur(d.studied / 1000)} studied this session`;
  if (!ui.timerOpen) return;
  const key = dateKey(t.sessionStart);
  const day = buildDayTotals().get(key) || emptyDay();
  const segs = $('#ts-segs');
  if (segs) {
    const seg = ringSegments(day, ringScale(key), Number(segs.dataset.cx), Number(segs.dataset.r), Number(segs.dataset.stroke), true);
    segs.innerHTML = seg.html;
  }
  const phase = $('#ts-phase');
  if (phase) {
    const Ci = Number($('#timer-sheet .inner-track').dataset.ci);
    phase.setAttribute('stroke-dasharray', `${(d.frac * Ci).toFixed(2)} ${Ci.toFixed(2)}`);
  }
  const note = $('[data-live="goal-note"]');
  const goal = dayGoal(key);
  if (note) note.textContent = goal > 0 ? `${fmtDur(day.total)} of your ${fmtDur(goal * 60)} goal today` : `${fmtDur(day.total)} today (rest day)`;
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

function openBadgeSheet(id) {
  const b = BADGES.find((x) => x.id === id);
  if (!b) return;
  const saved = buildDayTotals(false);
  const [cur, target] = b.prog(badgeStats(saved, computeProgress(saved)));
  const when = state.badges[id];
  openSheet(`<div class="sheet-center">
    <div class="b-icon badge-big" style="${when ? '' : 'filter:grayscale(1);opacity:.5'}">${b.emoji}</div>
    <h2>${b.name}</h2>
    <p class="fine" style="margin:0 auto 10px">${b.desc}</p>
    <p class="fine" style="margin:0 auto">${when ? `Unlocked ${relDay(dateKey(when), true).toLowerCase() === 'today' ? 'today' : `on ${fmtDayLong(dateKey(when))}`} 🎉` : `Progress: ${Math.min(cur, target)} / ${target}`}</p>
    <div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">Close</button></div>
  </div>`);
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
    applyLook();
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
  applyLook();
  renderAll();
  updateWakeLock();
  toast('All data erased');
}

/* ---------------- Rendering ---------------- */

function renderView({ animate = false, dir = 0 } = {}) {
  const view = $('#view');
  const sameTab = ui.renderedTab === ui.tab;
  const hm = $('.heatmap-scroll');
  const prevScroll = sameTab && hm ? hm.scrollLeft : null;
  const fn = { today: renderToday, stats: renderStats, history: renderHistory, settings: renderSettings }[ui.tab];
  clearTimeout(ui.enterTimer);
  view.classList.remove('enter');
  view.innerHTML = fn();
  ui.renderedTab = ui.tab;
  const newHm = $('.heatmap-scroll');
  if (newHm) newHm.scrollLeft = prevScroll ?? newHm.scrollWidth;
  if (state.timer) $$('[data-live="clock"]', view).forEach((e) => setClock(e, timerDisplay(state.timer, Date.now()).clock));
  const big = $('.ring-big', view);
  if (big) {
    if (!animate && sameTab) rollText(big, ui.prevRingText, big.textContent);
    ui.prevRingText = big.textContent;
  }

  if (animate && !reducedMotion()) {
    void view.offsetWidth;
    view.classList.add('enter');
    ui.enterTimer = setTimeout(() => view.classList.remove('enter'), 2200);
    if (view.animate) {
      view.animate(
        [{ opacity: 0, transform: `translateX(${dir * 28}px)` }, { opacity: 1, transform: 'none' }],
        { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
    }
    $$('[data-count]', view).forEach((el, i) => countUp(el, 120 + i * 60));
    revealRing($('svg.ring', view), 120);
  }
}

function renderTabbar() {
  const idx = TABS.indexOf(ui.tab);
  $('#tabbar').style.setProperty('--idx', idx);
  $$('#tabbar button').forEach((b) => b.classList.toggle('sel', b.dataset.tab === ui.tab));
}

function renderAll(opts) {
  renderView(opts);
  renderTabbar();
  renderTimer();
}

function applyLook() {
  const b = document.body;
  b.classList.toggle('calm', !state.settings.fancyBg);
  const tod = `tod-${timeOfDay()}`;
  if (!b.classList.contains(tod)) {
    b.classList.remove('tod-morning', 'tod-afternoon', 'tod-evening', 'tod-night');
    b.classList.add(tod);
  }
}

/* Swipe down to close: bottom sheet and timer screen */
function enableSwipeDown(el, onClose) {
  let startY = 0, startX = 0, dy = 0, startT = 0, active = false, decided = false;
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || el.scrollTop > 0) return;
    if (e.target.closest('input, select, textarea, .heatmap-scroll, .chips, .stepper')) return;
    startY = e.touches[0].clientY;
    startX = e.touches[0].clientX;
    startT = performance.now();
    dy = 0;
    active = true;
    decided = false;
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (!active) return;
    const y = e.touches[0].clientY - startY;
    const x = e.touches[0].clientX - startX;
    if (!decided) {
      if (Math.abs(y) < 8 && Math.abs(x) < 8) return;
      decided = true;
      if (y <= 0 || Math.abs(x) > Math.abs(y)) { active = false; return; }
      el.classList.add('dragging');
    }
    dy = Math.max(0, y);
    el.style.transform = `translateY(${dy}px)`;
    e.preventDefault();
  }, { passive: false });
  const end = () => {
    if (!active) return;
    active = false;
    if (!decided) return;
    const v = dy / Math.max(1, performance.now() - startT);
    el.classList.remove('dragging');
    el.style.transform = '';
    if (dy > 120 || (dy > 40 && v > 0.6)) { haptic(); onClose(); }
  };
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);
}

/* ---------------- Actions ---------------- */

function setByPath(obj, path, val) {
  const parts = path.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
  o[parts[parts.length - 1]] = val;
}

const HAPTIC_ACTIONS = new Set(['open-day', 'tab', 'pick-course', 'pick-mode', 'start', 'pause', 'resume', 'skip-break', 'finish', 'step', 'toggle', 'select-day', 'period', 'celebrate-next', 'timer-open', 'timer-minimize', 'pick-color', 'badge']);

const actions = {
  tab(el) {
    const next = el.dataset.tab;
    if (next === ui.tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const dir = Math.sign(TABS.indexOf(next) - TABS.indexOf(ui.tab));
    ui.tab = next;
    if (ui.tab === 'stats') ui.selectedDay = todayKey();
    window.scrollTo(0, 0);
    renderView({ animate: true, dir });
    renderTabbar();
    renderTimer();
    const icon = $(`#tabbar [data-tab="${next}"] svg`);
    if (icon) { icon.classList.remove('pop'); void icon.getBoundingClientRect(); icon.classList.add('pop'); }
  },
  'pick-course'(el) {
    state.settings.lastCourse = el.dataset.id;
    save();
    $$('.chip').forEach((c) => { const on = c === el; c.classList.toggle('sel', on); c.setAttribute('aria-checked', String(on)); });
    el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
    const c = courseOf(el.dataset.id);
    const section = el.closest('.start');
    if (section) section.style.setProperty('--c', c.color);
    const label = $('.go-label');
    if (label) label.textContent = `Start ${c.name}`;
  },
  'open-day'(el) {
    ui.tab = 'stats';
    ui.selectedDay = el.dataset.key;
    window.scrollTo(0, 0);
    renderView({ animate: true, dir: 1 });
    renderTabbar();
    renderTimer();
    setTimeout(() => $('.day-detail')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' }), 450);
  },
  'pick-mode'(el) {
    state.settings.lastMode = el.dataset.mode;
    save();
    moveSegmented(el);
    const note = $('.mode-note');
    if (note) note.textContent = modeNote(el.dataset.mode);
  },
  start: (el) => startTimer(el),
  'timer-open'() {
    ui.timerOpen = true;
    renderTimer();
    revealRing($('#timer-sheet svg.ring'), 200);
  },
  'timer-minimize'() { ui.timerOpen = false; renderTimer(); renderView(); },
  pause: pauseTimer,
  resume: resumeTimer,
  'skip-break': skipBreak,
  finish: finishTimer,
  discard: discardTimer,
  'celebrate-next': closeCelebration,

  'edit-goal': openGoalSheet,
  'save-goal'() {
    const today = todayKey();
    const v = Number($('#sheet .stepper[data-field="goal"]').dataset.value);
    if (v === weekdayGoal(today)) delete state.overrides[today];
    else state.overrides[today] = v;
    state.goalHintSeen = true;
    afterGoalChange();
    save();
    closeSheet();
    renderView({ animate: true });
    toast(v === 0 ? '🌙 Today is a rest day' : `🎯 Today’s goal: ${fmtDur(v * 60)}`);
    checkCelebrations();
  },
  'reset-goal'() {
    delete state.overrides[todayKey()];
    afterGoalChange();
    save();
    closeSheet();
    renderView({ animate: true });
    checkCelebrations();
  },

  step(el) {
    const box = el.closest('.stepper');
    const step = Number(box.dataset.step);
    const v = Math.min(Number(box.dataset.max), Math.max(Number(box.dataset.min), Number(box.dataset.value) + Number(el.dataset.dir) * step));
    box.dataset.value = v;
    const val = box.querySelector('.stepper-val');
    val.textContent = fmtStep(box.dataset.fmt, v);
    val.classList.remove('bump');
    void val.offsetWidth;
    val.classList.add('bump');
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
    if (k === 'fancyBg') applyLook();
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
  period(el) {
    ui.statsPeriod = el.dataset.period;
    moveSegmented(el);
    const body = $('#cb-body');
    if (body) {
      body.innerHTML = courseBodyHtml(buildDayTotals());
      $$('[data-count]', body).forEach((n, i) => countUp(n, i * 60, 700));
      if (!reducedMotion()) {
        $$('.cb-bar span', body).forEach((s, i) => s.animate && s.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 800, delay: i * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
      }
    }
  },
  'select-day'(el) { ui.selectedDay = el.dataset.key; renderView(); },
  badge(el) { openBadgeSheet(el.dataset.id); },
  'close-sheet': closeSheet,
  export: exportData,
  import() { $('#import-file').click(); },
  erase: eraseAll,
  'dismiss-install'() { state.installHintDismissed = true; save(); renderView(); },
};

/* ---------------- Clock tick ---------------- */

function tick() {
  applyLook();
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
  applyLook();

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const name = el.dataset.action;
    const fn = actions[name];
    if (fn) {
      e.preventDefault();
      if (HAPTIC_ACTIONS.has(name)) haptic();
      fn(el, e);
    }
  });
  $('#import-file').addEventListener('change', onImportFile);
  enableSwipeDown($('#sheet'), closeSheet);
  enableSwipeDown($('#timer-sheet'), () => { ui.timerOpen = false; renderTimer(); renderView(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') tick();
    updateWakeLock();
  });

  renderAll({ animate: true });
  if (state.timer && ui.timerOpen) revealRing($('#timer-sheet svg.ring'), 200);
  setTimeout(checkCelebrations, 1400);
  setInterval(tick, 1000);
  updateWakeLock();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

init();
