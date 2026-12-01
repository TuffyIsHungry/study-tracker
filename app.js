'use strict';

/* =========================================================
   StudyQuest: study timer, streaks, goals, XP, badges, themes.
   All data lives in localStorage on the phone.
   ========================================================= */

const APP_VERSION = '1.6.1';
const STORE_KEY = 'studyquest.v1';

// XP rules (shown to the user on the Stats screen)
const XP_GOAL_BONUS = 50;      // reaching the daily goal
const XP_WEEK_BONUS = 100;     // reaching the weekly goal
const XP_STREAK_PER_DAY = 5;   // per day of streak, on each streak day
const XP_STREAK_CAP = 100;     // max streak bonus per day
const MAX_FREEZES = 2;         // streak freezes you can hold
const MIN_SESSION_MS = 60 * 1000;
const STREAK_MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365];

const COLORS = ['#6C9BFF', '#4CD7A0', '#FF7B7B', '#B88CFF', '#F27BC4', '#4FD1E8', '#FFB547', '#A3E36B', '#FF9F6B', '#9AA5C8'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WD_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TABS = ['today', 'stats', 'history', 'settings'];
const TAB_TITLES = { today: 'Today', stats: 'Stats', history: 'History', settings: 'Settings' };
const TITLES = [
  [1, 'Freshman'], [3, 'Note taker'], [5, 'Problem solver'], [8, 'Lab regular'],
  [12, 'Scholar'], [16, 'Exam slayer'], [20, 'Theorem tamer'], [25, 'Professor'], [30, 'Legend'],
];

/* ---------------- Icons (line icons, 24×24) ---------------- */

const ICON_PATHS = {
  play: '<path class="f" d="M7 4.8v14.4a1 1 0 0 0 1.5.86l12-7.2a1 1 0 0 0 0-1.72l-12-7.2A1 1 0 0 0 7 4.8z"/>',
  pause: '<rect class="f" x="6" y="4.5" width="4" height="15" rx="1.3"/><rect class="f" x="14" y="4.5" width="4" height="15" rx="1.3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  chevron: '<path d="M9.5 6l6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.8M9.5 2.8h5M18.3 6.7l1.4-1.4"/>',
  hourglass: '<path d="M6.5 3h11M6.5 21h11M8 3v3a4 4 0 0 0 1.6 3.2L12 11l2.4-1.8A4 4 0 0 0 16 6V3M8 21v-3a4 4 0 0 1 1.6-3.2L12 13l2.4 1.8A4 4 0 0 1 16 18v3"/>',
  flame: '<path d="M12 3c1.8 3 5.5 5.4 5.5 10a5.5 5.5 0 0 1-11 0c0-2.4 1.2-4 2.3-5.2.2 1.8 1 3 2 3.4-.4-2.9.1-5.5 1.2-8.2z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5.5A2.5 2.5 0 0 0 8 10M16 6h2.5A2.5 2.5 0 0 1 16 10M12 13v4M8.5 20.5h7M10 17h4v3.5h-4z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle class="f" cx="12" cy="12" r="1.6"/>',
  coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c0 1 1 1.5 1 2.5M12 3.5c0 1 1 1.5 1 2.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  sunrise: '<path d="M3 18h18M6 14.5a6 6 0 0 1 12 0M12 3v5M9.5 5.5L12 3l2.5 2.5M8 21.5h8M3.8 10.2l1.6 1.2M20.2 10.2l-1.6 1.2"/>',
  sunset: '<path d="M3 18h18M6 14.5a6 6 0 0 1 12 0M12 8V3M9.5 5.5L12 8l2.5-2.5M8 21.5h8M3.8 10.2l1.6 1.2M20.2 10.2l-1.6 1.2"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  sparkles: '<path d="M11 3l1.7 4.6L17.3 9.3l-4.6 1.7L11 15.6 9.3 11 4.7 9.3l4.6-1.7L11 3zM18.5 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  trendDown: '<path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/>',
  zap: '<path d="M13 2.5L4.5 13.5H11l-1 8 8.5-11H12l1-8z"/>',
  book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5v-15zM5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2v-3zM20 15a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2v-3z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  calcheck: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  swap: '<path d="M7 4L3.5 7.5 7 11M3.5 7.5H16M17 13l3.5 3.5L17 20M20.5 16.5H8"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.8 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle class="f" cx="7.5" cy="11" r="1.3"/><circle class="f" cx="10.5" cy="7.3" r="1.3"/><circle class="f" cx="15" cy="7.3" r="1.3"/>',
  snowflake: '<path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 4.2L12 6.5l2.5-2.3M9.5 19.8L12 17.5l2.5 2.3M4.4 10.3l3.2.9-.8 3.3M19.6 10.3l-3.2.9.8 3.3"/>',
  pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4.5" rx="1"/><path d="M5 12.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7.5M12 8v13M12 8S10.5 3.5 8 3.5a2.25 2.25 0 0 0 0 4.5h4zM12 8s1.5-4.5 4-4.5a2.25 2.25 0 0 1 0 4.5h-4z"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M4 20h16"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15L6 16zM10 20.5a2 2 0 0 0 4 0"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M3.5 9v6M20.5 9v6M11 17.5h2"/>',
  repeat: '<path d="M17 2.5l3 3-3 3M4 11.5v-1a5 5 0 0 1 5-5h11M7 21.5l-3-3 3-3M20 12.5v1a5 5 0 0 1-5 5H4"/>',
  lecture: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M7 8h6M7 11h4"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/>',
  dots: '<circle class="f" cx="6" cy="12" r="1.6"/><circle class="f" cx="12" cy="12" r="1.6"/><circle class="f" cx="18" cy="12" r="1.6"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
};
Object.assign(ICON_PATHS, {
  integral: '<path d="M16 4.6c-1.3-1.5-4-1.1-4.5 1.5L9.8 17.9c-.5 2.6-3.2 3-4.5 1.5"/>',
  sigma: '<path d="M17.5 5H6.5l6 7-6 7h11"/>',
  pi: '<path d="M4.5 7.5h15M9 7.5V19M15 7.5v9a2.5 2.5 0 0 0 2.5 2.5"/>',
  fx: '<path d="M12.5 4.5c-2 0-2.9 1-3.3 3L7.5 19.5M5.5 10h6M14 11l5 7.5M19 11l-5 7.5"/>',
  infinity: '<path d="M12 12c-2-2.7-3.5-4-5.5-4a4 4 0 0 0 0 8c2 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.5 4 5.5 4a4 4 0 0 0 0-8c-2 0-3.5 1.3-5.5 4z"/>',
  matrix: '<path d="M7 4H4.5v16H7M17 4h2.5v16H17"/><circle class="f" cx="9.6" cy="9" r="1.4"/><circle class="f" cx="14.4" cy="9" r="1.4"/><circle class="f" cx="9.6" cy="15" r="1.4"/><circle class="f" cx="14.4" cy="15" r="1.4"/>',
  atom: '<circle class="f" cx="12" cy="12" r="1.7"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/>',
  magnet: '<path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4H6zM6 8h4M14 8h4"/>',
  flask: '<path d="M9.5 3h5M10 3v6L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9V3M7.2 15h9.6"/>',
  leaf: '<path d="M5 19.5C5 11 10 5 20 5c0 10-6 15-14 15M5 19.5l7-7"/>',
  terminal: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15H17"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
  binary: '<rect x="4.5" y="3.5" width="5" height="7.5" rx="2.5"/><path d="M15.5 3.5V11M13.8 5.2l1.7-1.7"/><path d="M8.5 13v7.5M6.8 14.7L8.5 13"/><rect x="14.5" y="13" width="5" height="7.5" rx="2.5"/>',
  network: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 10.9l7.4-3.7M8.3 13.1l7.4 3.7"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.5 5.6 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.6-3.5-8.5s1.1-5.9 3.5-8.5z"/>',
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15v2.8M8.5 18h.01M12 18h.01"/>',
  bulb: '<path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  chart: '<path d="M4 4v16h16M8 16v-4M12 16V8M16 16v-6"/>',
  chat: '<path d="M4 5h16v11H9.5L5 20V5z"/><path d="M8 9.5h8M8 12.5h5"/>',
  music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  scale: '<path d="M12 4v16M7.5 20h9M5 7h14M5 7l-2.5 6a2.5 2.5 0 0 0 5 0L5 7zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0L19 7z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
});
const COURSE_ICONS = ['integral', 'sigma', 'pi', 'fx', 'infinity', 'matrix', 'atom', 'magnet', 'flask', 'leaf', 'code', 'terminal', 'cpu', 'binary', 'network', 'globe', 'book', 'pencil', 'calculator', 'bulb', 'chart', 'chat', 'music', 'palette', 'scale', 'heart', 'target', 'star'];
const DEFAULT_COURSE_ICONS = { analysis: 'integral', programming: 'code', physics: 'atom', linalg: 'matrix', aicc: 'binary' };

// Level frames
const TIERS = [
  { min: 1, id: 'none', name: 'No frame' },
  { min: 5, id: 'bronze', name: 'Bronze' },
  { min: 10, id: 'silver', name: 'Silver' },
  { min: 15, id: 'gold', name: 'Gold' },
  { min: 20, id: 'platinum', name: 'Platinum' },
  { min: 30, id: 'diamond', name: 'Diamond' },
];
function tierFor(level) {
  let t = TIERS[0];
  for (const x of TIERS) if (level >= x.min) t = x;
  return t;
}
const nextTier = (level) => TIERS.find((x) => x.min > level) || null;

const icon = (name, cls = '') => `<svg class="ic${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;

function flameSvg(lit, size = 1) {
  return `<svg viewBox="0 0 24 24" class="flame-svg${lit ? ' lit' : ''}" style="--fs:${size}" aria-hidden="true">
    <path class="f-outer" d="M12 2.5c1.9 3.1 6 6 6 11a6 6 0 0 1-12 0c0-2.6 1.3-4.4 2.5-5.7.2 2 1.1 3.3 2.2 3.7-.5-3.2.1-6.1 1.3-9z"/>
    <path class="f-inner" d="M12.2 10.2c1 1.6 3 3.1 3 5.4a3.2 3.2 0 0 1-6.4 0c0-1.3.6-2.2 1.2-2.9.1 1 .6 1.6 1.1 1.8-.2-1.6.2-3 1.1-4.3z"/>
  </svg>`;
}

/* ---------------- Themes ---------------- */

const ACCENTS = [
  { id: 'amber', name: 'Amber', c: '#FFB547', soft: '#FFD584', hot: '#FF8A3D', on: '#2A1A00' },
  { id: 'tangerine', name: 'Tangerine', c: '#FF9147', soft: '#FFC08A', hot: '#FF6A2B', on: '#2A1200' },
  { id: 'coral', name: 'Coral', c: '#FF7B7B', soft: '#FFB3AA', hot: '#FF5466', on: '#2A0A0E' },
  { id: 'rose', name: 'Rose', c: '#FF6FA8', soft: '#FFB0D0', hot: '#F2457E', on: '#2A0716' },
  { id: 'magenta', name: 'Magenta', c: '#E26BFF', soft: '#F2B3FF', hot: '#C24BE8', on: '#22062A' },
  { id: 'violet', name: 'Violet', c: '#A78BFF', soft: '#D2C4FF', hot: '#8461F5', on: '#160B33' },
  { id: 'indigo', name: 'Indigo', c: '#7C8CFF', soft: '#BAC3FF', hot: '#5A67F2', on: '#0B0F33' },
  { id: 'blue', name: 'Blue', c: '#4FA3FF', soft: '#A7D0FF', hot: '#2E7CF0', on: '#04162E' },
  { id: 'sky', name: 'Sky', c: '#4FD1E8', soft: '#A6EAF5', hot: '#22A9D6', on: '#032029' },
  { id: 'teal', name: 'Teal', c: '#2ED3B7', soft: '#9AF0E0', hot: '#13A68F', on: '#032420' },
  { id: 'mint', name: 'Mint', c: '#4CD7A0', soft: '#A6F0CF', hot: '#22B47B', on: '#04241A' },
  { id: 'lime', name: 'Lime', c: '#A3E36B', soft: '#D3F5AE', hot: '#7CC23E', on: '#142406' },
  { id: 'gold', name: 'Gold', c: '#F5D04A', soft: '#FBE79A', hot: '#E0AE1C', on: '#2A2000' },
  { id: 'silver', name: 'Silver', c: '#C9D1E6', soft: '#EEF1FA', hot: '#9AA5C8', on: '#121626' },
];
const TOD_AURORA = {
  morning: ['rgba(255,150,120,.32)', 'rgba(255,205,120,.22)', 'rgba(120,190,255,.22)'],
  afternoon: ['rgba(255,195,90,.26)', 'rgba(70,200,230,.22)', 'rgba(110,150,255,.24)'],
  evening: ['rgba(255,170,70,.30)', 'rgba(98,140,255,.24)', 'rgba(176,124,255,.22)'],
  night: ['rgba(150,110,255,.26)', 'rgba(60,100,220,.26)', 'rgba(255,140,80,.12)'],
};
const BACKGROUNDS = [
  { id: 'auto', name: 'Time of day', ink: '#0E1428', raised: '#18213F', high: '#26315A' },
  { id: 'midnight', name: 'Midnight', ink: '#0E1428', raised: '#18213F', high: '#26315A', a: TOD_AURORA.evening },
  { id: 'oled', name: 'Black', ink: '#000000', raised: '#111114', high: '#1E1E24', a: ['accent:.16', 'rgba(255,255,255,.035)', 'accent:.07'] },
  { id: 'graphite', name: 'Graphite', ink: '#141519', raised: '#1F2127', high: '#2C2F37', a: ['rgba(160,170,200,.13)', 'accent:.12', 'rgba(120,130,160,.10)'] },
  { id: 'ocean', name: 'Ocean', ink: '#04182A', raised: '#0B2740', high: '#14385A', a: ['rgba(40,200,220,.26)', 'rgba(60,120,255,.26)', 'rgba(90,230,200,.16)'] },
  { id: 'forest', name: 'Forest', ink: '#08170F', raised: '#10261B', high: '#1B3A2B', a: ['rgba(80,220,140,.22)', 'rgba(170,230,90,.16)', 'rgba(40,180,170,.18)'] },
  { id: 'plum', name: 'Plum', ink: '#170C24', raised: '#241536', high: '#33204C', a: ['rgba(230,100,255,.24)', 'rgba(255,110,170,.18)', 'rgba(130,110,255,.22)'] },
  { id: 'wine', name: 'Wine', ink: '#1C0A12', raised: '#2B111D', high: '#3D1A2A', a: ['rgba(255,90,120,.24)', 'rgba(255,150,90,.16)', 'rgba(200,80,160,.18)'] },
  { id: 'mocha', name: 'Mocha', ink: '#17110E', raised: '#241B16', high: '#35291F', a: ['rgba(255,170,90,.22)', 'rgba(200,120,80,.18)', 'rgba(255,200,150,.10)'] },
  { id: 'nebula', name: 'Nebula', ink: '#0A0A1E', raised: '#16163A', high: '#232356', a: ['rgba(255,80,200,.28)', 'rgba(70,120,255,.30)', 'rgba(150,80,255,.28)'] },
  { id: 'arctic', name: 'Arctic', ink: '#0B1620', raised: '#142331', high: '#1E3245', a: ['rgba(150,220,255,.22)', 'rgba(200,230,255,.10)', 'rgba(110,170,255,.18)'] },
  { id: 'sunset', name: 'Sunset', ink: '#1A0E1A', raised: '#2A1628', high: '#3A1F37', a: ['rgba(255,140,80,.28)', 'rgba(255,90,140,.24)', 'rgba(160,90,255,.20)'] },
];
const PRESETS = [
  { id: 'lamp', name: 'Desk lamp', accent: 'amber', bg: 'auto' },
  { id: 'neon', name: 'Neon', accent: 'magenta', bg: 'nebula' },
  { id: 'deepsea', name: 'Deep sea', accent: 'sky', bg: 'ocean' },
  { id: 'forest', name: 'Forest', accent: 'mint', bg: 'forest' },
  { id: 'sakura', name: 'Sakura', accent: 'rose', bg: 'plum' },
  { id: 'mono', name: 'Mono', accent: 'silver', bg: 'oled' },
  { id: 'ember', name: 'Ember', accent: 'tangerine', bg: 'mocha' },
  { id: 'royal', name: 'Royal', accent: 'gold', bg: 'midnight' },
  { id: 'arctic', name: 'Arctic', accent: 'blue', bg: 'arctic' },
  { id: 'sunset', name: 'Sunset', accent: 'coral', bg: 'sunset' },
];
const TEXT_SIZES = { small: 1, default: 1.08, large: 1.16, xl: 1.25 };
const FONTS = [
  { id: 'rounded', name: 'Rounded', css: "ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  { id: 'system', name: 'Classic', css: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  { id: 'serif', name: 'Serif', css: "ui-serif, 'New York', Georgia, 'Times New Roman', serif" },
  { id: 'mono', name: 'Mono', css: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace" },
];

const TYPES = [
  { id: 'lecture', label: 'Lecture', icon: 'lecture' },
  { id: 'exercises', label: 'Exercises', icon: 'pencil' },
  { id: 'revision', label: 'Revision', icon: 'repeat' },
  { id: 'reading', label: 'Reading', icon: 'book' },
  { id: 'project', label: 'Project', icon: 'code' },
  { id: 'other', label: 'Other', icon: 'dots' },
];
const typeLabel = (id) => (TYPES.find((t) => t.id === id) || {}).label || '';

// Badges: prog(stats) returns [current, target]
const BADGES = [
  { id: 'first', emoji: '🌱', name: 'First step', desc: 'Finish your first study session.', prog: (s) => [s.sessions, 1] },
  { id: 'streak3', emoji: '🔥', name: 'Warming up', desc: 'Reach a 3-day streak.', prog: (s) => [s.best, 3] },
  { id: 'streak7', emoji: '⚡', name: 'Week warrior', desc: 'Reach a 7-day streak.', prog: (s) => [s.best, 7] },
  { id: 'streak14', emoji: '🚀', name: 'Unstoppable', desc: 'Reach a 14-day streak.', prog: (s) => [s.best, 14] },
  { id: 'streak30', emoji: '👑', name: 'Habit formed', desc: 'Reach a 30-day streak.', prog: (s) => [s.best, 30] },
  { id: 'goal5', emoji: '🎯', name: 'Goal getter', desc: 'Reach your daily goal on 5 days.', prog: (s) => [s.goalsHit, 5] },
  { id: 'goal25', emoji: '🏹', name: 'Sharpshooter', desc: 'Reach your daily goal on 25 days.', prog: (s) => [s.goalsHit, 25] },
  { id: 'week1', emoji: '📅', name: 'Full week', desc: 'Reach your weekly goal.', prog: (s) => [s.weeksHit, 1] },
  { id: 'focus90', emoji: '🧘', name: 'Deep focus', desc: 'Study 90 minutes in a single session.', prog: (s) => [Math.floor(s.longest / 60), 90] },
  { id: 'day4h', emoji: '🏃', name: 'Marathon', desc: 'Study 4 hours in one day.', prog: (s) => [Math.floor(s.maxDay / 60), 240] },
  { id: 'pomo4', emoji: '🍅', name: 'Tomato stack', desc: 'Finish 4 pomodoros in one session.', prog: (s) => [s.maxPomos, 4] },
  { id: 'early', emoji: '🐦', name: 'Early bird', desc: 'Start a session before 8:00.', prog: (s) => [s.early ? 1 : 0, 1] },
  { id: 'late', emoji: '🦉', name: 'Night owl', desc: 'Finish a session after 22:00.', prog: (s) => [s.late ? 1 : 0, 1] },
  { id: 'mix3', emoji: '🎨', name: 'All-rounder', desc: 'Study 3 different courses in one day.', prog: (s) => [s.maxCourses, 3] },
  { id: 'notes10', emoji: '📝', name: 'Reflective', desc: 'Rate your focus on 10 sessions.', prog: (s) => [s.rated, 10] },
  { id: 'h10', emoji: '⏳', name: '10 hours', desc: 'Study 10 hours in total.', prog: (s) => [Math.floor(s.total / 3600), 10] },
  { id: 'h50', emoji: '📚', name: 'Bookworm', desc: 'Study 50 hours in total.', prog: (s) => [Math.floor(s.total / 3600), 50] },
  { id: 'h100', emoji: '💯', name: 'Centurion', desc: 'Study 100 hours in total.', prog: (s) => [Math.floor(s.total / 3600), 100] },
  { id: 'lvl10', emoji: '⭐', name: 'Double digits', desc: 'Reach level 10.', prog: (s) => [s.level, 10] },
];

const CHANGELOG = [
  { v: '1.6.1', items: [
    { icon: 'play', c: '#E09A1C', t: 'One button to start', d: 'Every session now starts from the play button in the middle of the tab bar, so Today stays clean.' },
    { icon: 'timer', c: '#8B6CF0', t: 'A live button', d: 'While you study, the button turns your course colour and shows the clock, with a ring that fills as the seconds go by.' },
  ] },
  { v: '1.6.0', items: [
    { icon: 'clock', c: '#E09A1C', t: 'A new ring', d: 'Watch-style ticks light up as you study, and a warm glow grows as you get closer to your goal.' },
    { icon: 'flame', c: '#FF6A2B', t: 'Your week in flames', d: 'The streak card shows the last 7 days: lit, frozen, resting or still to do.' },
    { icon: 'trend', c: '#22B47B', t: 'This week vs last week', d: 'Stats opens with your week so far, the change from last week and a 30-day chart.' },
    { icon: 'timer', c: '#4F7BFF', t: 'A calmer timer', d: 'A seconds bezel, soft floating lights and a cleaner layout while you focus.' },
    { icon: 'sparkles', c: '#E04F9A', t: 'Lots of polish', d: 'Roomier course tiles, sticky day headers in History, tidier Settings and many small refinements.' },
  ] },
  { v: '1.5.0', items: [
    { icon: 'play', c: '#E09A1C', t: 'Start from anywhere', d: 'The new button in the middle of the tab bar starts a session in two taps. While you study, it shows the live time.' },
    { icon: 'zap', c: '#4F7BFF', t: 'One-tap courses', d: 'On Today, tap a course to start studying it right away.' },
    { icon: 'type', c: '#22B47B', t: 'Bigger text', d: 'Text is a little larger, and Settings, then Appearance, has four text sizes.' },
  ] },
  { v: '1.4.0', items: [
    { icon: 'integral', c: '#4F7BFF', t: 'Course symbols', d: 'Pick a symbol for each course. It shows everywhere: chips, timer, History, Stats.' },
    { icon: 'target', c: '#E09A1C', t: 'Glowing gradient rings', d: 'Each course fades between two shades with a soft glow.' },
    { icon: 'star', c: '#8461F5', t: 'Level frames', d: 'Your level badge earns bronze, silver, gold, platinum and diamond frames.' },
    { icon: 'sparkles', c: '#E04F9A', t: 'Polish and fixes', d: 'Smoother animations, tidier lists and a few bugs squashed.' },
  ] },
  { v: '1.3.0', items: [
    { icon: 'palette', c: '#B88CFF', t: 'Themes', d: '10 themes, 14 accent colours, 12 backgrounds and 4 fonts. Settings, then Appearance.' },
    { icon: 'hourglass', c: '#22A9D6', t: 'Countdown timer', d: 'Pick how long you want to study, then go.' },
    { icon: 'pencil', c: '#22B47B', t: 'Session notes', d: 'Rate your focus, say what you did and add a note.' },
    { icon: 'swap', c: '#4F7BFF', t: 'Switch course mid-session', d: 'Tap the course name on the timer.' },
    { icon: 'calcheck', c: '#FF8A3D', t: 'Weekly goal', d: 'A weekly target on Today, worth 100 XP.' },
    { icon: 'snowflake', c: '#2E7CF0', t: 'Streak freezes', d: 'Every 7-day streak earns one. It saves your streak on a missed day.' },
    { icon: 'undo', c: '#E04F9A', t: 'Undo', d: 'Deleted or discarded something by accident? Tap Undo.' },
    { icon: 'refresh', c: '#5FA82E', t: 'Update banner', d: 'The app tells you when a new version is ready.' },
  ] },
  { v: '1.2.0', items: [
    { icon: 'calendar', c: '#E09A1C', t: 'Week rings', d: 'Seven small rings for this week, right on Today.' },
    { icon: 'sun', c: '#FF8A3D', t: 'Greetings', d: 'Colours and greeting follow the time of day.' },
    { icon: 'down', c: '#4F7BFF', t: 'Swipe down', d: 'Close sheets and the timer with a swipe.' },
  ] },
  { v: '1.1.0', items: [
    { icon: 'sparkles', c: '#E04F9A', t: 'Animations and celebrations', d: 'Level ups, goals, streaks and badges get their moment.' },
    { icon: 'trophy', c: '#8461F5', t: 'Badges', d: 'Achievements to unlock in Stats.' },
  ] },
];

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
function vcmp(a, b) {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}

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
const mondayOf = (key) => addDays(key, -weekdayIdx(key));
const todayKey = () => dateKey(Date.now());

function fmtDayLong(key) { const d = keyToDate(key); return `${WEEKDAYS[weekdayIdx(key)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; }
function fmtDayShort(key) { const d = keyToDate(key); return `${WD_SHORT[weekdayIdx(key)]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; }
function relDay(key, long = false) {
  const t = todayKey();
  if (key === t) return 'Today';
  if (key === addDays(t, -1)) return 'Yesterday';
  return long ? fmtDayLong(key) : fmtDayShort(key);
}
function hashStr(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }
function timeOfDay() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 18) return 'afternoon';
  if (h >= 18 && h < 23) return 'evening';
  return 'night';
}
function greeting() {
  return {
    morning: ['Good morning', 'sunrise'],
    afternoon: ['Good afternoon', 'sun'],
    evening: ['Good evening', 'sunset'],
    night: ['Late night', 'moon'],
  }[timeOfDay()];
}

/* ---------------- State ---------------- */

function defaultState() {
  return {
    version: 1,
    firstDay: null,
    courses: [
      { id: 'analysis', name: 'Analysis', color: '#6C9BFF', icon: 'integral' },
      { id: 'programming', name: 'Programming', color: '#4CD7A0', icon: 'code' },
      { id: 'physics', name: 'Physics', color: '#FF7B7B', icon: 'atom' },
      { id: 'linalg', name: 'Linear algebra', color: '#B88CFF', icon: 'matrix' },
      { id: 'aicc', name: 'AICC', color: '#F27BC4', icon: 'binary' },
    ],
    sessions: [],          // {id, courseId, start, end, duration (sec), mode, pomodoros, manual, focus, type, note}
    settings: {
      goals: [120, 120, 120, 120, 120, 60, 60], // minutes, Monday..Sunday (0 = rest day)
      weeklyGoal: 600,                          // minutes per week (0 = off)
      streakMin: 60,                            // minutes needed for a day to count
      streakFreeze: true,
      pomodoro: { work: 25, short: 5, long: 15, every: 4 },
      countdown: 45,
      dayStartHour: 4,
      keepAwake: true,
      sound: true,
      haptics: true,
      accent: 'amber',
      background: 'auto',
      font: 'rounded',
      bgEffect: 'aurora',
      ringStyle: 'courses',
      celebrations: 'full',
      textSize: 'default',
      lastCourse: 'analysis',
      lastMode: 'free',
    },
    days: {},             // dateKey -> {goal, streakMin}: settings frozen once the day is over
    weeks: {},            // monday key -> weekly goal frozen once the week is over
    overrides: {},        // dateKey -> goal minutes for one specific day
    celebrated: {},       // dateKey -> daily goal celebration played
    streakCelebrated: {}, // dateKey -> "streak extended" played
    weekCelebrated: {},   // monday key -> weekly goal celebration played
    freezeSeen: {},       // dateKey -> user was told a freeze saved this day
    freezeEarnedSeen: {}, // dateKey -> user was told they earned a freeze
    badges: {},           // badge id -> timestamp unlocked
    seenLevel: 1,
    installHintDismissed: false,
    goalHintSeen: false,
    lastSeenVersion: null,
    timer: null,
  };
}

function migrate(s) {
  const d = defaultState();
  const settings = { ...d.settings, ...(s.settings || {}), pomodoro: { ...d.settings.pomodoro, ...((s.settings || {}).pomodoro || {}) } };
  if (s.settings && s.settings.fancyBg === false && !s.settings.bgEffect) settings.bgEffect = 'still';
  delete settings.fancyBg;
  const out = { ...d, ...s, settings };
  for (const k of ['days', 'weeks', 'overrides', 'celebrated', 'streakCelebrated', 'weekCelebrated', 'freezeSeen', 'freezeEarnedSeen', 'badges']) out[k] = s[k] || {};
  out.courses = (out.courses || []).map((c) => ({ ...c, icon: c.icon || DEFAULT_COURSE_ICONS[c.id] || 'book' }));
  return out;
}

let loadedFromStorage = false;
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) { loadedFromStorage = true; return migrate(JSON.parse(raw)); }
  } catch { /* fall through */ }
  return defaultState();
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    toast('Couldn’t save. Your phone’s storage may be full.', 'info');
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
  summaryId: null,
  snackAction: null,
};

/* ---------------- Courses ---------------- */

function courseOf(id) {
  return state.courses.find((c) => c.id === id) || { id, name: 'Deleted course', color: '#5A6385', icon: 'book', archived: true };
}
// Course symbol in the course colour: 'sm' inline, 'tile' in a tinted square
function courseIcon(c, size = 'sm') {
  return `<span class="cicon ${size}" style="--c:${c.color}">${icon(c.icon || 'book')}</span>`;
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
function weekGoal(monday) {
  return monday in state.weeks ? state.weeks[monday] : state.settings.weeklyGoal;
}
function ringScale(key) {
  const g = dayGoal(key);
  return (g > 0 ? g : Math.max(dayStreakMin(key), 30)) * 60;
}

// Freeze the goals of every finished day and week, so changing
// settings later doesn't rewrite your past.
function snapshotPastDays() {
  if (!state.firstDay) return;
  const today = todayKey();
  let k = state.firstDay;
  let guard = 0;
  while (k < today && guard++ < 5000) {
    if (!state.days[k]) state.days[k] = { goal: weekdayGoal(k), streakMin: state.settings.streakMin };
    if (weekdayIdx(k) === 6 && !(mondayOf(k) in state.weeks)) state.weeks[mondayOf(k)] = state.settings.weeklyGoal;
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

function weekTotal(totals, monday) {
  let sum = 0;
  for (let i = 0; i < 7; i++) sum += totals.get(addDays(monday, i))?.total || 0;
  return sum;
}

/* Walk every day from the first one to today.
   - A day "counts" when you studied at least the streak minimum.
   - A rest day (goal 0) that doesn't count leaves the streak as it is.
   - Today never breaks the streak: it's still in progress.
   - Every 7th streak day earns a freeze (max 2). A missed day uses one
     automatically instead of breaking the streak. */
function computeProgress(totals) {
  const today = todayKey();
  const useFreeze = state.settings.streakFreeze;
  let k = state.firstDay || today;
  let streak = 0, best = 0, xp = 0, freezes = 0, guard = 0;
  const frozen = [];
  const earned = [];
  const weekSums = new Map();
  while (k <= today && guard++ < 5000) {
    const sec = totals.get(k)?.total || 0;
    const goal = dayGoal(k);
    const counts = sec > 0 && sec >= dayStreakMin(k) * 60;
    xp += Math.floor(sec / 60);
    if (goal > 0 && sec >= goal * 60) xp += XP_GOAL_BONUS;
    const m = mondayOf(k);
    weekSums.set(m, (weekSums.get(m) || 0) + sec);
    if (counts) {
      streak += 1;
      best = Math.max(best, streak);
      xp += Math.min(XP_STREAK_PER_DAY * streak, XP_STREAK_CAP);
      if (useFreeze && streak % 7 === 0 && freezes < MAX_FREEZES) { freezes += 1; earned.push(k); }
    } else if (goal !== 0 && k !== today) {
      if (useFreeze && streak > 0 && freezes > 0) { freezes -= 1; frozen.push(k); }
      else streak = 0;
    }
    k = addDays(k, 1);
  }
  let weeksHit = 0;
  for (const [m, sum] of weekSums) {
    const g = weekGoal(m);
    if (g > 0 && sum >= g * 60) { xp += XP_WEEK_BONUS; weeksHit += 1; }
  }
  const todaySec = totals.get(today)?.total || 0;
  const todayCounts = todaySec > 0 && todaySec >= dayStreakMin(today) * 60;
  return { streak, best, xp, todayCounts, freezes, frozen, earned, weeksHit };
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
  const s = { sessions: state.sessions.length, total: 0, longest: 0, early: false, late: false, maxPomos: 0, maxDay: 0, goalsHit: 0, maxCourses: 0, rated: 0, best: prog.best, level: levelFromXp(prog.xp), weeksHit: prog.weeksHit };
  for (const x of state.sessions) {
    s.total += x.duration;
    s.longest = Math.max(s.longest, x.duration);
    s.maxPomos = Math.max(s.maxPomos, x.pomodoros || 0);
    if (x.focus) s.rated += 1;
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
   timer = { courseId, mode: 'free'|'pomodoro'|'countdown', sessionStart,
             studyMs      study time from finished blocks,
             phase        'study' | 'break',
             phaseNo      pomodoro number,
             phaseAcc     ms spent in this phase before the current run,
             runStart     timestamp of the current run, null when paused/waiting,
             waiting      a block ended and waits for a tap,
             pomos        finished pomodoros,
             target       countdown length in ms,
             credited     study ms already saved to an earlier course (course switch),
             creditedPomos }
   Everything is computed from timestamps, so the timer keeps going
   correctly even when iOS closes the app in the background. */

function timerPhaseLen(t) {
  if (t.mode === 'countdown') return t.phase === 'study' ? (t.target || 45 * 60000) : Infinity;
  if (t.mode !== 'pomodoro') return Infinity;
  const p = state.settings.pomodoro;
  if (t.phase === 'study') return p.work * 60000;
  return (t.phaseNo % p.every === 0 ? p.long : p.short) * 60000;
}
const timerPhaseElapsed = (t, now) => t.phaseAcc + (t.runStart ? now - t.runStart : 0);
function rawStudyMs(t, now) {
  let ms = t.studyMs;
  if (t.phase === 'study') ms += Math.min(timerPhaseElapsed(t, now), timerPhaseLen(t));
  return ms;
}
const timerStudyMs = (t, now) => rawStudyMs(t, now) - (t.credited || 0);
const isLongBreak = (t) => t.phase === 'break' && t.phaseNo % state.settings.pomodoro.every === 0;
const breakMinutes = (t) => (isLongBreak(t) ? state.settings.pomodoro.long : state.settings.pomodoro.short);

// If the current block is over, stop and wait for the user.
function settleTimer(now = Date.now()) {
  const t = state.timer;
  if (!t || !t.runStart) return false;
  const len = timerPhaseLen(t);
  if (timerPhaseElapsed(t, now) < len) return false;
  if (t.mode === 'countdown') {
    t.studyMs += len;
    t.cdDone = true;
  } else if (t.phase === 'study') {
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
  if (t.mode === 'free') return { clock: fmtClock(studied), studied, frac: 0 };
  if (t.mode === 'countdown' && t.cdDone) return { clock: '00:00', studied, frac: 1 };
  const len = timerPhaseLen(t);
  const el = Math.min(timerPhaseElapsed(t, now), len);
  return { clock: fmtClock(Math.ceil((len - el) / 1000) * 1000), studied, frac: el / len };
}

function startTimer(btn) {
  const cid = defaultCourseId();
  if (!cid) return toast('Add a course in Settings first.', 'info');
  unlockAudio();
  const now = Date.now();
  state.timer = {
    courseId: cid, mode: state.settings.lastMode, sessionStart: now,
    studyMs: 0, phase: 'study', phaseNo: 1, phaseAcc: 0, runStart: now, waiting: false, pomos: 0,
    target: state.settings.countdown * 60000, credited: 0, creditedPomos: 0,
  };
  ui.timerOpen = true;
  ui.lastMinute = 0;
  save();
  const r = btn ? btn.getBoundingClientRect() : null;
  renderView();
  const sheet = $('#timer-sheet');
  if (r && r.width && sheet.animate && !reducedMotion()) {
    // Grow the timer screen out of the Start button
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
  updateTopbar();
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

function extendCountdown() {
  const t = state.timer;
  if (!t || t.mode !== 'countdown') return;
  unlockAudio();
  t.target = 10 * 60000;
  t.cdDone = false;
  t.waiting = false;
  t.phaseAcc = 0;
  t.runStart = Date.now();
  save();
  renderTimer();
  renderView();
  toast('10 more minutes. You’ve got this.', 'zap');
}

function switchCourse(newId) {
  const t = state.timer;
  if (!t || newId === t.courseId) { closeSheet(); return; }
  const now = Date.now();
  settleTimer(now);
  const old = courseOf(t.courseId);
  const ms = timerStudyMs(t, now);
  let msg = `Switched to ${courseOf(newId).name}`;
  if (ms >= MIN_SESSION_MS) {
    state.sessions.push({
      id: uid(), courseId: t.courseId, start: t.sessionStart, end: now, duration: Math.round(ms / 1000),
      mode: t.mode, pomodoros: (t.pomos || 0) - (t.creditedPomos || 0),
    });
    t.credited = rawStudyMs(t, now);
    t.creditedPomos = t.pomos || 0;
    t.sessionStart = now;
    msg += `. ${fmtDur(ms / 1000)} saved to ${old.name}.`;
  }
  t.courseId = newId;
  state.settings.lastCourse = newId;
  ensureFirstDay();
  save();
  closeSheet();
  renderTimer();
  renderView();
  toast(msg, 'swap');
  checkCelebrations();
}

function finishTimer() {
  const t = state.timer;
  if (!t) return;
  settleTimer();
  const now = Date.now();
  const ms = timerStudyMs(t, now);
  if (ms < MIN_SESSION_MS) {
    const backup = JSON.parse(JSON.stringify(t));
    state.timer = null;
    save();
    afterTimerEnd();
    snackbar('Under a minute, so it wasn’t saved', {
      iconName: 'info',
      onAction: () => { state.timer = backup; ui.timerOpen = true; save(); renderAll(); updateWakeLock(); },
    });
    return;
  }
  const before = computeProgress(buildDayTotals(false));
  const s = {
    id: uid(), courseId: t.courseId, start: t.sessionStart, end: now,
    duration: Math.round(ms / 1000), mode: t.mode, pomodoros: (t.pomos || 0) - (t.creditedPomos || 0),
  };
  state.sessions.push(s);
  state.timer = null;
  ensureFirstDay();
  save();
  afterTimerEnd();
  const totals = buildDayTotals(false);
  const after = computeProgress(totals);
  const key = dateKey(s.start);
  ui.summaryId = s.id;
  celebrate({
    type: 'session', course: courseOf(s.courseId), sec: s.duration,
    xp: after.xp - before.xp, before: levelInfo(before.xp), after: levelInfo(after.xp),
    daySec: totals.get(key)?.total || 0, goal: dayGoal(key),
  });
  checkCelebrations();
}

function discardTimer() {
  if (!state.timer) return;
  const backup = JSON.parse(JSON.stringify(state.timer));
  state.timer = null;
  save();
  afterTimerEnd();
  snackbar('Session discarded', {
    iconName: 'trash',
    onAction: () => { state.timer = backup; ui.timerOpen = true; save(); renderAll(); updateWakeLock(); },
  });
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
  let burst = false;
  if (t.mode === 'countdown') {
    chime('done');
    toast(`Time’s up! ${fmtDur(timerStudyMs(t, Date.now()) / 1000)} done.`, 'check');
    burst = true;
  } else if (t.phase === 'break') {
    chime('done');
    toast(`Pomodoro ${t.phaseNo} done. Take a ${breakMinutes(t)}-minute break.`, 'coffee');
    burst = true;
  } else {
    chime('back');
    toast('Break over. Ready for the next one?', 'timer');
  }
  renderTimer();
  renderView();
  const sheet = $('#timer-sheet');
  if (ui.timerOpen) {
    sheet.classList.remove('flash');
    void sheet.offsetWidth;
    sheet.classList.add('flash');
    if (burst && state.settings.celebrations === 'full') {
      const box = $('.ts-ringbox')?.getBoundingClientRect();
      if (box) confetti({ x: box.left + box.width / 2, y: box.top + box.height / 2, count: 70, colors: [courseOf(t.courseId).color, accentColor(), '#FFFFFF'] });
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

/* ---------------- Theme ---------------- */

const currentAccent = () => ACCENTS.find((a) => a.id === state.settings.accent) || ACCENTS[0];
const currentBg = () => BACKGROUNDS.find((b) => b.id === state.settings.background) || BACKGROUNDS[0];
const accentColor = () => currentAccent().c;
function auroraOf(bg, acc) {
  const list = bg.id === 'auto' ? TOD_AURORA[timeOfDay()] : bg.a;
  return list.map((v) => (v.startsWith('accent:') ? `color-mix(in srgb, ${acc.c} ${Math.round(parseFloat(v.slice(7)) * 100)}%, transparent)` : v));
}

function applyLook() {
  const s = state.settings;
  const root = document.documentElement;
  const acc = currentAccent();
  const bg = currentBg();
  const font = FONTS.find((f) => f.id === s.font) || FONTS[0];
  const [a1, a2, a3] = auroraOf(bg, acc);
  const vars = {
    '--lamp': acc.c, '--lamp-soft': acc.soft, '--lamp-hot': acc.hot, '--on-accent': acc.on,
    '--ink': bg.ink, '--ink-raised': bg.raised, '--ink-high': bg.high,
    '--a1': a1, '--a2': a2, '--a3': a3, '--font': font.css,
    '--ts': String(TEXT_SIZES[s.textSize] || TEXT_SIZES.default),
  };
  for (const [k, v] of Object.entries(vars)) if (root.style.getPropertyValue(k) !== v) root.style.setProperty(k, v);
  document.body.classList.toggle('calm', s.bgEffect === 'still');
  document.body.classList.toggle('flat', s.bgEffect === 'off');
  const meta = $('meta[name="theme-color"]');
  if (meta && meta.content !== bg.ink) meta.content = bg.ink;
  if (root.dataset.ink !== bg.ink) {
    root.dataset.ink = bg.ink;
    root.style.background = bg.ink;
  }
}

/* ---------------- Motion helpers ---------------- */

function confetti({ x = innerWidth / 2, y = innerHeight * 0.4, count = 140, colors } = {}) {
  if (reducedMotion()) return;
  const palette = colors || [...activeCourses().map((c) => c.color), accentColor(), currentAccent().soft, '#FFFFFF'];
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
function rollText(el, prev, next) {
  if (!el || !prev || prev === next || reducedMotion()) return;
  el.innerHTML = [...next].map((ch, i) => `<span class="d${prev[i] !== ch ? ' roll' : ''}" style="display:inline-block">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  el.classList.add('clock');
}

/* ---------------- Celebrations ---------------- */

const celebQueue = [];
let celebShowing = false;

function celebrationText(c) {
  switch (c.type) {
    case 'level': return [`Level ${c.level}! You’re now a ${titleFor(c.level)}.`, 'star'];
    case 'goal': return [`Daily goal reached! +${XP_GOAL_BONUS} XP`, 'target'];
    case 'week': return [`Weekly goal reached! +${XP_WEEK_BONUS} XP`, 'calcheck'];
    case 'streak': return [`${c.n}-day streak!`, 'flame'];
    case 'freeze': return ['A streak freeze saved your streak.', 'snowflake'];
    case 'badge': return [`Badge unlocked: ${c.badge.name}`, 'trophy'];
    default: return [`Saved ${fmtDur(c.sec)} of ${c.course.name}. +${fmtNum(c.xp)} XP`, 'check'];
  }
}

function celebrate(c) {
  if (state.settings.celebrations === 'off') {
    const [msg, ic] = celebrationText(c);
    toast(msg, ic);
    return;
  }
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
  el.style.setProperty('--c', c.color || c.course?.color || accentColor());
  el.innerHTML = celebrationHtml(c);
  el.scrollTop = 0;
  el.classList.add('open');
  $$('[data-count]', el).forEach((n, i) => countUp(n, 350 + i * 150, 1100));
  const fill = $('.sum-fill', el);
  if (fill) nextFrame().then(() => { fill.style.width = `${fill.dataset.to}%`; });
  if (state.settings.celebrations === 'full') {
    const card = $('.cb-card', el);
    setTimeout(() => {
      const r = card.getBoundingClientRect();
      const big = c.type !== 'session';
      confetti({ x: r.left + r.width / 2, y: r.top + 90, count: big ? 160 : 70, colors: c.type === 'session' ? [c.course.color, accentColor(), '#FFFFFF'] : undefined });
    }, 250);
  }
  chime({ level: 'level', goal: 'goal', week: 'goal', streak: 'goal', freeze: 'badge', badge: 'badge', session: 'badge' }[c.type]);
}
function closeCelebration() {
  const el = $('#celebrate');
  el.classList.add('closing');
  setTimeout(nextCelebration, 230);
}

function starsHtml(value = 0) {
  return `<div class="stars" data-v="${value}" role="radiogroup" aria-label="Focus rating">${[1, 2, 3, 4, 5].map((i) => `<button class="star${i <= value ? ' on' : ''}" data-action="rate" data-v="${i}" aria-label="${i} of 5">${icon('star')}</button>`).join('')}</div>`;
}
function typeChipsHtml(selected = null) {
  return `<div class="type-chips">${TYPES.map((t) => `<button class="tchip${t.id === selected ? ' sel' : ''}" data-action="pick-type" data-type="${t.id}">${icon(t.icon)}${t.label}</button>`).join('')}</div>`;
}

function celebrationHtml(c) {
  const rays = '<div class="cb-rays"></div>';
  const btn = (label) => `<button class="btn primary" data-action="celebrate-next">${label}</button>`;
  if (c.type === 'level') {
    const tier = tierFor(c.level);
    const newTier = tier.id !== 'none' && tier.min === c.level;
    return `<div class="cb-card">
      <div class="cb-visual">${rays}<div class="lv-frame big tier-${tier.id}"><div class="cb-badge">${c.level}</div></div></div>
      <div class="cb-kicker">${newTier ? `New ${tier.name.toLowerCase()} frame` : 'Level up'}</div>
      <h2>Level ${c.level}!</h2>
      <p>You’re now a <b>${titleFor(c.level)}</b>. Keep stacking those hours.</p>
      ${btn('Let’s go')}
    </div>`;
  }
  if (c.type === 'goal') {
    return `<div class="cb-card">
      <div class="cb-visual">${rays}<div class="cb-badge gold">${icon('check')}</div></div>
      <div class="cb-kicker">+${XP_GOAL_BONUS} XP</div>
      <h2>Daily goal reached!</h2>
      <p>${fmtDur(c.goal * 60)} done. Everything from here is bonus XP.</p>
      ${btn('Keep going')}
    </div>`;
  }
  if (c.type === 'week') {
    return `<div class="cb-card">
      <div class="cb-visual">${rays}<div class="cb-badge gold">${icon('calcheck')}</div></div>
      <div class="cb-kicker">+${XP_WEEK_BONUS} XP</div>
      <h2>Weekly goal reached!</h2>
      <p>${fmtDur(c.goal * 60)} this week. That’s what consistency looks like.</p>
      ${btn('Nice')}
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
  if (c.type === 'freeze') {
    return `<div class="cb-card">
      <div class="cb-visual">${rays}<div class="cb-badge ice">${icon('snowflake')}</div></div>
      <div class="cb-kicker">Streak freeze used</div>
      <h2>Streak saved</h2>
      <p>You missed ${fmtDayLong(c.day)}, but a freeze kept your streak alive. ${c.left === 1 ? '1 freeze left.' : `${c.left} freezes left.`}</p>
      ${btn('Phew')}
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
  // Session summary + quick details
  const lvlUp = c.after.level > c.before.level;
  const from = (c.before.pct * 100).toFixed(1);
  const to = lvlUp ? 100 : (c.after.pct * 100).toFixed(1);
  const dayLine = c.goal > 0
    ? (c.daySec >= c.goal * 60 ? `today ${fmtDur(c.daySec)}, goal reached` : `today ${fmtDur(c.daySec)} of ${fmtDur(c.goal * 60)}`)
    : `today ${fmtDur(c.daySec)}, rest day`;
  return `<div class="cb-card">
    <div class="cb-kicker">${courseIcon(c.course)}${esc(c.course.name)}</div>
    <h2>Session saved</h2>
    <div class="sum-row">
      <div class="sum-big" data-count="${c.sec}" data-fmt="dur">${fmtDur(c.sec)}</div>
      <div class="sum-xp">+<span data-count="${c.xp}">${fmtNum(c.xp)}</span> XP</div>
    </div>
    <div class="sum-level">
      <div>Level ${c.before.level}${lvlUp ? ` → ${c.after.level}` : ''}, ${dayLine}</div>
      <div class="lv-bar"><span class="sum-fill" style="width:${from}%" data-to="${to}"></span></div>
    </div>
    <div class="details">
      <div class="d-label">How was your focus?</div>
      ${starsHtml(0)}
      <div class="d-label">What did you do?</div>
      ${typeChipsHtml(null)}
      <div class="d-label">Note</div>
      <input class="note-input" id="sum-note" enterkeyhint="done" maxlength="120" placeholder="e.g. Série 7, exercises 3–5" autocomplete="off">
    </div>
    <button class="btn primary" data-action="save-details">Done</button>
  </div>`;
}

function readDetails(root) {
  const v = Number($('.stars', root)?.dataset.v || 0);
  const type = $('.tchip.sel', root)?.dataset.type || null;
  const note = ($('.note-input', root)?.value || '').trim();
  return { focus: v || null, type, note };
}

function checkCelebrations() {
  const totals = buildDayTotals();
  const prog = computeProgress(totals);
  const today = todayKey();
  const goal = dayGoal(today);
  const sec = totals.get(today)?.total || 0;
  let changed = false;

  for (const d of prog.frozen) {
    if (state.freezeSeen[d]) continue;
    state.freezeSeen[d] = true;
    changed = true;
    if (daysBetween(d, today) <= 3) celebrate({ type: 'freeze', day: d, left: prog.freezes, color: '#8FD3FF' });
  }
  for (const d of prog.earned) {
    if (state.freezeEarnedSeen[d]) continue;
    state.freezeEarnedSeen[d] = true;
    changed = true;
    if (d === today) toast('You earned a streak freeze', 'snowflake');
  }
  if (goal > 0 && sec >= goal * 60 && !state.celebrated[today]) {
    state.celebrated[today] = true;
    changed = true;
    celebrate({ type: 'goal', goal });
  }
  const monday = mondayOf(today);
  const wg = weekGoal(monday);
  if (wg > 0 && weekTotal(totals, monday) >= wg * 60 && !state.weekCelebrated[monday]) {
    state.weekCelebrated[monday] = true;
    changed = true;
    celebrate({ type: 'week', goal: wg });
  }
  if (prog.todayCounts && !state.streakCelebrated[today]) {
    state.streakCelebrated[today] = true;
    changed = true;
    if (STREAK_MILESTONES.includes(prog.streak)) celebrate({ type: 'streak', n: prog.streak, color: '#FF8A3D' });
    else toast(prog.streak === 1 ? 'Streak started. Come back tomorrow.' : `Streak extended: ${prog.streak} days`, 'flame');
  }
  const level = levelFromXp(prog.xp);
  if (level > state.seenLevel) {
    state.seenLevel = level;
    changed = true;
    celebrate({ type: 'level', level });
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
  if (fresh.length > 3) toast(`${fresh.length - 3} more badges unlocked. See Stats.`, 'trophy');

  if (changed) save();
}

function afterGoalChange() {
  const today = todayKey();
  const sec = buildDayTotals().get(today)?.total || 0;
  if (sec < dayGoal(today) * 60) delete state.celebrated[today];
}

/* ---------------- Toast, snackbar, update banner ---------------- */

const toastQueue = [];
let toastBusy = false;
function toast(msg, iconName = 'sparkles') {
  toastQueue.push([msg, iconName]);
  if (!toastBusy) nextToast();
}
function nextToast() {
  const item = toastQueue.shift();
  const el = $('#toast');
  if (!item) { toastBusy = false; return; }
  toastBusy = true;
  el.innerHTML = `${icon(item[1])}<span>${esc(item[0])}</span>`;
  el.classList.add('show');
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(nextToast, 400);
  }, 2700);
}

let snackTimer = null;
function snackbar(msg, { iconName = 'check', action = 'Undo', onAction = null } = {}) {
  const el = $('#snackbar');
  ui.snackAction = onAction;
  el.innerHTML = `<span class="msg">${icon(iconName)}<span>${esc(msg)}</span></span>${onAction ? `<button data-action="snack-action">${icon('undo')}${action}</button>` : ''}<span class="bar"></span>`;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(snackTimer);
  snackTimer = setTimeout(hideSnackbar, 5000);
}
function hideSnackbar() {
  $('#snackbar').classList.remove('show');
  ui.snackAction = null;
}

function showUpdateBanner() {
  const el = $('#update');
  el.innerHTML = `${icon('refresh')}<span>New version ready</span><button data-action="update-app">Update</button>`;
  el.classList.add('show');
}

/* ---------------- Shared pieces of UI ---------------- */

// Colour helpers for the gradient rings
function hexRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
function shadeRgb(rgb, amt) { // amt < 0 darker, > 0 lighter
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  return rgb.map((v) => Math.round(v + (t - v) * p));
}
const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgbStr = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

/* Ring segments: one arc per course (or one accent arc). Each arc fades from
   a deeper shade to a lighter one along the direction of progress, is drawn
   in ≤60° pieces with their own linear gradient (an SVG stand-in for a conic
   gradient), and glows softly. A bright head marks where you are now. */
function ringSegments(day, scaleSec, cx, r, stroke, uid) {
  const TAU = Math.PI * 2;
  let entries = orderedEntries(day.byCourse).map(([c, b]) => [c.color, b.sec]);
  if (state.settings.ringStyle === 'accent' && entries.length) entries = [[accentColor(), day.total]];
  const gap = entries.length > 1 ? 3 / r : 0;
  const pt = (a) => [(cx + r * Math.sin(a)).toFixed(2), (cx - r * Math.cos(a)).toFixed(2)];
  let a = 0;
  let defs = '';
  let paths = '';
  let headColor = null;
  entries.forEach(([color, sec], idx) => {
    const seg = Math.min((sec / scaleSec) * TAU, TAU - a);
    if (seg <= 0.0005) return;
    const draw = Math.max(0.002, seg - gap);
    const base = hexRgb(color);
    const c0 = shadeRgb(base, -0.3);
    const c1 = shadeRgb(base, 0.22);
    const pieces = Math.max(1, Math.ceil(draw / (Math.PI / 3)));
    for (let p = 0; p < pieces; p++) {
      const s0 = a + (draw * p) / pieces;
      const s1 = a + (draw * (p + 1)) / pieces + (p < pieces - 1 ? 0.006 : 0);
      const [x0, y0] = pt(s0);
      const [x1, y1] = pt(s1);
      const id = `${uid}-g${idx}-${p}`;
      defs += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"><stop offset="0" stop-color="${rgbStr(mixRgb(c0, c1, p / pieces))}"/><stop offset="1" stop-color="${rgbStr(mixRgb(c0, c1, (p + 1) / pieces))}"/></linearGradient>`;
      paths += `<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" stroke="url(#${id})" stroke-width="${stroke}"/>`;
    }
    a += seg;
    headColor = rgbStr(c1);
  });
  let head = '';
  if (headColor && a < TAU - 0.01) {
    const [hx, hy] = pt(a - (entries.length > 1 ? gap : 0));
    head = `<g class="head" style="--hc:${headColor}"><circle cx="${hx}" cy="${hy}" r="${stroke / 2}" fill="${headColor}"/><circle class="head-core" cx="${hx}" cy="${hy}" r="${(stroke / 4.5).toFixed(2)}"/></g>`;
  }
  return { html: `<defs>${defs}</defs><g filter="url(#${uid}-glow)">${paths}</g>${head}`, done: day.total >= scaleSec };
}

const glowFilter = (uid) => `<filter id="${uid}-glow" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 .6 0" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

// 60 watch-style ticks between two radii; the first `p` (0–1) of them are lit
function ticksSvg(cx, rA, rShort, rLong, p) {
  let h = '';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    const ro = long ? rLong : rShort;
    const sn = Math.sin(a);
    const cs = Math.cos(a);
    const on = p >= 1 || i / 60 < p;
    h += `<line class="tick${long ? ' long' : ''}${on ? ' on' : ''}" style="--i:${i}" x1="${(cx + rA * sn).toFixed(2)}" y1="${(cx - rA * cs).toFixed(2)}" x2="${(cx + ro * sn).toFixed(2)}" y2="${(cx - ro * cs).toFixed(2)}"/>`;
  }
  return `<g class="ticks">${h}</g>`;
}

function ringSvg(day, scaleSec, { size = 260, stroke = 18, id = 'r', live = false } = {}) {
  const cx = size / 2;
  const r = cx - stroke / 2 - 22;
  const C = 2 * Math.PI * r;
  const seg = ringSegments(day, scaleSec, cx, r, stroke, id);
  const p = Math.min(1, day.total / scaleSec);
  const edge = r + stroke / 2;
  return `<svg viewBox="0 0 ${size} ${size}" class="ring${seg.done ? ' done' : ''}${live ? ' live' : ''}" aria-hidden="true">
    <defs>${glowFilter(id)}<mask id="${id}-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${size}" height="${size}"><circle class="ring-reveal" data-c="${C.toFixed(2)}" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="#fff" stroke-width="${stroke + 26}" stroke-dasharray="${C.toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 ${cx} ${cx})"/></mask></defs>
    ${ticksSvg(cx, edge + 7, edge + 12, edge + 16, p)}
    <circle class="ring-track" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke-width="${stroke}"/>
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

// Small progress ring for one day (week strip, history)
function dayRingSvg(key, sec, { size = 40, r = 15, w = 5, check = false, frozen = false } = {}) {
  const C = 2 * Math.PI * r;
  const c = size / 2;
  const goal = dayGoal(key);
  const pct = Math.min(1, sec / ringScale(key));
  const done = goal > 0 && sec >= goal * 60;
  const fz = frozen && !sec ? `<g transform="translate(${c - 7} ${c - 7}) scale(${(14 / 24).toFixed(4)})"><path class="fz" d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/></g>` : '';
  return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle class="t" cx="${c}" cy="${c}" r="${r}" fill="none" stroke-width="${w}"/>
    ${pct > 0 ? `<circle class="p" cx="${c}" cy="${c}" r="${r}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 ${c} ${c})"/>` : ''}
    ${check && done ? `<path class="ck" d="M${c - 5.5} ${c + 0.5}l3.5 3.5 7-7.5"/>` : ''}
    ${fz}
  </svg>`;
}

function fmtStep(fmt, v) {
  switch (fmt) {
    case 'goal': return v === 0 ? 'Rest day' : fmtDur(v * 60);
    case 'week': return v === 0 ? 'Off' : fmtDur(v * 60);
    case 'dur': return fmtDur(v * 60);
    case 'min': return `${v} min`;
    case 'every': return v === 2 ? '2nd' : v === 3 ? '3rd' : `${v}th`;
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

function segmented(options, selected, action, attr, extra = '') {
  const idx = Math.max(0, options.findIndex(([v]) => v === selected));
  return `<div class="segmented" role="radiogroup" style="--n:${options.length};--idx:${idx}">
    <span class="seg-thumb" aria-hidden="true"></span>
    ${options.map(([v, label]) => `<button class="${v === selected ? 'sel' : ''}" role="radio" aria-checked="${v === selected}" data-action="${action}" data-${attr}="${v}" ${extra}>${label}</button>`).join('')}
  </div>`;
}
function moveSegmented(btn) {
  const seg = btn.closest('.segmented');
  const buttons = $$('button', seg);
  const idx = buttons.indexOf(btn);
  seg.style.setProperty('--idx', idx);
  buttons.forEach((b) => { b.classList.toggle('sel', b === btn); b.setAttribute('aria-checked', String(b === btn)); });
}

const tile = (name, color) => `<span class="tile" style="--tc:${color}">${icon(name)}</span>`;
const row = (label, control, ic = '', color = '', sub = '') => `<div class="row"><span class="rl">${ic ? tile(ic, color) : ''}<span class="row-label">${label}${sub ? `<span class="row-sub">${sub}</span>` : ''}</span></span>${control}</div>`;
const switchBtn = (key) => `<button class="switch" role="switch" aria-checked="${!!state.settings[key]}" data-action="toggle" data-key="${key}" aria-label="Toggle"></button>`;

function sessionRow(s, i = 0) {
  const c = courseOf(s.courseId);
  const meta = [`${fmtTime(s.start)}–${fmtTime(s.end)}`];
  if (s.type) meta.push(typeLabel(s.type));
  else if (s.manual) meta.push('added by hand');
  let rate = '';
  if (s.pomodoros) rate += ` <span class="sr-badge" aria-label="${plural(s.pomodoros, 'pomodoro')}">${icon('timer')}${s.pomodoros}</span>`;
  if (s.focus) rate += ` <span class="sr-rate" aria-label="Focus ${s.focus} of 5">${icon('star', 'fill')}${s.focus}</span>`;
  return `<button class="session-row" style="--c:${c.color};--i:${Math.min(i, 10)}" data-action="edit-session" data-id="${s.id}">
    ${courseIcon(c, 'tile')}
    <span class="sr-main"><span class="sr-name">${esc(c.name)}</span><span class="sr-meta">${meta.join(', ')}${rate}</span>${s.note ? `<span class="sr-note">${esc(s.note)}</span>` : ''}</span>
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
  if (state.timer && state.timer.runStart && state.timer.phase === 'study') return ['headphones', 'In the zone. Keep going.'];
  if (goal === 0) return sec ? ['moon', 'Rest day, and you still showed up. Respect.'] : ['moon', 'Rest day. Recharge, you earned it.'];
  if (sec === 0) {
    return pick([
      ['sparkles', 'Fresh day. Start with one 25-minute block.'],
      ['zap', 'The first session is the hardest. Just start.'],
      ['target', `${fmtDur(goal)} today. You’ve got this.`],
      ['book', 'Future you will thank you. Start a session.'],
    ]);
  }
  if (sec >= goal) return sec >= goal * 1.5 ? ['trophy', 'Way past your goal. Legendary.'] : ['trophy', 'Goal crushed. Anything more is bonus XP.'];
  const left = Math.max(60, goal - sec);
  if (yest > sec && yest - sec < left) return ['trend', `${fmtDur(Math.max(60, yest - sec))} more and you beat yesterday.`];
  if (sec / goal >= 0.8) return ['flame', `Almost there, only ${fmtDur(left)} left!`];
  if (sec / goal >= 0.5) return ['zap', `Over halfway. ${fmtDur(left)} to go.`];
  return ['sparkles', `Good start. ${fmtDur(left)} to go.`];
}

const MODES = [['free', `${icon('clock')}Free`], ['pomodoro', `${icon('timer')}Pomodoro`], ['countdown', `${icon('hourglass')}Countdown`]];
function modeDetail(mode) {
  const p = state.settings.pomodoro;
  if (mode === 'countdown') {
    return `<div class="cd-row"><span>Study for</span>${stepper({ key: 'countdown', value: state.settings.countdown, step: 5, min: 5, max: 240, fmt: 'dur' })}</div>`;
  }
  return `<p class="mode-note">${mode === 'pomodoro'
    ? `${p.work} min of focus, then a ${p.short} min break. Every ${p.every} pomodoros, a ${p.long} min break.`
    : 'Counts up until you finish. Pause whenever you need.'}</p>`;
}

// One tap on a tile starts that course with the selected timer mode
function courseTilesHtml(day) {
  const last = defaultCourseId();
  return `<div class="ctiles">${activeCourses().map((c, i) => {
    const s = day.byCourse[c.id]?.sec || 0;
    const sub = s >= 60 ? `${fmtDur(s)} today` : c.id === last ? 'Last used' : 'Tap to start';
    return `<button class="ctile${c.id === last ? ' last' : ''}" style="--c:${c.color};--i:${i}" data-action="quick-start" data-id="${c.id}" aria-label="Start ${esc(c.name)}">
      <span class="ct-icon">${courseIcon(c, 'tile')}<span class="ct-play">${icon('play')}</span></span>
      <span class="ct-text"><b>${esc(c.name)}</b><small>${sub}</small></span>
    </button>`;
  }).join('')}</div>`;
}

function openQuickStart() {
  const day = buildDayTotals().get(todayKey()) || emptyDay();
  const mode = state.settings.lastMode;
  if (!activeCourses().length) {
    openSheet(`<h2>Start a session</h2><div class="list"><p class="empty">${icon('book')}Add a course in Settings first.</p></div>
      <div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">Close</button></div>`);
    return;
  }
  openSheet(`
    <h2>Start a session</h2>
    <p class="quick-sub">Pick a timer, then tap a course to start.</p>
    ${segmented(MODES, mode, 'pick-mode', 'mode')}
    <div class="mode-detail">${modeDetail(mode)}</div>
    ${courseTilesHtml(day)}
    <div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">Cancel</button></div>`);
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
  const frozen = new Set(prog.frozen);

  let sub;
  let reached = false;
  if (goal === 0) sub = 'Rest day';
  else if (day.total >= goal * 60) {
    reached = true;
    const extra = day.total - goal * 60;
    sub = extra >= 60 ? `Goal reached, +${fmtDur(extra)}` : 'Goal reached';
  } else sub = `${Math.floor((day.total / (goal * 60)) * 100)}% of ${fmtDur(goal * 60)}`;
  const ringP = Math.min(1, day.total / ringScale(today));

  const legend = orderedEntries(day.byCourse)
    .filter(([, b]) => b.sec >= 60)
    .map(([c, b]) => `<span>${courseIcon(c)}${esc(c.name)} <b>${fmtDur(b.sec)}</b></span>`)
    .join('');
  const [nIcon, nText] = nudge(totals, today);

  const install = !isStandalone() && !state.installHintDismissed
    ? `<div class="install"><p>Install it first: tap Share, then <b>Add to Home Screen</b>. The installed app keeps its own data, separate from Safari.</p><button data-action="dismiss-install">Got it</button></div>`
    : '';

  // Week card
  const monday = mondayOf(today);
  const week = Array.from({ length: 7 }, (_, i) => {
    const k = addDays(monday, i);
    const sec = totals.get(k)?.total || 0;
    const cls = ['wd'];
    if (k === today) cls.push('today');
    if (k > today) cls.push('future');
    if (dayGoal(k) === 0) cls.push('rest');
    if (dayGoal(k) > 0 && sec >= dayGoal(k) * 60) cls.push('done');
    if (frozen.has(k)) cls.push('frozen');
    return `<button class="${cls.join(' ')}" style="--i:${i}" data-action="open-day" data-key="${k}"${k > today ? ' disabled' : ''} aria-label="${fmtDayLong(k)}: ${fmtDur(sec)}${frozen.has(k) ? ', saved by a streak freeze' : ''}">
      <span class="wd-l">${WD_SHORT[i][0]}</span>${dayRingSvg(k, k > today ? 0 : sec, { check: true, frozen: frozen.has(k) })}
    </button>`;
  }).join('');
  const wg = weekGoal(monday);
  const wsum = weekTotal(totals, monday);
  const wk = wg > 0 ? `<div class="wk${wsum >= wg * 60 ? ' done' : ''}">
      <span class="wk-label">${wsum >= wg * 60 ? `${icon('check')}Weekly goal reached` : `This week <b>${fmtDur(wsum)}</b> of ${fmtDur(wg * 60)}`}</span>
      <span class="wk-bar"><span style="width:${Math.min(100, (wsum / (wg * 60)) * 100).toFixed(1)}%"></span></span>
    </div>` : '';

  // Starting a session only happens from the button in the tab bar
  const setup = activeCourses().length ? '' : `<button class="setup-card glass" data-action="add-course">
      <span class="sc-ic">${icon('plus')}</span>
      <span><b>Add your first course</b><small>Then tap the play button below to start studying.</small></span>
    </button>`;

  const todaySessions = state.sessions.filter((s) => dateKey(s.start) === today).sort((a, b) => b.start - a.start);
  const flameSize = 1 + Math.min(prog.streak, 30) / 60;
  const [greet, greetIcon] = greeting();
  const streakDays = Array.from({ length: 7 }, (_, i) => {
    const k = addDays(today, i - 6);
    const sec = totals.get(k)?.total || 0;
    const counts = sec > 0 && sec >= dayStreakMin(k) * 60;
    let st;
    if (counts) st = 'lit';
    else if (frozen.has(k)) st = 'ice';
    else if (k === today) st = 'now';
    else if (state.firstDay && k < state.firstDay) st = 'pre';
    else if (dayGoal(k) === 0) st = 'rest';
    else st = 'miss';
    const ic = st === 'lit' ? flameSvg(true) : st === 'ice' ? icon('snowflake') : st === 'rest' ? icon('moon') : flameSvg(false);
    const label = { lit: 'counted', ice: 'saved by a freeze', now: 'not yet', pre: 'before you started', rest: 'rest day', miss: 'missed' }[st];
    return `<div class="sd ${st}${k === today ? ' today' : ''}" style="--i:${i}" aria-label="${fmtDayLong(k)}: ${label}"><span class="sd-ic">${ic}</span><span class="sd-l">${WD_SHORT[weekdayIdx(k)][0]}</span></div>`;
  }).join('');
  const fz = state.settings.streakFreeze
    ? `<div class="freeze-pill${prog.freezes ? '' : ' none'}" aria-label="${plural(prog.freezes, 'streak freeze')}">${icon('snowflake')}${prog.freezes}</div>`
    : '';

  return `
    <header class="top">
      <div class="date"><span class="d-long">${fmtDayLong(today)}</span><span class="d-short">${fmtDayShort(today)}</span></div>
      <button class="lv-chip tier-${tierFor(L.level).id}" data-action="tab" data-tab="stats" aria-label="Level ${L.level}, open stats">
        <span class="lv-mini">${miniRing(L.pct)}<b>${L.level}</b></span>
        <span class="lv-text"><b>${L.title}</b><small>${fmtNum(L.need - L.into)} XP to go</small></span>
      </button>
    </header>
    <h1 class="greet large-title">${greet}${icon(greetIcon, 'gi')}</h1>
    ${install}
    <div class="week-card glass">
      <div class="week-strip" aria-label="This week">${week}</div>
      ${wk}
    </div>
    <button class="ring-wrap" style="--p:${ringP.toFixed(3)}" data-action="edit-goal" aria-label="Studied ${fmtDur(day.total)} today. Change today's goal">
      ${ringSvg(day, ringScale(today), { id: 'today', live: running })}
      <span class="ring-center">
        <span class="ring-big" data-count="${Math.floor(day.total)}" data-fmt="dur">${fmtDur(day.total)}</span>
        <span class="ring-sub${reached ? ' reached' : ''}">${sub}</span>
        ${state.goalHintSeen ? '' : '<span class="ring-hint">Tap to change today’s goal</span>'}
      </span>
    </button>
    <div class="legend">${legend}</div>
    <p class="nudge">${icon(nIcon)}${nText}</p>
    ${setup}
    <section class="streak${prog.todayCounts ? ' lit' : ''}">
      <div class="st-top">
        <div class="flame">${flameSvg(prog.todayCounts, flameSize)}${prog.todayCounts ? '<span class="sparks"><i></i><i></i><i></i></span>' : ''}</div>
        <div>
          <div class="streak-num">${prog.streak > 0 ? `<b>${prog.streak}</b>-day streak` : 'No streak yet'}</div>
          <div class="streak-hint">${streakHint(prog, today, day.total)}</div>
        </div>
        <div class="streak-side"><div class="streak-best"><b>${prog.best}</b>best</div>${fz}</div>
      </div>
      <div class="st-days" aria-label="Last 7 days">${streakDays}</div>
    </section>
    <section class="group">
      <h2>Today’s sessions</h2>
      <div class="list">${todaySessions.length ? todaySessions.map(sessionRow).join('') : `<p class="empty">${icon('book')}Nothing yet. Tap the play button below to start.</p>`}</div>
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

function heatmapHtml(totals, frozen) {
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
      if (frozen.has(k)) cls.push('frozen');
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

function dayDetailHtml(key, totals, frozen) {
  const d = totals.get(key) || emptyDay();
  const goal = dayGoal(key);
  const reached = goal > 0 && d.total >= goal * 60;
  const entries = orderedEntries(d.byCourse);
  const fz = frozen.has(key) ? `<div class="dd-row" style="color:var(--ice)">${icon('snowflake')}A streak freeze saved this day</div>` : '';
  return `<div class="day-detail">
    <div class="dd-head"><b>${relDay(key, true)}</b><span class="${reached ? 'ok' : ''}">${fmtDur(d.total)}${goal > 0 ? ` of ${fmtDur(goal * 60)}` : ', rest day'}${reached ? ' ✓' : ''}</span></div>
    ${entries.length
      ? entries.map(([c, b]) => `<div class="dd-row">${courseIcon(c)}${esc(c.name)}<b>${fmtDur(b.sec)}</b></div>`).join('')
      : '<div class="dd-row">No study time logged.</div>'}
    ${fz}
  </div>`;
}

function weekChartHtml(totals) {
  const today = todayKey();
  const keys = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const max = Math.max(3600, ...keys.map((k) => Math.max(totals.get(k)?.total || 0, dayGoal(k) * 60)));
  const accentOnly = state.settings.ringStyle === 'accent';
  const cols = keys.map((k, i) => {
    const d = totals.get(k) || emptyDay();
    const goal = dayGoal(k) * 60;
    const segs = accentOnly
      ? (d.total ? '<i style="--c:var(--lamp);height:100%"></i>' : '')
      : orderedEntries(d.byCourse).map(([c, b]) => `<i style="--c:${c.color};height:${((b.sec / d.total) * 100).toFixed(2)}%"></i>`).join('');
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
  if (period === 'week') from = mondayOf(today);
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
  const focus = {};
  for (const s of state.sessions) {
    if (!s.focus) continue;
    const k = dateKey(s.start);
    if (k < from || k > today) continue;
    const f = focus[s.courseId] || (focus[s.courseId] = { sum: 0, n: 0 });
    f.sum += s.focus;
    f.n += 1;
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
    <div class="list">${entries.length ? entries.map(([c, b], i) => {
      const f = focus[c.id];
      return `<div class="cb-row" style="--c:${c.color};--i:${i}">
        <div class="cb-top">${courseIcon(c)}${esc(c.name)}<b>${fmtDur(b.sec)}</b></div>
        <div class="cb-bar"><span style="width:${((b.sec / max) * 100).toFixed(1)}%"></span></div>
        <div class="cb-meta">${Math.round((b.sec / total) * 100)}% of your time, ${plural(b.n, 'session')}${b.n ? `, ${fmtDur(b.sec / b.n)} on average` : ''}${f ? `, focus ${(f.sum / f.n).toFixed(1)}/5` : ''}</div>
      </div>`;
    }).join('') : `<p class="empty">${icon('clock')}No study time ${label}.</p>`}
    </div>`;
}

// Smooth line through points (Catmull-Rom → cubic Bézier), kept inside [top, bottom]
function smoothPath(pts, top, bottom) {
  const clampY = (y) => Math.min(bottom, Math.max(top, y));
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, clampY(p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, clampY(p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function weekHeroHtml(totals) {
  const today = todayKey();
  const monday = mondayOf(today);
  const n = weekdayIdx(today) + 1;
  let thisW = 0;
  let lastW = 0;
  for (let i = 0; i < n; i++) {
    thisW += totals.get(addDays(monday, i))?.total || 0;
    lastW += totals.get(addDays(monday, i - 7))?.total || 0;
  }
  let delta = '';
  if (lastW >= 60) {
    const pct = Math.round(((thisW - lastW) / lastW) * 100);
    const up = pct >= 0;
    delta = `<span class="delta ${up ? 'up' : 'down'}">${icon(up ? 'trend' : 'trendDown')}${up ? '+' : '\u2212'}${Math.abs(pct)}%</span>`;
  } else if (thisW >= 60) {
    delta = `<span class="delta up">${icon('sparkles')}New</span>`;
  }
  const days = Array.from({ length: 30 }, (_, i) => totals.get(addDays(today, i - 29))?.total || 0);
  // Bars are the real days; the line is a 5-day average so the trend is readable
  const avg = days.map((_, i) => {
    const win = days.slice(Math.max(0, i - 2), Math.min(30, i + 3));
    return win.reduce((a, b) => a + b, 0) / win.length;
  });
  const W = 320, H = 92, top = 6, bottom = H - 2;
  const max = Math.max(3600, ...days);
  const slot = (W - 4) / 30;
  const xAt = (i) => 2 + slot * i + slot / 2;
  const yAt = (v) => bottom - (v / max) * (bottom - top);
  const bars = days.map((v, i) => {
    const hgt = Math.max(v > 0 ? 3 : 0, (v / max) * (bottom - top));
    return hgt ? `<rect class="sp-bar${i === 29 ? ' now' : ''}" style="--i:${i}" x="${(xAt(i) - slot * 0.3).toFixed(1)}" y="${(bottom - hgt).toFixed(1)}" width="${(slot * 0.6).toFixed(1)}" height="${hgt.toFixed(1)}" rx="${Math.min(2.5, slot * 0.3).toFixed(1)}"/>` : '';
  }).join('');
  const pts = avg.map((v, i) => [xAt(i), yAt(v)]);
  const line = smoothPath(pts, top, bottom);
  const area = `${line} L${pts[29][0].toFixed(1)} ${bottom} L${pts[0][0].toFixed(1)} ${bottom} Z`;
  const acc = accentColor();
  const any = days.some((v) => v >= 60);
  const sub = lastW >= 60 ? `vs ${fmtDur(lastW)} by this point last week` : any ? 'Here are your last 30 days' : 'Your first session starts the chart';
  return `<section class="wk-hero glass">
    <div class="wh-top">
      <div>
        <div class="wh-label">This week so far</div>
        <b class="wh-big" data-count="${Math.floor(thisW)}" data-fmt="dur">${fmtDur(thisW)}</b>
        <div class="wh-sub">${sub}</div>
      </div>
      ${delta}
    </div>
    ${any ? `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <defs><linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${acc}" stop-opacity=".36"/><stop offset="1" stop-color="${acc}" stop-opacity="0"/></linearGradient></defs>
      <g class="sp-bars">${bars}</g>
      <path class="sp-area" d="${area}" fill="url(#spark-fill)"/>
      <path class="sp-line" d="${line}" pathLength="1"/>
      <circle class="sp-dot" cx="${pts[29][0].toFixed(1)}" cy="${pts[29][1].toFixed(1)}" r="4"/>
    </svg>
    <div class="wh-foot"><span>30 days ago</span><span class="wh-key"><i></i>5-day average</span><span>Today</span></div>` : `<div class="wh-empty" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => `<i style="height:${10 + ((i * 7) % 11) * 3}px"></i>`).join('')}</div>`}
  </section>`;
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
  const frozen = new Set(prog.frozen);
  const L = levelInfo(prog.xp);
  const sel = ui.selectedDay || todayKey();
  const saved = buildDayTotals(false);
  const stats = badgeStats(saved, computeProgress(saved));
  const tier = tierFor(L.level);
  const nt = nextTier(L.level);
  const tierPill = tier.id === 'none'
    ? `<span class="tier-pill tier-none">Frame at level ${nt.min}</span>`
    : `<span class="tier-pill tier-${tier.id}">${tier.name}</span>`;
  const quad = (cls, ic, color, value, label) => `<div class="stat ${cls}"><div class="si" style="--tc:${color}">${icon(ic)}</div><b data-count="${value}">${value}</b><span>${label}</span></div>`;
  return `
    <header class="page-head"><h1 class="large-title">Stats</h1></header>
    <section class="level-card">
      <div class="lv-frame tier-${tier.id}"><div class="lv-badge">${L.level}</div></div>
      <div class="lv-info">
        <div class="lv-title">${L.title}${tierPill}</div>
        <div class="lv-bar"><span style="width:${(L.pct * 100).toFixed(1)}%"></span></div>
        <div class="lv-sub">${fmtNum(L.need - L.into)} XP to level ${L.level + 1}, <span data-count="${prog.xp}">${fmtNum(prog.xp)}</span> XP in total</div>
      </div>
    </section>
    ${weekHeroHtml(totals)}
    <div class="quad">
      ${quad('fire', 'flame', '#FF8A3D', prog.streak, 'Day streak')}
      ${quad('trophy', 'trophy', '#B88CFF', prog.best, 'Best streak')}
      ${quad('week', 'calcheck', 'var(--lamp)', prog.weeksHit, 'Weekly goals hit')}
      ${quad('ice', 'snowflake', '#8FD3FF', prog.freezes, state.settings.streakFreeze ? 'Streak freezes' : 'Freezes are off')}
    </div>
    <section class="group">
      <h2>Last 6 months</h2>
      ${heatmapHtml(totals, frozen)}
      ${dayDetailHtml(sel, totals, frozen)}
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
      <p class="fine">You get 1 XP for every minute you study, ${XP_GOAL_BONUS} XP each day you reach your goal and ${XP_WEEK_BONUS} XP each week you reach your weekly goal. Every day that counts for your streak adds a bonus of ${XP_STREAK_PER_DAY} XP per streak day, up to ${XP_STREAK_CAP} XP. Each level needs 100 XP more than the one before.</p>
      <p class="fine">Your level badge gets a frame as you grow: ${TIERS.slice(1).map((t) => `${t.name} at level ${t.min}`).join(', ')}.</p>
      <p class="fine">Every 7 days of streak earns a streak freeze (you can hold ${MAX_FREEZES}). If you miss a day, one is used automatically and your streak survives.</p>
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
    <header class="page-head"><h1 class="large-title">History</h1></header>
    <section class="group"><div class="list"><button class="list-btn" data-action="add-session">${icon('plus')}Add a session by hand</button></div></section>
    ${body || (hidden ? '' : `<div class="list"><p class="empty">${icon('clock')}No sessions yet. Start one from Today, or add one you forgot to time.</p></div>`)}
    ${hidden ? `<button class="text-btn" data-action="more-history">Show older sessions (${hidden})</button>` : ''}`;
}

/* ---------------- Settings ---------------- */

function renderSettings() {
  const s = state.settings;
  const acc = currentAccent();
  const bg = currentBg();
  const preset = PRESETS.find((p) => p.accent === s.accent && p.bg === s.background);
  const goalRows = WEEKDAYS.map((d, i) => row(d, stepper({ key: `goals.${i}`, value: s.goals[i], step: 15, min: 0, max: 720, fmt: 'goal' }))).join('');
  const courseRows = state.courses.map((c) => `
    <button class="course-row" data-action="edit-course" data-id="${c.id}" style="--c:${c.color}">
      ${courseIcon(c, 'tile')}<span class="name">${esc(c.name)}</span>${c.archived ? '<span class="tag">Hidden</span>' : ''}${icon('chevron', 'chev')}
    </button>`).join('');
  return `<div class="page-settings">
    <header class="page-head"><h1 class="large-title">Settings</h1></header>
    <section class="group">
      <button class="ap-card glass" data-action="appearance">
        ${tile('palette', acc.hot)}
        <span class="grow"><b>Appearance</b><small>${preset ? preset.name : `${acc.name} on ${bg.name}`}</small></span>
        <span class="ap-swatches"><i style="background:${bg.raised}"></i><i style="background:${acc.c}"></i><i style="background:${acc.soft}"></i></span>
        ${icon('chevron', 'chev')}
      </button>
    </section>
    <section class="group">
      <h2>Daily goals</h2>
      <p class="fine">How long you want to study each day. Set a day to rest: it won’t break your streak.</p>
      <div class="list">${goalRows}</div>
    </section>
    <section class="group">
      <h2>Weekly goal</h2>
      <div class="list">${row('Each week', stepper({ key: 'weeklyGoal', value: s.weeklyGoal, step: 30, min: 0, max: 4200, fmt: 'week' }), 'calcheck', '#FF8A3D', `${XP_WEEK_BONUS} XP when you reach it`)}</div>
    </section>
    <section class="group">
      <h2>Streak</h2>
      <div class="list">
        ${row('Daily minimum', stepper({ key: 'streakMin', value: s.streakMin, step: 15, min: 15, max: 480, fmt: 'dur' }), 'flame', '#FF6A2B')}
        ${row('Streak freezes', switchBtn('streakFreeze'), 'snowflake', '#2E7CF0', 'Earn one every 7 days')}
      </div>
    </section>
    <section class="group">
      <h2>Timer</h2>
      <div class="list">
        ${row('Focus', stepper({ key: 'pomodoro.work', value: s.pomodoro.work, step: 5, min: 5, max: 90, fmt: 'min' }), 'timer', '#F2455B')}
        ${row('Short break', stepper({ key: 'pomodoro.short', value: s.pomodoro.short, step: 1, min: 1, max: 30, fmt: 'min' }), 'coffee', '#B07A45')}
        ${row('Long break', stepper({ key: 'pomodoro.long', value: s.pomodoro.long, step: 5, min: 5, max: 60, fmt: 'min' }), 'coffee', '#8C5A2E')}
        ${row('Long break every', stepper({ key: 'pomodoro.every', value: s.pomodoro.every, step: 1, min: 2, max: 8, fmt: 'every' }), 'repeat', '#5A67F2')}
        ${row('Countdown', stepper({ key: 'countdown', value: s.countdown, step: 5, min: 5, max: 240, fmt: 'dur' }), 'hourglass', '#1C9CC8')}
      </div>
    </section>
    <section class="group">
      <h2>General</h2>
      <div class="list">
        ${row('Keep screen on', switchBtn('keepAwake'), 'sun', '#E09A1C', 'While a session runs')}
        ${row('Sounds', switchBtn('sound'), 'bell', '#F2455B')}
        ${row('Haptic feedback', switchBtn('haptics'), 'phone', '#8461F5', 'iOS 18 or later')}
        ${row('New day starts', stepper({ key: 'dayStartHour', value: s.dayStartHour, step: 1, min: 0, max: 6, fmt: 'hour' }), 'moon', '#4A55D8', 'For late nights')}
      </div>
    </section>
    <section class="group">
      <h2>Courses</h2>
      <div class="list">${courseRows}<button class="list-btn" data-action="add-course">${icon('plus')}Add a course</button></div>
    </section>
    <section class="group">
      <h2>Backup</h2>
      <p class="fine">Your data is stored only on this phone. Export a backup now and then, and before you delete the app.</p>
      <div class="list">
        <button class="list-btn" data-action="export">${icon('download')}Export backup</button>
        <button class="list-btn" data-action="import">${icon('upload')}Import backup</button>
        <button class="list-btn danger" data-action="erase">${icon('trash')}Erase all data</button>
      </div>
    </section>
    <section class="group">
      <h2>About</h2>
      <div class="list">
        <button class="nav-row" data-action="whats-new"><span class="rl">${tile('gift', '#C24BE8')}<span class="row-label">What’s new</span></span><span class="val">${APP_VERSION}${icon('chevron')}</span></button>
      </div>
    </section>
    <p class="version">StudyQuest ${APP_VERSION}</p>
  </div>`;
}

/* ---------------- Appearance ---------------- */

function bgPreview(bg, acc) {
  const [a1, a2, a3] = auroraOf(bg, acc);
  return `background: radial-gradient(circle at 15% 10%, ${a1}, transparent 62%), radial-gradient(circle at 95% 70%, ${a2}, transparent 60%), radial-gradient(circle at 30% 120%, ${a3}, transparent 60%), ${bg.ink}`;
}

function appearanceHtml() {
  const s = state.settings;
  const acc = currentAccent();
  const presetCard = (p) => {
    const a = ACCENTS.find((x) => x.id === p.accent);
    const b = BACKGROUNDS.find((x) => x.id === p.bg);
    const sel = p.accent === s.accent && p.bg === s.background;
    return `<button class="preset${sel ? ' sel' : ''}" data-action="set-preset" data-id="${p.id}">
      <span class="pv" style="${bgPreview(b, a)}"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6"/><circle cx="20" cy="20" r="14" fill="none" stroke="${a.c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="60 88" transform="rotate(-90 20 20)"/></svg></span>
      <b>${p.name}</b>
    </button>`;
  };
  return `
    <h2>Appearance</h2>
    <div class="ap-section"><h3>Themes</h3><div class="presets">${PRESETS.map(presetCard).join('')}</div></div>
    <div class="ap-section">
      <h3>Accent colour</h3>
      <div class="swatch-grid">${ACCENTS.map((a) => `<button class="acc${a.id === s.accent ? ' sel' : ''}" style="--sw:${a.c};--on:${a.on}" data-action="set-accent" data-id="${a.id}" aria-label="${a.name}">${icon('check')}</button>`).join('')}</div>
      <p class="ap-name">${acc.name}</p>
    </div>
    <div class="ap-section">
      <h3>Background</h3>
      <div class="bg-grid">${BACKGROUNDS.map((b) => `<button class="bgt${b.id === s.background ? ' sel' : ''}" data-action="set-bg" data-id="${b.id}"><span class="pv" style="${bgPreview(b, acc)}">${b.id === 'auto' ? icon(greeting()[1]) : ''}</span>${b.name}</button>`).join('')}</div>
    </div>
    <div class="ap-section">
      <h3>Font</h3>
      <div class="font-grid">${FONTS.map((f) => `<button class="fnt${f.id === s.font ? ' sel' : ''}" data-action="set-font" data-id="${f.id}"><b style="font-family:${f.css}">Aa</b><span>${f.name}</span></button>`).join('')}</div>
    </div>
    <div class="ap-section">
      <h3>Text size</h3>
      ${segmented([['small', 'Small'], ['default', 'Default'], ['large', 'Large'], ['xl', 'XL']], s.textSize, 'set-opt', 'val', 'data-key="textSize"')}
    </div>
    <div class="ap-section">
      <h3>Background effect</h3>
      ${segmented([['aurora', 'Animated'], ['still', 'Still'], ['off', 'Off']], s.bgEffect, 'set-opt', 'val', 'data-key="bgEffect"')}
    </div>
    <div class="ap-section">
      <h3>Ring colours</h3>
      ${segmented([['courses', 'Course colours'], ['accent', 'Accent only']], s.ringStyle, 'set-opt', 'val', 'data-key="ringStyle"')}
    </div>
    <div class="ap-section">
      <h3>Celebrations</h3>
      ${segmented([['full', 'Confetti'], ['subtle', 'Calm'], ['off', 'Off']], s.celebrations, 'set-opt', 'val', 'data-key="celebrations"')}
      <p class="fine">Calm keeps the celebration screens without confetti. Off shows a short message instead.</p>
    </div>
    <div class="sheet-actions"><button class="btn primary" data-action="close-sheet">Done</button></div>`;
}

function refreshAppearance() {
  applyLook();
  const sheet = $('#sheet');
  const top = sheet.scrollTop;
  const presetsScroll = $('.presets', sheet)?.scrollLeft || 0;
  sheet.innerHTML = `<div class="sheet-grip"></div>${appearanceHtml()}`;
  sheet.scrollTop = top;
  const p = $('.presets', sheet);
  if (p) p.scrollLeft = presetsScroll;
  renderView();
  renderTimer();
}

/* ---------------- Timer screen ---------------- */

function timerRingHtml(t) {
  const key = dateKey(t.sessionStart);
  const day = buildDayTotals().get(key) || emptyDay();
  const size = 320, stroke = 14, cx = 160;
  const r = cx - stroke / 2 - 8;
  const C = 2 * Math.PI * r;
  const seg = ringSegments(day, ringScale(key), cx, r, stroke, 'ts');
  const now = Date.now();
  const lit = t.mode === 'free' ? ((Math.floor(timerStudyMs(t, now) / 1000) % 60) + 1) / 60 : timerDisplay(t, now).frac;
  const inner = ticksSvg(cx, r - stroke / 2 - 8, r - stroke / 2 - 14, r - stroke / 2 - 19, lit);
  return `<svg viewBox="0 0 ${size} ${size}" class="ring live${seg.done ? ' done' : ''}" aria-hidden="true">
    <defs>${glowFilter('ts')}<mask id="ts-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${size}" height="${size}"><circle class="ring-reveal" data-c="${C.toFixed(2)}" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="#fff" stroke-width="${stroke + 26}" stroke-dasharray="${C.toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 ${cx} ${cx})"/></mask></defs>
    <circle class="ring-track" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke-width="${stroke}"/>
    ${seg.done ? `<circle class="halo" cx="${cx}" cy="${cx}" r="${r + stroke / 2 + 5}" fill="none" stroke-width="2.5"/>` : ''}
    <g mask="url(#ts-mask)"><g id="ts-segs" data-cx="${cx}" data-r="${r}" data-stroke="${stroke}">${seg.html}</g></g>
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
  if (t.mode === 'countdown' && t.waiting) {
    phase = 'Time’s up';
    note = 'Great work. Keep going for 10 more minutes, or finish and save.';
    main = `<button class="btn primary" data-action="extend">${icon('plus')}10 more minutes</button>`;
  } else if (t.waiting && t.phase === 'break') {
    phase = `Pomodoro ${t.phaseNo} done`;
    note = `Take a ${breakMinutes(t)}-minute ${isLongBreak(t) ? 'long ' : ''}break. Breaks don’t count as study time.`;
    main = `<button class="btn primary" data-action="resume">${icon('coffee')}Start break</button><button class="btn soft" data-action="skip-break">Skip break</button>`;
  } else if (t.waiting) {
    phase = 'Break over';
    note = `Ready for pomodoro ${t.phaseNo}?`;
    main = `<button class="btn primary" data-action="resume">${icon('play')}Start pomodoro ${t.phaseNo}</button>`;
  } else if (!t.runStart) {
    phase = 'Paused';
    main = `<button class="btn primary" data-action="resume">${icon('play')}Resume</button>`;
  } else {
    if (t.mode === 'countdown') phase = 'Countdown';
    else if (pomo) phase = t.phase === 'study' ? `Pomodoro ${t.phaseNo}` : isLongBreak(t) ? 'Long break' : 'Short break';
    else phase = 'Studying';
    main = t.phase === 'break'
      ? '<button class="btn soft" data-action="skip-break">End break early</button>'
      : `<button class="btn soft" data-action="pause">${icon('pause')}Pause</button>`;
  }
  const filled = t.phase === 'break' ? ((t.phaseNo - 1) % every) + 1 : (t.phaseNo - 1) % every;
  const nowIdx = t.phase === 'study' && t.runStart ? filled : -1;
  const dots = pomo ? `<div class="ts-dots" aria-label="${filled} of ${every} pomodoros in this round">${Array.from({ length: every }, (_, i) => `<i class="${i < filled ? 'on' : ''}${i === nowIdx ? ' now' : ''}"></i>`).join('')}</div>` : '';
  const motes = Array.from({ length: 14 }, (_, i) => {
    // Golden-ratio spacing spreads the motes evenly without clumping
    const x = (4 + ((i * 61.803) % 92)).toFixed(1);
    const d = (10 + ((i * 3.7) % 7)).toFixed(1);
    const dl = -(((i * 7.31) % 16)).toFixed(1);
    const sz = (1.8 + ((i * 1.3) % 2.4)).toFixed(1);
    return `<i style="--x:${x}%;--d:${d}s;--dl:${dl}s;--s:${sz}px"></i>`;
  }).join('');
  return `
    <div class="ts-motes" aria-hidden="true">${motes}</div>
    <div class="ts-top">
      <button class="icon-btn" data-action="timer-minimize" aria-label="Minimize timer">${icon('down')}</button>
      <button class="ts-course" data-action="switch-course" aria-label="Switch course">${courseIcon(c)}<span class="ts-name">${esc(c.name)}</span>${icon('swap')}</button>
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
      <button class="btn finish" data-action="finish">${icon('check')}Finish and save</button>
      <button class="btn ghost" data-action="discard">Discard session</button>
    </div>`;
}

function renderOrb() {
  const btn = $('#tab-start');
  const orb = $('.go-orb', btn);
  const t = state.timer;
  btn.classList.toggle('running', !!t);
  btn.classList.toggle('paused', !!t && !t.runStart && !t.waiting);
  btn.classList.toggle('waiting', !!t && !!t.waiting);
  if (t) {
    const c = courseOf(t.courseId);
    btn.style.setProperty('--c', c.color);
    btn.setAttribute('aria-label', `Open timer, ${c.name}`);
    if (!$('.orb-clock', orb)) {
      orb.innerHTML = `<svg class="orb-ring" viewBox="0 0 52 52" aria-hidden="true"><circle class="or-track" cx="26" cy="26" r="23"/><circle class="or-fill" cx="26" cy="26" r="23" pathLength="100" stroke-dasharray="0 100"/></svg><span class="orb-clock" data-live="clock"></span>`;
    }
    updateOrbRing();
  } else {
    btn.setAttribute('aria-label', 'Start a session');
    if (!$('.orb-play', orb)) {
      orb.innerHTML = `<svg class="orb-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 5.1c-1-.6-2.1.1-2.1 1.2v11.4c0 1.1 1.1 1.8 2.1 1.2l9.6-5.7c.9-.6.9-1.9 0-2.4z"/></svg>`;
    }
  }
}

// Ring on the launch button: a seconds sweep in free mode, the current block otherwise
function updateOrbRing() {
  const t = state.timer;
  const fill = $('#tab-start .or-fill');
  if (!t || !fill) return;
  const d = timerDisplay(t, Date.now());
  const p = t.mode === 'free' ? ((Math.floor(d.studied / 1000) % 60) + 1) / 60 : d.frac;
  fill.setAttribute('stroke-dasharray', `${(Math.min(1, p) * 100).toFixed(2)} 100`);
}

function renderTimer() {
  const sheet = $('#timer-sheet');
  const mini = $('#mini-timer');
  const t = state.timer;
  renderOrb();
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
  sheet.classList.toggle('is-paused', !t.runStart);
  sheet.classList.toggle('open', ui.timerOpen);
  sheet.setAttribute('aria-hidden', String(!ui.timerOpen));
  mini.hidden = ui.timerOpen || ui.tab === 'today';
  const label = t.waiting ? 'Ready' : !t.runStart ? 'Paused' : t.phase === 'break' ? 'Break' : '';
  mini.innerHTML = `${courseIcon(c)}<span class="mini-name">${esc(c.name)}</span><span class="mini-clock" data-live="clock"></span>${label ? `<span class="mini-state">${label}</span>` : ''}`;
  lockScroll();
  updateLive();
}

function updateLive() {
  const t = state.timer;
  if (!t) return;
  const now = Date.now();
  const d = timerDisplay(t, now);
  $$('[data-live="clock"]').forEach((e) => setClock(e, d.clock));
  updateOrbRing();
  const studied = $('[data-live="studied"]');
  if (studied) studied.textContent = `${fmtDur(d.studied / 1000)} studied this session`;
  if (!ui.timerOpen) return;
  const key = dateKey(t.sessionStart);
  const day = buildDayTotals().get(key) || emptyDay();
  const segs = $('#ts-segs');
  if (segs) segs.innerHTML = ringSegments(day, ringScale(key), Number(segs.dataset.cx), Number(segs.dataset.r), Number(segs.dataset.stroke), 'ts').html;
  const ticks = $$('#ts-ring .tick');
  if (ticks.length) {
    const lit = t.mode === 'free' ? (Math.floor(d.studied / 1000) % 60) + 1 : Math.round(d.frac * 60);
    ticks.forEach((el, i) => {
      el.classList.toggle('on', i < lit);
      el.classList.toggle('cur', i === lit - 1 && !!t.runStart);
    });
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
    <div class="field"><span>Focus</span>${starsHtml(s?.focus || 0)}</div>
    <div class="field"><span>What you did</span>${typeChipsHtml(s?.type || null)}</div>
    <label class="field"><span>Note</span><input class="note-input" id="f-note" enterkeyhint="done" maxlength="120" value="${esc(s?.note || '')}" placeholder="e.g. Série 7, exercises 3–5" autocomplete="off"></label>
    <div class="sheet-actions">
      <button class="btn primary" data-action="save-session">${s ? 'Save changes' : 'Add session'}</button>
      ${s ? `<button class="btn danger-ghost" data-action="delete-session">${icon('trash')}Delete session</button>` : ''}
      <button class="btn ghost" data-action="close-sheet">Cancel</button>
    </div>`);
}

function saveSession() {
  const sheet = $('#sheet');
  const cid = $('#f-course')?.value;
  const dv = $('#f-date').value;
  const tv = $('#f-time').value;
  if (!cid) return toast('Pick a course first.', 'info');
  if (!dv || !tv) return toast('Pick a date and a start time.', 'info');
  const [y, m, d] = dv.split('-').map(Number);
  const [hh, mm] = tv.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm).getTime();
  const box = $('#sheet .stepper[data-field="duration"]');
  const mins = Number(box.dataset.value);
  const existing = ui.editing ? state.sessions.find((x) => x.id === ui.editing) : null;
  const durSec = existing && mins === Number(box.dataset.initial) ? existing.duration : mins * 60;
  if (start + durSec * 1000 > Date.now() + 60000) return toast('That session would end in the future. Pick an earlier time.', 'info');
  const details = readDetails(sheet);
  if (existing) {
    const changed = existing.start !== start || existing.duration !== durSec;
    existing.courseId = cid;
    if (changed) {
      existing.start = start;
      existing.duration = durSec;
      existing.end = start + durSec * 1000;
    }
    Object.assign(existing, details);
  } else {
    state.sessions.push({ id: uid(), courseId: cid, start, end: start + durSec * 1000, duration: durSec, mode: 'manual', pomodoros: 0, manual: true, ...details });
  }
  ensureFirstDay();
  afterGoalChange();
  save();
  closeSheet();
  renderView();
  toast(existing ? 'Session saved' : 'Session added', 'check');
  checkCelebrations();
}

function openCourseSheet(id) {
  const c = id ? courseOf(id) : { name: '', color: COLORS.find((col) => !state.courses.some((x) => x.color === col)) || COLORS[0], icon: 'book' };
  const used = id ? state.sessions.some((s) => s.courseId === id) || state.timer?.courseId === id : false;
  ui.editing = id;
  ui.editColor = c.color;
  ui.editIcon = c.icon || 'book';
  let extra = '';
  if (id && used) extra = `<button class="btn ghost" data-action="archive-course">${c.archived ? 'Show it in the timer again' : 'Hide it from the timer'}</button>`;
  else if (id) extra = `<button class="btn danger-ghost" data-action="delete-course">${icon('trash')}Delete course</button>`;
  openSheet(`
    <div class="course-head" style="--c:${c.color}">
      <span class="cicon hero" id="course-preview">${icon(ui.editIcon)}</span>
      <h2>${id ? 'Edit course' : 'Add a course'}</h2>
    </div>
    <label class="field"><span>Name</span><input id="f-name" maxlength="24" value="${esc(c.name)}" placeholder="e.g. Discrete maths" autocomplete="off" enterkeyhint="done"></label>
    <div class="field"><span>Colour</span><div class="swatches">
      ${COLORS.map((col) => `<button class="swatch${col === c.color ? ' sel' : ''}" style="background:${col}" data-action="pick-color" data-color="${col}" aria-label="Colour ${col}"></button>`).join('')}
    </div></div>
    <div class="field"><span>Symbol</span><div class="icon-grid" style="--c:${c.color}">
      ${COURSE_ICONS.map((n) => `<button class="ipick${n === ui.editIcon ? ' sel' : ''}" data-action="pick-icon" data-icon="${n}" aria-label="${n}">${icon(n)}</button>`).join('')}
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
    <p class="fine" style="margin:0 auto">${when ? (dateKey(when) === todayKey() ? 'Unlocked today' : `Unlocked on ${fmtDayLong(dateKey(when))}`) : `Progress: ${Math.min(cur, target)} / ${target}`}</p>
    <div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">Close</button></div>
  </div>`);
}

function openSwitchSheet() {
  const t = state.timer;
  if (!t) return;
  openSheet(`
    <h2>Switch course</h2>
    <p class="fine">Your time so far is saved to ${esc(courseOf(t.courseId).name)}, and the timer keeps running.</p>
    <div class="list">${activeCourses().map((c) => `<button class="course-row" data-action="do-switch" data-id="${c.id}" style="--c:${c.color}">${courseIcon(c, 'tile')}<span class="name">${esc(c.name)}</span>${c.id === t.courseId ? icon('check', 'chk') : ''}</button>`).join('')}</div>
    <div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">Cancel</button></div>`);
}

function openWhatsNew(since = null) {
  const versions = CHANGELOG.filter((v) => !since || vcmp(v.v, since) > 0);
  const list = versions.length ? versions : CHANGELOG.slice(0, 1);
  const showVersions = since === null || list.length > 1;
  let i = 0;
  openSheet(`
    <div class="wn-head"><div class="wn-icon">${icon('gift')}</div><h2>What’s new</h2><p class="fine" style="margin:0 auto">StudyQuest ${APP_VERSION}</p></div>
    ${list.map((v) => `${showVersions ? `<div class="wn-ver">Version ${v.v}</div>` : ''}
      <div class="wn-list">${v.items.map((it) => `<div class="wn-item" style="--i:${i++}">${tile(it.icon, it.c)}<div><b>${it.t}</b><span>${it.d}</span></div></div>`).join('')}</div>`).join('')}
    <div class="sheet-actions" style="margin-top:22px"><button class="btn primary" data-action="close-sheet">Continue</button></div>`);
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
      toast('That file isn’t a StudyQuest backup.', 'info');
      return;
    }
    if (!confirm(`Replace everything in the app with this backup (${plural(data.sessions.length, 'session')})?`)) return;
    state = migrate(data);
    state.timer = null;
    state.lastSeenVersion = APP_VERSION;
    ui.timerOpen = false;
    ensureFirstDay();
    save();
    applyLook();
    renderAll();
    toast('Backup imported', 'check');
  });
}

function eraseAll() {
  if (!confirm('Erase all sessions, courses and settings? This can’t be undone.')) return;
  if (!confirm('Really erase everything? Export a backup first if you might want it back.')) return;
  state = defaultState();
  state.firstDay = todayKey();
  state.lastSeenVersion = APP_VERSION;
  ui.timerOpen = false;
  save();
  applyLook();
  renderAll();
  updateWakeLock();
  toast('All data erased', 'trash');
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
  $('#topbar .tb-title').textContent = TAB_TITLES[ui.tab];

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
  updateTopbar();
}

function renderTabbar() {
  const idx = { today: 0, stats: 1, history: 3, settings: 4 }[ui.tab];
  $('#tabbar').style.setProperty('--idx', idx);
  $$('#tabbar button').forEach((b) => b.classList.toggle('sel', b.dataset.tab === ui.tab));
}

function renderAll(opts) {
  renderView(opts);
  renderTabbar();
  renderTimer();
}

// iOS-style: the big title scrolls away and a compact bar takes over
let topbarQueued = false;
function updateTopbar() {
  const tb = $('#topbar');
  const y = window.scrollY;
  const lt = $('.large-title');
  tb.classList.toggle('show', y > 6);
  const limit = tb.offsetHeight || 60;
  tb.classList.toggle('titled', lt ? lt.getBoundingClientRect().bottom < limit : y > 40);
  if (lt) lt.style.transform = y < 0 ? `scale(${(1 + Math.min(0.1, -y / 600)).toFixed(4)})` : '';
}
function onScroll() {
  if (topbarQueued) return;
  topbarQueued = true;
  requestAnimationFrame(() => { topbarQueued = false; updateTopbar(); });
}

/* ---------------- Actions ---------------- */

function setByPath(obj, path, val) {
  const parts = path.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
  o[parts[parts.length - 1]] = val;
}

const HAPTIC_ACTIONS = new Set(['quick', 'quick-start', 'open-day', 'tab', 'pick-course', 'pick-mode', 'start', 'pause', 'resume', 'skip-break', 'finish', 'step', 'toggle',
  'select-day', 'period', 'celebrate-next', 'timer-open', 'timer-minimize', 'pick-color', 'badge', 'rate', 'pick-type', 'save-details',
  'set-accent', 'set-bg', 'set-preset', 'set-font', 'set-opt', 'do-switch', 'extend', 'snack-action', 'pick-icon']);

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
    const ic = $(`#tabbar [data-tab="${next}"] svg`);
    if (ic) { ic.classList.remove('pop'); void ic.getBoundingClientRect(); ic.classList.add('pop'); }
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
  'pick-mode'(el) {
    state.settings.lastMode = el.dataset.mode;
    save();
    moveSegmented(el);
    const scope = el.closest('#sheet') || el.closest('.start') || document;
    const detail = $('.mode-detail', scope);
    if (detail) detail.innerHTML = modeDetail(el.dataset.mode);
  },
  quick() {
    const b = $('#tab-start');
    b.classList.remove('tapped');
    void b.offsetWidth;
    b.classList.add('tapped');
    if (state.timer) { ui.timerOpen = true; renderTimer(); revealRing($('#timer-sheet svg.ring'), 200); return; }
    openQuickStart();
  },
  'quick-start'(el) {
    state.settings.lastCourse = el.dataset.id;
    if (ui.sheetOpen) closeSheet();
    startTimer(el);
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
  extend: extendCountdown,
  finish: finishTimer,
  discard: discardTimer,
  'switch-course': openSwitchSheet,
  'do-switch'(el) { switchCourse(el.dataset.id); },
  'celebrate-next': closeCelebration,

  rate(el) {
    const box = el.closest('.stars');
    const v = Number(el.dataset.v);
    const next = Number(box.dataset.v) === v ? 0 : v;
    box.dataset.v = next;
    $$('.star', box).forEach((s, i) => {
      s.classList.toggle('on', i < next);
      s.classList.remove('pop');
      if (i < next) { void s.offsetWidth; s.style.animationDelay = `${i * 40}ms`; s.classList.add('pop'); }
    });
  },
  'pick-type'(el) {
    const wasSel = el.classList.contains('sel');
    $$('.tchip', el.closest('.type-chips')).forEach((c) => c.classList.remove('sel'));
    if (!wasSel) el.classList.add('sel');
  },
  'save-details'() {
    const s = state.sessions.find((x) => x.id === ui.summaryId);
    const d = readDetails($('#celebrate'));
    if (s && (d.focus || d.type || d.note)) {
      Object.assign(s, d);
      save();
      renderView();
      checkCelebrations();
    }
    ui.summaryId = null;
    closeCelebration();
  },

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
    toast(v === 0 ? 'Today is a rest day' : `Today’s goal: ${fmtDur(v * 60)}`, v === 0 ? 'moon' : 'target');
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
  },

  appearance() { openSheet(appearanceHtml()); },
  'set-accent'(el) { state.settings.accent = el.dataset.id; save(); refreshAppearance(); },
  'set-bg'(el) { state.settings.background = el.dataset.id; save(); refreshAppearance(); },
  'set-font'(el) { state.settings.font = el.dataset.id; save(); refreshAppearance(); },
  'set-preset'(el) {
    const p = PRESETS.find((x) => x.id === el.dataset.id);
    if (!p) return;
    state.settings.accent = p.accent;
    state.settings.background = p.bg;
    save();
    refreshAppearance();
  },
  'set-opt'(el) {
    state.settings[el.dataset.key] = el.dataset.val;
    save();
    moveSegmented(el);
    applyLook();
    renderView();
    renderTimer();
  },

  'add-session'() { openSessionSheet(null); },
  'edit-session'(el) { openSessionSheet(el.dataset.id); },
  'save-session': saveSession,
  'delete-session'() {
    const idx = state.sessions.findIndex((s) => s.id === ui.editing);
    if (idx < 0) return;
    const today = todayKey();
    const flags = { goal: state.celebrated[today], week: state.weekCelebrated[mondayOf(today)] };
    const [removed] = state.sessions.splice(idx, 1);
    afterGoalChange();
    save();
    closeSheet();
    renderView();
    snackbar('Session deleted', {
      iconName: 'trash',
      onAction: () => {
        state.sessions.splice(idx, 0, removed);
        if (flags.goal) state.celebrated[today] = true;
        if (flags.week) state.weekCelebrated[mondayOf(today)] = true;
        save();
        renderView();
      },
    });
  },

  'add-course'() { openCourseSheet(null); },
  'edit-course'(el) { openCourseSheet(el.dataset.id); },
  'pick-color'(el) {
    ui.editColor = el.dataset.color;
    $$('#sheet .swatch').forEach((s) => s.classList.toggle('sel', s === el));
    $$('#sheet .course-head, #sheet .icon-grid').forEach((n) => n.style.setProperty('--c', ui.editColor));
  },
  'pick-icon'(el) {
    ui.editIcon = el.dataset.icon;
    $$('#sheet .ipick').forEach((b) => b.classList.toggle('sel', b === el));
    const prev = $('#course-preview');
    if (prev) {
      prev.innerHTML = icon(ui.editIcon);
      prev.classList.remove('pop');
      void prev.offsetWidth;
      prev.classList.add('pop');
    }
  },
  'save-course'() {
    const name = $('#f-name').value.trim();
    if (!name) return toast('Give the course a name.', 'info');
    if (ui.editing) {
      const c = state.courses.find((x) => x.id === ui.editing);
      if (c) { c.name = name; c.color = ui.editColor; c.icon = ui.editIcon; }
    } else {
      state.courses.push({ id: `c-${uid()}`, name, color: ui.editColor, icon: ui.editIcon });
    }
    save();
    closeSheet();
    renderAll();
    toast(ui.editing ? 'Course saved' : 'Course added', 'check');
  },
  'archive-course'() {
    const c = state.courses.find((x) => x.id === ui.editing);
    if (!c) return;
    c.archived = !c.archived;
    save();
    closeSheet();
    renderView();
    toast(c.archived ? `${c.name} is hidden from the timer` : `${c.name} is back in the timer`, 'check');
  },
  'delete-course'() {
    const idx = state.courses.findIndex((x) => x.id === ui.editing);
    if (idx < 0) return;
    const [removed] = state.courses.splice(idx, 1);
    save();
    closeSheet();
    renderView();
    snackbar(`${removed.name} deleted`, {
      iconName: 'trash',
      onAction: () => { state.courses.splice(idx, 0, removed); save(); renderView(); },
    });
  },

  'snack-action'() {
    const fn = ui.snackAction;
    clearTimeout(snackTimer);
    hideSnackbar();
    if (fn) fn();
  },
  'update-app'() { location.reload(); },
  'whats-new'() { openWhatsNew(null); },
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

/* Swipe down to close: bottom sheet and timer screen */
function enableSwipeDown(el, onClose) {
  let startY = 0, startX = 0, dy = 0, startT = 0, active = false, decided = false;
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || el.scrollTop > 0) return;
    if (e.target.closest('input, select, textarea, .heatmap-scroll, .chips, .presets, .stepper')) return;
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

/* ---------------- Clock tick ---------------- */

function tick() {
  applyLook();
  const today = todayKey();
  if (today !== ui.lastDay) {
    ui.lastDay = today;
    snapshotPastDays();
    save();
    if (!ui.sheetOpen) renderView();
    checkCelebrations();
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

function setupServiceWorker() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  let hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) showUpdateBanner();
    hadController = true;
  });
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const check = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(check, 30 * 60 * 1000);
  }).catch(() => {});
}

function init() {
  ensureFirstDay();
  const prevVersion = state.lastSeenVersion;
  const showNews = prevVersion !== APP_VERSION && (prevVersion !== null || loadedFromStorage);
  state.lastSeenVersion = APP_VERSION;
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
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.matches('input:not([type=date]):not([type=time])')) return;
    e.preventDefault();
    e.target.blur();
  });
  enableSwipeDown($('#sheet'), closeSheet);
  enableSwipeDown($('#timer-sheet'), () => { ui.timerOpen = false; renderTimer(); renderView(); });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') tick();
    updateWakeLock();
  });

  renderAll({ animate: true });
  if (state.timer && ui.timerOpen) revealRing($('#timer-sheet svg.ring'), 200);
  setInterval(tick, 1000);
  updateWakeLock();

  // Fade out the launch splash
  const splash = $('#splash');
  if (splash) {
    nextFrame().then(() => {
      splash.classList.add('hide');
      setTimeout(() => splash.remove(), 800);
    });
  }

  if (showNews) setTimeout(() => openWhatsNew(prevVersion), 900);
  const tryCelebrate = () => (ui.sheetOpen ? setTimeout(tryCelebrate, 800) : checkCelebrations());
  setTimeout(tryCelebrate, 1400);

  setupServiceWorker();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

init();
