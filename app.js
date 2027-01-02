'use strict';
/* Семеен бюджет — уеб приложение (PWA). Данните се пазят локално в IndexedDB. */

// ---------- Помощни ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

// Полетата за дата винаги показват ден.месец.година (вграденото поле следва езика на телефона, напр. 12/05/2026).
// Истинското поле остава отгоре (прозрачно), за да се отваря календарът на телефона.
const DOW = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
function dwUpd(inp) {
  const t = inp?.previousElementSibling;
  if (!t || !t.classList.contains('dtxt')) return;
  const v = inp.value;
  t.textContent = /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v.split('-').reverse().join('.')} · ${DOW[parseD(v).getDay()]}` : 'дд.мм.гггг';
  t.classList.toggle('empty', !v);
}
function enhanceDates(root = document) {
  for (const inp of root.querySelectorAll('input[type="date"]:not([data-dw])')) {
    inp.dataset.dw = '1';
    const w = document.createElement('span');
    w.className = 'dwrap' + (inp.classList.contains('grow') ? ' grow' : '');
    const t = document.createElement('span');
    t.className = 'input dtxt';
    t.setAttribute('aria-hidden', 'true');
    inp.parentNode.insertBefore(w, inp);
    w.append(t, inp);
    dwUpd(inp);
  }
}
new MutationObserver(() => enhanceDates()).observe(document.documentElement, { childList: true, subtree: true });
for (const ev of ['input', 'change']) document.addEventListener(ev, (e) => { if (e.target?.type === 'date') dwUpd(e.target); }, true);
document.addEventListener('click', (e) => { const inp = e.target?.closest?.('.dwrap')?.querySelector('input[type="date"]'); if (inp && e.target === inp) { try { inp.showPicker(); } catch { /* стар браузър — отваря се сам */ } } }, true);
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const parseAmt = (v) => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? round2(n) : NaN; };
const fmtInput = (n) => (n == null || n === '' ? '' : String(n).replace('.', ','));

const MONTHS = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
const MONTHS_S = ['яну', 'фев', 'мар', 'апр', 'май', 'юни', 'юли', 'авг', 'сеп', 'окт', 'ное', 'дек'];
const WEEKDAYS = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'];
const COLORS = ['#0f766e', '#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#ca8a04', '#65a30d', '#0891b2', '#475569', '#9333ea', '#0d9488'];
const EMOJIS = ['🛒', '💡', '🏠', '⛽', '🚗', '🚌', '💊', '🩺', '🧸', '👶', '🎓', '👕', '👟', '🎬', '🎮', '🍽️', '☕', '🍺', '🎁', '✈️', '🏖️', '🐶', '💇', '🏋️', '📱', '💻', '📚', '🔧', '🧹', '🧾', '📦', '💳', '💼', '🎉', '🧑‍💻', '🔑', '📈', '↩️', '💰', '🏦', '🛟', '🎯', '🌱', '❤️', '⭐', '🏥', '🚿', '🔥'];

// ---------- Линейни иконки (вграден SVG, без външни файлове) ----------
// Всяка иконка е 24×24 с линии; цветът идва от currentColor. Емоджи без съответствие се показва както е.
const ICONS = (() => {
  const p = (d) => `<path d="${d}"/>`, c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, rc = (x, y, w, h, r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  return {
    cart: p('M3 4h2l2.4 11h10.2l2-8H6.2') + c(9.5, 19.5, 1.5) + c(17, 19.5, 1.5),
    bulb: p('M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z'),
    home: p('M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5'),
    fuel: p('M4 20V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15M3 20h12M4 10h10M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3'),
    car: p('M5 17H3v-5l2.5-5h13l2.5 5v5h-2M9 17h6M3 12h18') + c(7, 17, 2) + c(17, 17, 2),
    bus: rc(4, 3, 16, 15) + p('M4 11h16M8 18v2.5M16 18v2.5M8 14.5h.01M16 14.5h.01'),
    pill: p('M10.5 4.5a4.95 4.95 0 0 1 7 7l-6 6a4.95 4.95 0 0 1-7-7zM7.5 7.5l7 7'),
    pulse: p('M3 12h4l2-5 3 10 2-5h7'),
    hospital: rc(4, 4, 16, 16, 3) + p('M12 8v8M8 12h8'),
    face: c(12, 12, 9) + p('M9 10h.01M15 10h.01M9.5 15a3.5 3.5 0 0 0 5 0'),
    baby: c(12, 13, 8) + p('M12 5a2 2 0 0 0 2-2M9.5 12h.01M14.5 12h.01M10 16a2.8 2.8 0 0 0 4 0'),
    school: p('M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6'),
    shirt: p('M8 3L3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z'),
    shoe: p('M3 17v-7l4-1 3 3 4 1 6 2a2 2 0 0 1 1 2v1H3zM3 20h18'),
    movie: rc(3, 5, 18, 14) + p('M3 9h18M7 5l2 4M12 5l2 4M17 5l2 4'),
    game: p('M6 8h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.5 1.6L15 13H9l-1.5 1.6A3 3 0 0 1 2 13v-1a4 4 0 0 1 4-4zM7 10.5v3M5.5 12h3M16 11h.01M18 13h.01'),
    food: p('M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2 0-3.5 2-3.5 6s1.5 5 3.5 5'),
    coffee: p('M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3'),
    beer: p('M6 5h10v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM16 8h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M9.5 9v8M12.5 9v8'),
    gift: rc(3, 8, 18, 4, 1) + p('M5 12v8h14v-8M12 8v12M12 8C11 5 7 4 7 6.5S10 8 12 8zm0 0c1-3 5-4 5-1.5S14 8 12 8z'),
    plane: p('M16 10h4a2 2 0 0 1 0 4h-4l-4 7H9l2-7H7l-2 2H2l2-4-2-4h3l2 2h4L9 3h3z'),
    sun: c(12, 12, 4) + p('M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'),
    paw: c(8, 6.5, 1.7) + c(16, 6.5, 1.7) + c(4.5, 11.5, 1.7) + c(19.5, 11.5, 1.7) + p('M12 12c-3 0-5 3.5-5 5.5S9 20.5 12 20.5s5-1 5-3S15 12 12 12z'),
    scissors: c(6, 6, 3) + c(6, 18, 3) + p('M8.6 8.6L20 20M8.6 15.4L20 4'),
    gym: p('M3 10v4M21 10v4M6 7v10M18 7v10M6 12h12'),
    phone: rc(7, 3, 10, 18) + p('M11 17.5h2'),
    laptop: rc(4, 5, 16, 11, 1.5) + p('M2 19.5h20'),
    book: p('M5 4h11a3 3 0 0 1 3 3v14H8a3 3 0 0 1-3-3zM5 18a3 3 0 0 1 3-3h11'),
    tool: p('M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z'),
    sparkle: p('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 3v4M17 5h4'),
    receipt: p('M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h4'),
    box: p('M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9'),
    card: rc(3, 5, 18, 14) + p('M3 10h18M7 15h3'),
    briefcase: rc(3, 7, 18, 13) + p('M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18'),
    party: p('M4 20l4-12 8 8zM14 4v2M19 9h2M17 6l2-2M12 8l1-1'),
    key: c(8, 15, 4) + p('M10.8 12.2L20 3M17 6l2 2M15 8l2 2'),
    trend: p('M3 17l6-6 4 4 8-8M15 7h6v6'),
    undo: p('M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3'),
    cash: rc(2, 6, 20, 12) + c(12, 12, 3) + p('M6 12h.01M18 12h.01'),
    bank: p('M3 21h18M4 10h16M12 3l9 5H3zM6 10v8M10 10v8M14 10v8M18 10v8'),
    buoy: c(12, 12, 9) + c(12, 12, 4) + p('M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6'),
    target: c(12, 12, 9) + c(12, 12, 5) + c(12, 12, 1),
    plant: p('M12 21v-9M12 12C12 7 8 4 3 4c0 5 4 8 9 8zM12 14c0-4 3-7 8-7 0 4-3 7-8 7'),
    heart: p('M19.5 12.6L12 20l-7.5-7.4A5 5 0 1 1 12 6a5 5 0 1 1 7.5 6.6z'),
    star: p('M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z'),
    drop: p('M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z'),
    fire: p('M12 21a7 7 0 0 0 7-7c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8a7 7 0 0 0 7 7z'),
    pig: p('M4 11.5a7 6 0 0 1 12.5-3.5H19l-.5 3 2 1v3.5h-2l-2 2v3h-3v-2h-4v2h-3v-3.5A6 6 0 0 1 4 11.5zM15.5 11h.01M9 8h3'),
    folder: p('M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'),
    scale: p('M12 4v16M8 20h8M5 8h14M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0z'),
    repeat: p('M4 12V9a3 3 0 0 1 3-3h13l-3-3M20 12v3a3 3 0 0 1-3 3H4l3 3'),
    coin: c(12, 12, 9) + p('M14.5 9.5A2.5 2 0 0 0 12 8c-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2a2.5 2 0 0 1-2.5-1.5M12 6.5V8M12 16v1.5'),
    bolt: p('M13 3L4 14h7l-1 7 9-11h-7z'),
    store: p('M3 9l1.5-5h15L21 9M3 9v1a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M3 9h18M5 12.5V20h14v-7.5M10 20v-4h4v4'),
    medal: c(12, 15, 5) + p('M8.5 11.5L6 3h4l2 5 2-5h4l-2.5 8.5'),
    ticket: p('M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4zM14 6v12'),
    help: c(12, 12, 9) + p('M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01'),
    wallet: p('M4 7a2 2 0 0 1 2-2h11v4M4 7v10a2 2 0 0 0 2 2h14V9H6a2 2 0 0 1-2-2zM16 14h.01'),
    chart: p('M4 20V10M10 20V4M16 20v-7M22 20H2')
  };
})();
const ICON_OF = {
  '🛒': 'cart', '🧺': 'cart', '💡': 'bulb', '🏠': 'home', '🏡': 'home', '⛽': 'fuel', '🚗': 'car', '🚙': 'car', '🚌': 'bus', '🚇': 'bus', '💊': 'pill', '🩺': 'pulse', '🏥': 'hospital',
  '🧸': 'face', '👧': 'face', '👦': 'face', '👶': 'baby', '🎓': 'school', '👕': 'shirt', '👗': 'shirt', '👟': 'shoe', '🎬': 'movie', '🎮': 'game', '🍽': 'food', '🍕': 'food', '🍔': 'food',
  '☕': 'coffee', '🍺': 'beer', '🍷': 'beer', '🎁': 'gift', '✈': 'plane', '🏖': 'sun', '🌴': 'sun', '🐶': 'paw', '🐱': 'paw', '💇': 'scissors', '🏋': 'gym', '📱': 'phone', '💻': 'laptop',
  '🧑‍💻': 'laptop', '📚': 'book', '📖': 'book', '🔧': 'tool', '🛠': 'tool', '🧹': 'sparkle', '🧾': 'receipt', '📦': 'box', '💳': 'card', '💼': 'briefcase', '🎉': 'party', '🔑': 'key',
  '📈': 'trend', '💹': 'trend', '↩': 'undo', '💰': 'wallet', '💵': 'cash', '💶': 'cash', '🏦': 'bank', '🛟': 'buoy', '🎯': 'target', '🌱': 'plant', '❤': 'heart', '⭐': 'star', '🚿': 'drop',
  '💧': 'drop', '🔥': 'fire', '🐷': 'pig', '🐖': 'pig', '🗂': 'folder', '⚖': 'scale', '🔁': 'repeat', '🪙': 'coin', '⚡': 'bolt', '🏪': 'store', '🥇': 'medal', '🥈': 'medal', '🎟': 'ticket',
  '❔': 'help', '📊': 'chart', '🏧': 'cash'
};
const iconKey = (e) => ICON_OF[String(e || '').replace(/️/g, '')];
const svgIcon = (k) => `<svg class="li" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
const icoStyle = () => S?.settings?.iconStyle || 'emoji';
// Иконка за вграждане в текст (чипове, лимити, мрежата с категории)
function ico(e, color) {
  const k = icoStyle() !== 'emoji' && iconKey(e);
  return k ? `<span class="lii" style="color:${esc(color || 'currentColor')}">${svgIcon(k)}</span>` : esc(e);
}

let fmtCache = null;
function money(n, sign = false) {
  if (!fmtCache || fmtCache.cur !== S.settings.currency) {
    fmtCache = { cur: S.settings.currency, f: new Intl.NumberFormat('bg-BG', { style: 'currency', currency: S.settings.currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }) };
  }
  const s = fmtCache.f.format(Math.abs(n || 0));
  if (!sign) return (n < 0 ? '−' : '') + s;
  return (n > 0 ? '+' : n < 0 ? '−' : '') + s;
}

// ---------- Съхранение ----------
const Store = {
  db: null,
  async open() {
    if (!('indexedDB' in window)) return;
    this.db = await new Promise((res, rej) => {
      const r = indexedDB.open('budget-app', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  },
  async get(key) {
    if (!this.db) { try { const v = localStorage.getItem('budget:' + key); return v ? JSON.parse(v) : null; } catch { return null; } }
    return new Promise((res, rej) => {
      const r = this.db.transaction('kv').objectStore('kv').get(key);
      r.onsuccess = () => res(r.result ?? null);
      r.onerror = () => rej(r.error);
    });
  },
  async set(key, val) {
    if (!this.db) { try { localStorage.setItem('budget:' + key, JSON.stringify(val)); } catch {} return; }
    return new Promise((res, rej) => {
      const tx = this.db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, key);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  }
};

function defaultData() {
  const c = (type, name, icon, color, extra = {}) => ({ id: uid(), type, name, icon, color, limit: null, expected: null, archived: false, ...extra });
  const exp = [
    c('expense', 'Храна', '🛒', '#65a30d'), c('expense', 'Сметки', '💡', '#ca8a04'), c('expense', 'Жилище', '🏠', '#0f766e'),
    c('expense', 'Транспорт и гориво', '⛽', '#2563eb'), c('expense', 'Здраве', '💊', '#dc2626'), c('expense', 'Деца', '🧸', '#db2777'),
    c('expense', 'Облекло', '👕', '#7c3aed'), c('expense', 'Развлечения', '🎬', '#9333ea'), c('expense', 'Ресторанти', '🍽️', '#ea580c'),
    c('expense', 'Подаръци', '🎁', '#0891b2'), c('expense', 'Други', '📦', '#475569')
  ];
  const inc = [
    c('income', 'Заплата', '💼', '#15803d'), c('income', 'Бонуси и премии', '🎉', '#65a30d'), c('income', 'Странична дейност', '🧑‍💻', '#0891b2'),
    c('income', 'Наем', '🔑', '#ca8a04'), c('income', 'Лихви и инвестиции', '📈', '#2563eb'), c('income', 'Помощи', '👶', '#db2777'),
    c('income', 'Подаръци', '🎁', '#7c3aed'), c('income', 'Възстановени суми', '↩️', '#0d9488'), c('income', 'Други', '💰', '#475569')
  ];
  const food = exp[0].id, fuel = exp[3].id;
  const rules = {};
  ['lidl', 'kaufland', 'billa', 'фантастико', 'fantastico', 't market', 'лидл', 'кауфланд', 'била'].forEach((m) => (rules[m] = food));
  ['shell', 'omv', 'lukoil', 'eko', 'petrol', 'шел', 'лукойл', 'еко', 'петрол'].forEach((m) => (rules[m] = fuel));
  return {
    version: 1,
    settings: { currency: 'EUR', monthStartDay: 1, theme: 'auto', homeMode: 'separate', reportMode: 'separate', lastBackup: null },
    categories: [...exp, ...inc],
    transactions: [],
    funds: [
      { id: uid(), name: 'Авариен фонд', kind: 'emergency', icon: '🛟', color: '#1d4ed8', target: null, targetMonths: 6, archived: false },
      { id: uid(), name: 'Инвестиции', kind: 'investment', icon: '📈', color: '#7c3aed', target: null, targetMonths: null, archived: false }
    ],
    fundOps: [],
    templates: [],
    rules,
    accounts: [
      { id: uid(), name: 'Банка', icon: '🏦', archived: false },
      { id: uid(), name: 'Кеш', icon: '💵', archived: false },
      { id: uid(), name: 'Ваучери', icon: '🎟️', archived: false }
    ],
    balances: {}, // { 'начало на периода (YYYY-MM-DD)': { accountId: сума } }
    expectedInc: [] // еднократни очаквани приходи { id, name, amount, categoryId, date }
  };
}

// ---------- Вход с парола (криптиране AES-GCM, ключ от PBKDF2) ----------
const Lock = {
  key: null, salt: null, iter: 310000, hiddenAt: 0,
  b64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); },
  unb64(s) { return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); },
  async derive(user, pass, salt, iter) {
    const raw = new TextEncoder().encode(user.trim().toLowerCase() + '\n' + pass);
    const base = await crypto.subtle.importKey('raw', raw, 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async encrypt(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, new TextEncoder().encode(JSON.stringify(obj)));
    return { enc: 1, kdf: { salt: this.b64(this.salt), iter: this.iter }, iv: this.b64(iv), ct: this.b64(ct) };
  },
  async decrypt(rec, key) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this.unb64(rec.iv) }, key, this.unb64(rec.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  },
  async encryptRaw(str) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, new TextEncoder().encode(str));
    return { iv: this.b64(iv), ct: this.b64(ct) };
  },
  async decryptRaw(o) {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this.unb64(o.iv) }, this.key, this.unb64(o.ct)));
  },
  // Проверява потребител и парола срещу записаните криптирани данни; връща ключа или null.
  async check(rec, user, pass) {
    try { const key = await this.derive(user, pass, this.unb64(rec.kdf.salt), rec.kdf.iter); const data = await this.decrypt(rec, key); return { key, data }; }
    catch { return null; }
  }
};

let S = null;
let saveTimer = null;
let saveChain = Promise.resolve();
function save() {
  dropMemo();
  if (S) S.updatedAt = Math.max(Date.now(), (S.updatedAt || 0) + 1);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 150);
  Sync.schedule();
}
function normalizeData(d) {
  const base = defaultData();
  return { ...base, ...d, settings: { ...base.settings, ...d.settings }, funds: d.funds || [], fundOps: d.fundOps || [], templates: d.templates || [], rules: d.rules || {} };
}

// ---------- Сливане на данните от две устройства ----------
// Тристранно сливане спрямо последно синхронизираната версия (base): каквото е променено само на едното
// устройство, се взима от него; новите записи от двете страни се пазят; изтритото на едното (и непроменено
// на другото) се маха. При промяна на едно и също поле и на двете — печели по-новото устройство.
// Без base (първо сливане след обновяването) — обединение: нищо не се губи, но изтрито може да се върне.
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
function deq(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => deq(x, b[i]));
  const ka = Object.keys(a).filter((k) => a[k] !== undefined), kb = Object.keys(b).filter((k) => b[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => deq(a[k], b[k]));
}
const idArr = (...xs) => xs.some((a) => Array.isArray(a) && a.length) && xs.every((a) => a == null || (Array.isArray(a) && a.every((x) => isObj(x) && x.id != null)));
function merge3(base, loc, rem, preferLoc) {
  if (deq(loc, rem)) return loc;
  if (base !== undefined && deq(loc, base)) return rem;
  if (base !== undefined && deq(rem, base)) return loc;
  if (loc === undefined) return rem; // изтрито тук, но променено там — пазим
  if (rem === undefined) return loc;
  if (idArr(base, loc, rem) && Array.isArray(loc) && Array.isArray(rem)) return mergeById(Array.isArray(base) ? base : [], loc, rem, preferLoc);
  if (isObj(loc) && isObj(rem)) {
    const out = {}, b = isObj(base) ? base : {};
    for (const k of new Set([...Object.keys(loc), ...Object.keys(rem)])) {
      const v = merge3(b[k], loc[k], rem[k], preferLoc);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return preferLoc ? loc : rem;
}
function mergeById(base, loc, rem, preferLoc) {
  const B = new Map(base.map((x) => [x.id, x])), L = new Map(loc.map((x) => [x.id, x])), R = new Map(rem.map((x) => [x.id, x]));
  const one = (id) => merge3(B.get(id), L.get(id), R.get(id), preferLoc);
  // новите от другото устройство влизат след записа, след който са били там (за да се пази подредбата)
  const after = new Map(); let anchor = null;
  for (const r of rem) {
    if (L.has(r.id)) { anchor = r.id; continue; }
    const v = one(r.id);
    if (v === undefined) continue;
    if (!after.has(anchor)) after.set(anchor, []);
    after.get(anchor).push(v);
  }
  const out = [...(after.get(null) || [])];
  for (const l of loc) {
    const v = one(l.id);
    if (v !== undefined) out.push(v);
    out.push(...(after.get(l.id) || []));
  }
  return out;
}
function mergeData(base, loc, rem) {
  const preferLoc = (loc.updatedAt || 0) >= (rem.updatedAt || 0);
  const out = merge3(base == null ? undefined : base, loc, rem, preferLoc);
  out.updatedAt = Math.max(loc.updatedAt || 0, rem.updatedAt || 0);
  return out;
}

// ---------- Синхронизация през GitHub Gist (само криптирани данни) ----------
const GIST_FILE = 'budget-data.json';
const Sync = {
  cfg: null, token: null, busy: false, again: false, status: '', lastOk: 0, timer: null,
  base: null, // последната версия, която е и тук, и в GitHub (за сливането)
  async setBase(obj) {
    this.base = obj ? JSON.parse(JSON.stringify(obj)) : null;
    try { await Store.set('syncbase', this.base && Lock.key ? await Lock.encrypt(this.base) : null); } catch {}
  },
  get on() { return !!(Lock.key && this.token && this.cfg?.gistId); },
  get dirty() { return (S?.updatedAt || 0) > (this.cfg?.baseTs || 0); },
  async api(path, opts = {}) {
    let r;
    try {
      r = await fetch('https://api.github.com' + path, { ...opts, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + this.token, ...(opts.body ? { 'Content-Type': 'application/json' } : {}) } });
    } catch { throw new Error('Няма връзка с GitHub'); }
    if (r.status === 401) throw new Error('Токенът е невалиден или е изтекъл');
    if (r.status === 403 || r.status === 404) throw new Error('Токенът няма права за Gist (отметка „gist“)');
    if (!r.ok) throw new Error('GitHub отговори с грешка ' + r.status);
    return r.json();
  },
  async readGist(id) {
    const g = await this.api('/gists/' + id);
    const f = g.files?.[GIST_FILE];
    if (!f) throw new Error('Липсва файлът с данни в GitHub');
    const text = f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content;
    return JSON.parse(text);
  },
  async findGist() {
    for (let page = 1; page <= 5; page++) {
      const list = await this.api(`/gists?per_page=100&page=${page}`);
      const g = list.find((x) => x.files && x.files[GIST_FILE]);
      if (g) return g.id;
      if (list.length < 100) break;
    }
    return null;
  },
  async record() { return { ...(await Lock.encrypt(S)), ts: S.updatedAt || 0 }; },
  async saveCfg() {
    if (!this.cfg || !Lock.key) return;
    await Store.set('sync', { gistId: this.cfg.gistId, baseTs: this.cfg.baseTs || 0, last: this.lastOk || 0, tok: await Lock.encryptRaw(this.token) });
  },
  async load() {
    const c = await Store.get('sync').catch(() => null);
    if (!c || !Lock.key) return;
    try { this.token = await Lock.decryptRaw(c.tok); this.cfg = { gistId: c.gistId, baseTs: c.baseTs || 0 }; this.lastOk = c.last || 0; }
    catch { this.cfg = null; this.token = null; }
    try { const b = await Store.get('syncbase'); this.base = b ? await Lock.decrypt(b, Lock.key) : null; } catch { this.base = null; }
  },
  // Веднъж на ден (при отваряне или връщане в приложението): пълна проверка и качване/сваляне на промените.
  async daily() {
    if (!this.on || Date.now() - (this.lastOk || 0) < 20 * 3600000) return false;
    const before = this.lastOk;
    await this.pull();
    if (this.dirty) await this.push();
    if (this.lastOk > before && !this.status) toast('🔄 Ежедневна синхронизация ✓');
    return true;
  },
  lastText() {
    if (!this.lastOk) return 'още няма';
    const d = new Date(this.lastOk), t = d.toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' });
    const k = ymd(d);
    return k === today() ? `днес в ${t}` : k === addDays(today(), -1) ? `вчера в ${t}` : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} в ${t}`;
  },
  async disconnect() { this.cfg = null; this.token = null; this.status = ''; clearTimeout(this.timer); await Store.set('sync', null); await this.setBase(null); },
  schedule() {
    if (!this.on) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.push(), 2500);
  },
  setStatus(s) { this.status = s; if (s === '') { this.lastOk = Date.now(); this.saveCfg().catch(() => {}); } if (location.hash.startsWith('#/settings') && !F) render(); },
  async pull(manual) {
    if (!this.on) return;
    if (this.busy) { this.again = true; return; }
    if (F && !manual) return; // докато е отворен формуляр, не пипаме данните — следващата проверка е след 2 мин.
    this.busy = true;
    try {
      const rec = await this.readGist(this.cfg.gistId);
      if ((rec.ts || 0) > (this.cfg.baseTs || 0)) {
        let data;
        try { data = await Lock.decrypt(rec, Lock.key); }
        catch { throw new Error('Данните в GitHub са с друга парола. Прекъсни и свържи синхронизацията отново.'); }
        if (this.dirty && (S.updatedAt || 0) === (rec.ts || 0)) {
          // Това е нашето последно качване (потвърждението не е стигнало, напр. приложението е затворено) — нищо ново.
          this.cfg.baseTs = rec.ts;
          await this.setBase(data);
        } else if (this.dirty) {
          // Променяно и тук, и на другото устройство — сливаме.
          closeSheet();
          S = normalizeData(mergeData(this.base, S, data));
          this.cfg.baseTs = rec.ts;
          await this.setBase(data);
          S.updatedAt = Math.max(Date.now(), rec.ts + 1); // обединеното се качва веднага след това
          dropMemo(); await flushSave(); applyTheme(); render();
          toast('🔄 Промените от двете устройства са обединени');
        } else {
          closeSheet();
          S = normalizeData(data); this.cfg.baseTs = rec.ts;
          await this.setBase(data);
          dropMemo(); await flushSave(); applyTheme(); render();
          if (!manual) toast('Данните са обновени от другото устройство');
        }
      }
      await this.saveCfg();
      this.setStatus('');
      if (manual) toast('Синхронизирано ✓');
    } catch (e) { this.setStatus(e.message); if (manual) toast(e.message); }
    finally { this.busy = false; }
    if (this.again || this.dirty) { this.again = false; if (this.dirty) this.push(); }
  },
  async push() {
    if (!this.on || !this.dirty) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    let needPull = false;
    try {
      const remote = await this.readGist(this.cfg.gistId);
      if ((remote.ts || 0) > (this.cfg.baseTs || 0)) needPull = true;
      else {
        const snap = JSON.parse(JSON.stringify(S));
        const rec = { ...(await Lock.encrypt(snap)), ts: snap.updatedAt || 0 };
        await this.api('/gists/' + this.cfg.gistId, { method: 'PATCH', body: JSON.stringify({ files: { [GIST_FILE]: { content: JSON.stringify(rec) } } }) });
        this.cfg.baseTs = rec.ts;
        await this.saveCfg();
        await this.setBase(snap);
        this.setStatus('');
      }
    } catch (e) { this.setStatus(e.message); }
    finally { this.busy = false; }
    if (needPull) return this.pull();
    if (this.again) { this.again = false; if (this.dirty) this.push(); }
  }
};
function flushSave() {
  clearTimeout(saveTimer); saveTimer = null;
  if (!S) return saveChain;
  saveChain = saveChain
    .then(async () => Store.set('data', Lock.key ? await Lock.encrypt(S) : S))
    .catch((e) => toast('Грешка при запис: ' + e.message));
  return saveChain;
}

// ---------- Справки ----------
// Бърз кеш: категории/фондове по id, записи по месец и готови сметки за период.
// Изчиства се при всеки запис (save) и при всяко рисуване (render), а и когато S бъде заменено.
let memo = null;
function M() {
  if (memo && memo.S === S) return memo;
  const byMonth = new Map();
  for (const t of S.transactions) { const k = t.date.slice(0, 7); let a = byMonth.get(k); if (!a) byMonth.set(k, (a = [])); a.push(t); }
  memo = { S, sum: new Map(), cat: new Map(S.categories.map((c) => [c.id, c])), fund: new Map(S.funds.map((f) => [f.id, f])), byMonth };
  return memo;
}
const dropMemo = () => { memo = null; };
const cat = (id) => M().cat.get(id) || S.categories.find((c) => c.id === id);
const fund = (id) => M().fund.get(id) || S.funds.find((f) => f.id === id);
// Записите, които може да попадат в периода r (по календарни месеци; за дълги периоди — всички)
function txIn(r) {
  if (r.start < '1900' || r.end > '9000' || parseD(r.end) - parseD(r.start) > 400 * 86400000) return S.transactions;
  const out = [], bm = M().byMonth, d = parseD(r.start); d.setDate(1);
  const last = addDays(r.end, -1).slice(0, 7);
  for (let k = ymd(d).slice(0, 7); k <= last; d.setMonth(d.getMonth() + 1), k = ymd(d).slice(0, 7)) { const a = bm.get(k); if (a) out.push(...a); }
  return out;
}
const catsOf = (type, withArchived = false) => S.categories.filter((c) => c.type === type && (withArchived || !c.archived));
const topCats = (type, withArchived = false) => catsOf(type, withArchived).filter((c) => !c.parentId);
const subsOf = (id, withArchived = false) => S.categories.filter((c) => c.parentId === id && (withArchived || !c.archived));
const topId = (id) => cat(id)?.parentId || id;
const catName = (id) => { const c = cat(id); if (!c) return '?'; const p = c.parentId && cat(c.parentId); return p ? `${p.name} › ${c.name}` : c.name; };
const topFunds = (withArchived = false) => S.funds.filter((f) => !f.parentId && (withArchived || !f.archived));
const subFundsOf = (id, withArchived = false) => S.funds.filter((f) => f.parentId === id && (withArchived || !f.archived));
const fundName = (id) => { const f = fund(id); if (!f) return '?'; const p = f.parentId && fund(f.parentId); return p ? `${p.name} › ${f.name}` : f.name; };
function orderedFunds(withArchived = false) {
  const out = [];
  for (const t of topFunds(withArchived)) { out.push(t); out.push(...subFundsOf(t.id, withArchived)); }
  return out;
}
const fundFlow = (s, f) => round2((s.byFund[f.id] || 0) + subFundsOf(f.id, true).reduce((a, c) => a + (s.byFund[c.id] || 0), 0));
const inCat = (catId, filterId) => catId === filterId || cat(catId)?.parentId === filterId;
// Категории подредени: основна, след нея подкатегориите ѝ
function orderedCats(type, withArchived = false) {
  const out = [];
  for (const t of topCats(type, withArchived)) { out.push(t); out.push(...subsOf(t.id, withArchived)); }
  return out;
}
const parts = (t) => (t.splits && t.splits.length ? t.splits : [{ categoryId: t.categoryId, amount: t.amount }]);
const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.ts || 0) - (a.ts || 0));
const byDateAsc = (a, b) => -byDateDesc(a, b);

function periodRange(offset = 0) {
  const d = S.settings.monthStartDay || 1;
  const t = new Date();
  let m = t.getMonth();
  if (t.getDate() < d) m -= 1;
  const start = new Date(t.getFullYear(), m + offset, d);
  const end = new Date(t.getFullYear(), m + offset + 1, d);
  const last = new Date(end); last.setDate(last.getDate() - 1);
  let label, short;
  if (d === 1) {
    label = `${MONTHS[start.getMonth()]} ${start.getFullYear()}`;
    short = MONTHS_S[start.getMonth()];
  } else {
    label = `${start.getDate()} ${MONTHS_S[start.getMonth()]} – ${last.getDate()} ${MONTHS_S[last.getMonth()]} ${last.getFullYear()}`;
    short = MONTHS_S[last.getMonth()];
  }
  return { start: ymd(start), end: ymd(end), label, short, offset };
}
const inR = (date, r) => date >= r.start && date < r.end;

// Повтаряща се сметка с дата след днес: вижда се като предстояща, но става разход чак в деня на плащане.
const isPlanned = (t) => !!t.recurringId && t.type === 'expense' && t.date > today();
const planLine = (s) => (s.planned > 0 ? `<div class="delta soon">⏳ предстоящи сметки ${money(s.planned)} — не са включени</div>` : '');
function summary(r) {
  const key = r.start + '|' + r.end + '|' + today(), cache = M().sum;
  if (!cache.has(key)) cache.set(key, calcSummary(r));
  return cache.get(key);
}
function calcSummary(r) {
  let income = 0, expense = 0, deposits = 0, withdrawals = 0, planned = 0;
  const byCat = {}, byTop = {}, byFund = {};
  for (const t of txIn(r)) {
    if (!inR(t.date, r)) continue;
    if (isPlanned(t)) { planned += t.amount; continue; }
    if (t.type === 'income') income += t.amount; else expense += t.amount;
    for (const p of parts(t)) {
      byCat[p.categoryId] = (byCat[p.categoryId] || 0) + p.amount;
      const linked = t.type === 'expense' && cat(p.categoryId)?.fundId;
      if (linked) byFund[linked] = (byFund[linked] || 0) + p.amount; // разход, който пълни фонд (само за показване)
      const tp = topId(p.categoryId);
      byTop[tp] = (byTop[tp] || 0) + p.amount;
    }
  }
  for (const o of S.fundOps) {
    if (!inR(o.date, r) || o.type === 'value' || o.type === 'opening') continue;
    if (o.type === 'deposit') { deposits += o.amount; byFund[o.fundId] = (byFund[o.fundId] || 0) + o.amount; }
    else { withdrawals += o.amount; byFund[o.fundId] = (byFund[o.fundId] || 0) - o.amount; }
  }
  const savings = round2(deposits - withdrawals);
  income = round2(income); expense = round2(expense);
  return { income, expense, deposits: round2(deposits), withdrawals: round2(withdrawals), savings, free: round2(income - expense - savings), planned: round2(planned), byCat, byTop, byFund };
}

function avgMonthlyExpense(n = 6) {
  const vals = [];
  for (let i = 1; i <= n; i++) { const e = summary(periodRange(UI.offsetBase - i)).expense; if (e > 0) vals.push(e); }
  if (!vals.length) return summary(periodRange(0)).expense;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

// ---------- Монети и цени на благородните метали ----------
const OZ = 31.1034768; // грама в тройунция
const METALS = { XAG: 'Сребро', XAU: 'Злато' };
// Готов списък: [id, име, метал, тегло в грамове, проба, коефициент на продажната цена спрямо метала]
// Коефициентът е средната продажна цена в igold и Limar, разделена на стойността на среброто (38,80 €/oz) към PREMIUM_DATE.
const PREMIUM_DATE = '29.12.2026';
const COIN_CATALOG = [
  ['ag-maple', 'Maple Leaf 1 oz (Канада)', 'XAG', 31.11, 0.9999, 1.356],
  ['ag-britannia', 'Britannia 1 oz (Великобритания)', 'XAG', 31.21, 0.999, 1.339],
  ['ag-phil', 'Philharmoniker 1 oz (Австрия)', 'XAG', 31.103, 0.999, 1.331],
  ['ag-eagle', 'American Eagle 1 oz (САЩ)', 'XAG', 31.103, 0.999, 1.428],
  ['ag-kruger', 'Krugerrand 1 oz (ЮАР)', 'XAG', 31.103, 0.999, 1.335],
  ['ag-kangaroo', 'Kangaroo 1 oz (Австралия)', 'XAG', 31.135, 0.9999, 1.329],
  ['ag-kookaburra', 'Kookaburra 1 oz (Австралия)', 'XAG', 31.135, 0.9999],
  ['ag-lunar', 'Lunar 1 oz (Perth Mint)', 'XAG', 31.135, 0.9999],
  ['ag-libertad', 'Libertad 1 oz (Мексико)', 'XAG', 31.103, 0.999],
  ['ag-panda', 'Panda 30 g (Китай)', 'XAG', 30, 0.999],
  ['ag-noah', 'Arche Noah 1 oz (Германия)', 'XAG', 31.103, 0.999],
  ['ag-generic-oz', 'Сребърна монета 1 oz, проба 999', 'XAG', 31.1035, 0.999],
  ['ag-bar-100', 'Сребърно кюлче 100 g', 'XAG', 100, 0.999],
  ['ag-bar-250', 'Сребърно кюлче 250 g', 'XAG', 250, 0.999],
  ['ag-bar-1000', 'Сребърно кюлче 1 kg', 'XAG', 1000, 0.999],
  ['au-kruger', 'Krugerrand 1 oz (ЮАР)', 'XAU', 33.93, 0.9167],
  ['au-kruger-10', 'Krugerrand 1/10 oz (ЮАР)', 'XAU', 3.393, 0.9167],
  ['au-maple', 'Maple Leaf 1 oz (Канада)', 'XAU', 31.11, 0.9999],
  ['au-phil', 'Philharmoniker 1 oz (Австрия)', 'XAU', 31.103, 0.9999],
  ['au-phil-4', 'Philharmoniker 1/4 oz (Австрия)', 'XAU', 7.776, 0.9999],
  ['au-phil-10', 'Philharmoniker 1/10 oz (Австрия)', 'XAU', 3.11, 0.9999],
  ['au-britannia', 'Britannia 1 oz (Великобритания)', 'XAU', 31.1, 0.9999],
  ['au-eagle', 'American Eagle 1 oz (САЩ)', 'XAU', 33.93, 0.9167],
  ['au-buffalo', 'Buffalo 1 oz (САЩ)', 'XAU', 31.108, 0.9999],
  ['au-kangaroo', 'Kangaroo 1 oz (Австралия)', 'XAU', 31.11, 0.9999],
  ['au-sovereign', 'Sovereign (Великобритания)', 'XAU', 7.988, 0.9167],
  ['au-ducat-4', '4 дуката (Австрия)', 'XAU', 13.964, 0.986],
  ['au-ducat-1', '1 дукат (Австрия)', 'XAU', 3.491, 0.986],
  ['au-corona-100', '100 корони (Австрия)', 'XAU', 33.875, 0.9],
  ['au-napoleon', '20 франка „Наполеон“ (Франция)', 'XAU', 6.452, 0.9],
  ['au-vreneli', '20 франка „Vreneli“ (Швейцария)', 'XAU', 6.452, 0.9],
  ['au-pesos-50', '50 песос (Мексико)', 'XAU', 41.666, 0.9],
  ['au-bar-1', 'Златно кюлче 1 g', 'XAU', 1, 0.9999],
  ['au-bar-5', 'Златно кюлче 5 g', 'XAU', 5, 0.9999],
  ['au-bar-10', 'Златно кюлче 10 g', 'XAU', 10, 0.9999],
  ['au-bar-20', 'Златно кюлче 20 g', 'XAU', 20, 0.9999],
  ['au-bar-oz', 'Златно кюлче 1 oz', 'XAU', 31.1035, 0.9999],
  ['au-bar-50', 'Златно кюлче 50 g', 'XAU', 50, 0.9999],
  ['au-bar-100', 'Златно кюлче 100 g', 'XAU', 100, 0.9999]
].map(([id, name, metal, weight, fineness, premium]) => ({ id, name, metal, weight, fineness, premium: premium || 1, builtin: true }));
const coinTypes = () => [...COIN_CATALOG, ...(S.coinTypes || [])];
const coinType = (id) => coinTypes().find((c) => c.id === id);
const fineGrams = (t) => (t ? t.weight * t.fineness : 0);
// Стойност на една монета при цена p за тройунция: метал × коефициент на продажната цена
const coinPrice = (t, p) => (fineGrams(t) / OZ) * p * (t?.premium || 1);
const fundCoins = (f) => (S.coins || []).filter((h) => h.fundId === f.id);

// Цени: пазят се само на устройството (не се синхронизират), с по една стойност за всеки ден.
const Metal = {
  data: { XAG: null, XAU: null, cur: null, ts: 0, days: {} }, busy: false, error: '', timer: null,
  async load() { const d = await Store.get('metal').catch(() => null); if (d) this.data = { days: {}, ...d }; },
  // Цена за тройунция във валутата на бюджета; before = 'YYYY-MM-DD' → последната известна цена преди тази дата.
  price(metal, before) {
    const cur = S.settings.currency || 'EUR';
    if (before && before <= today()) {
      const keys = Object.keys(this.data.days).filter((k) => k < before && this.data.days[k].cur === cur && this.data.days[k][metal]).sort();
      if (keys.length) return this.data.days[keys[keys.length - 1]][metal];
    }
    return this.data.cur === cur ? this.data[metal] : null;
  },
  async refresh(force) {
    if (this.busy || !((S.coins || []).length || (S.inv?.assets || []).some((a) => a.kind === 'metal' && !a.archived))) return;
    if (!force && Date.now() - this.data.ts < 4 * 60000) return;
    this.busy = true;
    const cur = S.settings.currency || 'EUR';
    try {
      const get = async (m) => {
        const r = await fetch(`https://api.gold-api.com/price/${m}/${cur}`, { cache: 'no-store' });
        if (!r.ok) throw new Error('услугата за цени отговори ' + r.status);
        const j = await r.json();
        if (!(j.price > 0)) throw new Error('невалидна цена');
        return j.price;
      };
      const [ag, au] = await Promise.all([get('XAG'), get('XAU')]);
      this.data.XAG = ag; this.data.XAU = au; this.data.cur = cur; this.data.ts = Date.now();
      this.data.days[today()] = { XAG: ag, XAU: au, cur };
      this.error = '';
      await Store.set('metal', this.data);
    } catch (e) { this.error = e.message || 'няма връзка'; }
    finally { this.busy = false; }
    if (!F) render();
  }
};
// Стойност на монетите във фонда (без подфондовете); before = дата → към тази дата. null, ако няма монети или цена.
function coinsValue(f, before) {
  const hs = fundCoins(f).filter((h) => !before || (h.date || '') < before);
  if (!fundCoins(f).length) return null;
  let v = 0;
  for (const h of hs) {
    const t = coinType(h.typeId); if (!t) continue;
    const p = Metal.price(t.metal, before); if (!p) return null;
    v += coinPrice(t, p) * h.count;
  }
  return round2(v);
}

// Фонд, свързан с модул Инвестиции (f.inv): стойността е сборът на позициите по текущите цени. null, ако не е свързан или няма позиции.
const FUND_INV = { sec: ['ETF и акции', ['etf', 'stock']], secx: ['ETF, акции и крипто', ['etf', 'stock', 'crypto']] };
function fundInvTotals(f) {
  const kinds = FUND_INV[f.inv]?.[1];
  if (!kinds || !INV().assets.some((a) => !a.archived && kinds.includes(a.kind) && INV().trades.some((t) => t.assetId === a.id))) return null;
  return invTotals((a) => kinds.includes(a.kind));
}
// at = дата → към началото на този месец (запомнена стойност f.snap); бъдеща дата или без дата → сега
function fundInvValue(f, at) {
  const t = fundInvTotals(f); if (!t) return null;
  if (at && at <= today()) return f.snap?.[at] ?? null;
  return round2(t.value);
}
// Веднъж в началото на месеца запомня стойността на свързаните фондове, за да излиза началното салдо в Таблицата
function snapFundInv() {
  const k = periodRange(0).start; let ch = false;
  if (today() > addDays(k, 6)) return;
  for (const f of S.funds) {
    if (!f.inv || f.snap?.[k] != null) continue;
    const t = fundInvTotals(f); if (!t || t.noPrice) continue;
    f.snap = { ...f.snap, [k]: round2(t.value) }; ch = true;
  }
  if (ch) save();
}
// Еднократно: инвестиционен фонд, чието име стои в бележките на сделките (напр. брокерът), се свързва с Инвестиции
function migrateFundInv() {
  S.migr = S.migr || {};
  if (S.migr.fundInv || !INV().trades.length) return false;
  S.migr.fundInv = true;
  const sec = INV().assets.filter((a) => !a.archived && FUND_INV.secx[1].includes(a.kind));
  const hit = S.funds.filter((f) => f.kind === 'investment' && !f.archived && !f.inv && f.name.trim().length >= 3 && !fundCoins(f).length && !subFundsOf(f.id, true).length
    && sec.some((a) => INV().trades.some((t) => t.assetId === a.id && (t.note || '').toLowerCase().includes(f.name.trim().toLowerCase()))));
  if (hit.length === 1) hit[0].inv = sec.some((a) => a.kind === 'crypto') ? 'secx' : 'sec';
  return true;
}

// Всички движения на фонда (без подфондовете): операциите му + разходите в категории, свързани с него (напр. „Касичка“).
function fundEvents(f) {
  const ev = S.fundOps.filter((o) => o.fundId === f.id).map((o) => ({ ...o }));
  for (const t of S.transactions) {
    if (t.type !== 'expense' || isPlanned(t)) continue;
    for (const p of parts(t)) {
      if (p.amount && cat(p.categoryId)?.fundId === f.id) ev.push({ id: t.id, tx: true, fundId: f.id, type: 'deposit', amount: p.amount, date: t.date, ts: t.ts || 0, note: [catName(p.categoryId), t.merchant || t.note].filter(Boolean).join(' · ') });
    }
  }
  return ev.sort(byDateAsc);
}
// Стойност на фонда (с подфондовете) само по движенията, за които pred(движение) е вярно.
function fundValue(f, pred = () => true, at = null) {
  let contributed = 0, value = null;
  for (const o of fundEvents(f)) {
    if (!pred(o)) continue;
    if (o.type === 'deposit' || o.type === 'opening') { contributed += o.amount; if (value !== null) value += o.amount; }
    else if (o.type === 'withdraw') { contributed -= o.amount; if (value !== null) value -= o.amount; }
    else if (o.type === 'value') value = o.amount;
  }
  let v = value === null ? contributed : value;
  const cv = coinsValue(f, at); // фонд с монети: стойността е по цената на метала
  if (cv !== null) v = cv;
  const iv = fundInvValue(f, at);
  if (iv !== null) v = iv;
  for (const c of subFundsOf(f.id, true)) v += fundValue(c, pred, at);
  return round2(v);
}
// За периода: начално салдо, добавка (вноски − тегления) и наличност в края.
function fundMonth(f, r) {
  const start = fundValue(f, (o) => o.date < r.start || (o.type === 'opening' && o.date < r.end), r.start);
  const end = fundValue(f, (o) => o.date < r.end, r.end);
  let add = 0;
  for (const x of [f, ...subFundsOf(f.id, true)]) for (const o of fundEvents(x)) {
    if (!inR(o.date, r)) continue;
    if (o.type === 'deposit') add += o.amount; else if (o.type === 'withdraw') add -= o.amount;
  }
  return { start, add: round2(add), end };
}

function fundStats(f) {
  const ops = fundEvents(f);
  let contributed = 0, value = null;
  for (const o of ops) {
    if (o.type === 'deposit' || o.type === 'opening') { contributed += o.amount; if (value !== null) value += o.amount; }
    else if (o.type === 'withdraw') { contributed -= o.amount; if (value !== null) value -= o.amount; }
    else if (o.type === 'value') value = o.amount;
  }
  let current = value === null ? contributed : value;
  let hasValue = value !== null;
  const cv = coinsValue(f);
  if (cv !== null) { current = cv; hasValue = true; }
  const iv = fundInvValue(f);
  if (iv !== null) { current = iv; hasValue = true; }
  const allOps = [...ops];
  for (const c of subFundsOf(f.id, true)) {
    const cs = fundStats(c);
    contributed += cs.contributed; current += cs.current; hasValue = hasValue || cs.hasValue; allOps.push(...cs.ops);
  }
  contributed = round2(contributed); current = round2(current);
  let target = null;
  if (f.target) target = f.target;
  else if (f.kind === 'emergency' && f.targetMonths) target = round2(f.targetMonths * avgMonthlyExpense());
  return { contributed, current, gain: round2(current - contributed), target, hasValue, ops: allOps };
}

// ---------- Повтарящи се сметки ----------
// S.recurring = [{ id, name, categoryId, amount|null }]; S.recurringLast = началото на последния месец, за който са създадени.
function periodOf(dateStr) {
  for (let off = -60; off <= 60; off++) { const r = periodRange(off); if (inR(dateStr, r)) return r; }
  return periodRange(0);
}
// Еднократно при първото пускане на тази версия: сметките с записи в декември 2026 в категория „Сметки“ стават повтарящи се.
function initRecurring() {
  if (Array.isArray(S.recurring)) return false;
  S.recurring = [];
  const dec = periodOf('2026-12-15');
  S.recurringLast = dec.start;
  const bills = S.categories.find((c) => c.type === 'expense' && !c.parentId && c.name === 'Сметки');
  if (bills) {
    const seen = new Set();
    for (const t of [...S.transactions].sort(byDateAsc)) {
      if (t.type !== 'expense' || !inR(t.date, dec) || topId(t.categoryId) !== bills.id) continue;
      const name = (t.merchant || t.note || catName(t.categoryId)).trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      S.recurring.push({ id: uid(), name, categoryId: t.categoryId, amount: null });
    }
  }
  return true;
}
// Еднократно: разходна категория „Касичка“, свързана с фонда „Касичка“; досегашните вноски в касичката стават разходи в нея.
function migrateKasichka() {
  S.migr = S.migr || {};
  if (S.migr.kasichka) return false;
  S.migr.kasichka = true;
  const f = S.funds.find((x) => !x.parentId && x.name.trim().toLowerCase() === 'касичка');
  if (!f || S.categories.some((c) => c.fundId === f.id)) return true;
  const c = { id: uid(), type: 'expense', name: 'Касичка', icon: '🐷', color: f.color || '#db2777', limit: null, expected: null, archived: false, parentId: null, fundId: f.id };
  const other = S.categories.findIndex((x) => x.type === 'expense' && !x.parentId && x.name === 'Други');
  if (other >= 0) S.categories.splice(other, 0, c);
  else { let i = -1; S.categories.forEach((x, k) => { if (x.type === 'expense') i = k; }); S.categories.splice(i + 1, 0, c); }
  const deps = S.fundOps.filter((o) => o.fundId === f.id && o.type === 'deposit');
  for (const o of deps) S.transactions.push({ id: o.id, ts: o.ts || Date.now(), type: 'expense', amount: o.amount, categoryId: c.id, splits: null, date: o.date, merchant: o.note || '', note: '' });
  S.fundOps = S.fundOps.filter((o) => !deps.includes(o));
  return true;
}

// Създава записите (без сума или с фиксираната сума) за всеки започнал месец след S.recurringLast.
function ensureRecurring() {
  if (!S || !Array.isArray(S.recurring)) return;
  const cur = periodRange(0);
  if (S.recurringLast && S.recurringLast >= cur.start) return;
  // Без сметки (или без отметка) само местим отметката — иначе по-късно добавена сметка би запълнила минали месеци.
  if (!S.recurringLast || !S.recurring.length) { S.recurringLast = cur.start; save(); return; }
  let added = 0;
  for (let off = -36; off <= 0; off++) {
    const r = periodRange(off);
    if (r.start <= S.recurringLast) continue;
    for (const b of S.recurring) added += addRecurringTx(b, r) ? 1 : 0;
    S.recurringLast = r.start;
  }
  save(); render();
  if (added) toast(`Добавени са ${added} повтарящи се сметки за месеца`);
}
// Датата в периода r, на която се пада денят от месеца `day`.
function dayInPeriod(r, day) {
  const s = parseD(r.start);
  let d = payDate(s.getFullYear(), s.getMonth(), day);
  if (d < r.start) d = payDate(s.getFullYear(), s.getMonth() + 1, day);
  return d < r.end ? d : r.start;
}
function addRecurringTx(b, r) {
  const id = `rec-${b.id}-${r.start}`;
  if (S.transactions.some((t) => t.id === id)) return false;
  let date = b.day ? dayInPeriod(r, b.day) : r.start, amount = b.amount || 0;
  if (b.loanId) { // сумата и датата идват от погасителния план
    const L = NW().items.find((x) => x.id === b.loanId)?.loan;
    if (!L) return false;
    const rows = loanSchedule(L);
    if (b.part === 'insurance') { const last = rows[rows.length - 1]; if (!last || date > last.date) return false; amount = L.insurance || 0; }
    else { const row = rows.find((x) => inR(x.date, r)); if (!row) return false; date = row.date; amount = row.pay; }
    if (!(amount > 0)) return false;
  }
  S.transactions.push({ id, ts: Date.now(), type: 'expense', amount, categoryId: b.categoryId, splits: null, date, merchant: b.name, note: b.loanId ? 'автоматично от кредита' : '', recurringId: b.id });
  return true;
}
// Категория за вноските по кредити (създава „Кредити“, ако няма подходяща)
function loanCategory() {
  let c = S.categories.find((x) => x.type === 'expense' && !x.archived && /кредит/i.test(x.name));
  if (c) return c.id;
  c = { id: uid(), type: 'expense', name: 'Кредити', icon: '🏦', color: '#7c3aed', limit: null, expected: null, archived: false, parentId: null };
  const other = S.categories.findIndex((x) => x.type === 'expense' && !x.parentId && x.name === 'Други');
  if (other >= 0) S.categories.splice(other, 0, c); else S.categories.push(c);
  return c.id;
}
// Премества още неплатените записи на кредита за текущия месец на деня на плащане от кредита. Връща броя преместени.
function moveLoanTx(it) {
  if (!it?.loan) return 0;
  const cur = periodRange(0), date = dayInPeriod(cur, it.loan.payDay);
  let n = 0;
  for (const b of S.recurring || []) {
    if (b.loanId !== it.id) continue;
    const t = S.transactions.find((x) => x.id === `rec-${b.id}-${cur.start}`);
    if (t && t.date >= today() && t.date !== date) { t.date = date; n++; }
  }
  return n;
}
// Поддържа повтарящите се сметки „вноска“ и „застраховка“ за всеки кредит в Личен баланс.
function syncLoanRecurring(addCurrent) {
  S.recurring = S.recurring || [];
  const loans = NW().items.filter((i) => i.group === 'liab' && i.loan);
  S.recurring = S.recurring.filter((b) => !b.loanId || loans.some((i) => i.id === b.loanId && i.loan.autoBudget !== false && (b.part !== 'insurance' || i.loan.insurance > 0)));
  const added = [];
  for (const it of loans) {
    const L = it.loan;
    if (L.autoBudget === false) continue;
    for (const part of ['payment', 'insurance']) {
      if (part === 'insurance' && !(L.insurance > 0)) continue;
      const name = `${it.name} — ${part === 'payment' ? 'вноска' : 'застраховка'}`;
      let b = S.recurring.find((x) => x.loanId === it.id && x.part === part);
      if (b) Object.assign(b, { name, day: L.payDay });
      else { b = { id: uid(), name, categoryId: loanCategory(), amount: null, day: L.payDay, loanId: it.id, part }; S.recurring.push(b); added.push(b); }
    }
  }
  const cur = periodRange(0);
  if (!S.recurringLast) S.recurringLast = cur.start;
  let n = 0;
  if (addCurrent && S.recurringLast >= cur.start) for (const b of added) n += addRecurringTx(b, cur) ? 1 : 0;
  return n;
}
const recAmount = (b) => { if (!b.loanId) return b.amount; const L = NW().items.find((x) => x.id === b.loanId)?.loan; return L ? (b.part === 'insurance' ? L.insurance : L.payment) : null; };

// Обща сума на всички сметки на месец; за тези без фиксирана сума — според последното им плащане.
function recTotalCard(list) {
  if (!list.length) return '';
  const fix = round2(list.reduce((a, b) => a + (recAmount(b) || 0), 0)), open = list.filter((b) => !(recAmount(b) > 0));
  const lastAmt = (b) => S.transactions.filter((x) => x.recurringId === b.id && x.amount > 0).sort(byDateDesc)[0]?.amount || 0;
  const est = round2(open.reduce((a, b) => a + lastAmt(b), 0)), none = open.filter((b) => !lastAmt(b)).length;
  return `<div class="card rec-total"><div class="row between"><div><div class="small muted">Общо на месец</div><div class="small muted">${list.length} ${list.length === 1 ? 'сметка' : 'сметки'}</div></div><b class="num">${money(round2(fix + est))}</b></div>
    ${open.length ? `<div class="small muted" style="margin-top:8px">${est ? `${money(fix)} с фиксирана сума + около ${money(est)} за тези без сума, според последното им плащане.` : ''}${none ? ` ${none === 1 ? '1 сметка още няма' : `${none} сметки още нямат`} нито една въведена сума и не ${none === 1 ? 'е включена' : 'са включени'}.` : ''}</div>` : ''}</div>`;
}
function viewRecurring() {
  const list = S.recurring || [];
  return `<div class="header"><a href="#/settings" class="link-btn" style="text-decoration:none">‹ Настройки</a></div><h1>Повтарящи се сметки</h1>${recTotalCard(list)}
    <p class="muted small">В началото на всеки месец тези сметки се добавят сами в Записи и в Таблицата — без сума (или с фиксираната сума). Когато платиш, отвори записа и въведи сумата.</p>
    ${list.length ? `<div class="card" style="padding:4px 14px"><ul class="list">${list.map((b) => { const c = cat(b.categoryId) || { icon: '❔', color: '#475569' }, amt = recAmount(b); return `<li class="item" data-action="edit-rec" data-id="${b.id}">${badge(c.icon, c.color)}<div class="grow"><div class="t">${esc(b.name)}</div><div class="s">${esc(catName(b.categoryId))}${b.day ? ` · на ${b.day}-о число` : ''}${b.loanId ? ' · 🔗 от кредита' : ''}</div></div>${amt ? `<span class="num">${money(amt)}</span>` : '<span class="nosum">без сума</span>'}</li>`; }).join('')}</ul></div>` : empty('🔁', 'Няма повтарящи се сметки.')}
    <button class="btn primary block" data-action="new-rec" style="margin-top:12px">＋ Нова повтаряща се сметка</button>
    ${S.recurringLast ? `<p class="hint">Последно добавени за месеца, започващ на ${esc(S.recurringLast.split('-').reverse().join('.'))}.</p>` : ''}`;
}
function openRec(id) {
  const b = id ? (S.recurring || []).find((x) => x.id === id) : null;
  const bills = S.categories.find((c) => c.type === 'expense' && !c.parentId && c.name === 'Сметки');
  F = { form: 'rec', id: b?.id || null, loan: !!b?.loanId };
  if (b?.loanId) {
    openSheet(`${sheetHead('Плащане по кредит')}
      <p class="small" style="margin:0"><b>${esc(b.name)}</b> · ${money(recAmount(b) || 0)} на ${b.day}-о число</p>
      <label class="field"><span>Категория</span>${catSelect('expense', b.categoryId, 'id="r-cat"')}</label>
      <p class="hint">Сумата и датата идват автоматично от кредита в Личен баланс (последната вноска се взима от погасителния план). Промени ги от кредита. „Изтрий“ спира вноската и застраховката на този кредит да влизат в бюджета.</p>
      <div class="sheet-actions"><button class="btn danger" data-action="del-rec">Изтрий</button><button class="btn primary" data-action="save-rec">Запази</button></div>`);
    return;
  }
  openSheet(`${sheetHead(b ? 'Повтаряща се сметка' : 'Нова повтаряща се сметка')}
    <label class="field"><span>Име (напр. ток, интернет)</span><input class="input" id="r-name" value="${esc(b?.name || '')}" autocomplete="off"></label>
    <label class="field"><span>Категория</span>${catSelect('expense', b?.categoryId || bills?.id || '', 'id="r-cat"')}</label>
    <label class="field"><span>Фиксирана сума (по желание)</span><input class="input num" id="r-amount" inputmode="decimal" placeholder="празно = без сума" value="${esc(b?.amount ? fmtInput(b.amount) : '')}"></label>
    <p class="hint">Остави сумата празна за сметки, които са различни всеки месец (ток, вода). Промяната важи за следващите месеци.</p>
    <label class="field"><span>Плаща се на (за напомняне)</span><select class="input" id="r-day"><option value="">— без конкретен ден —</option>${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}" ${b?.day === d ? 'selected' : ''}>${d}-о число</option>`).join('')}</select></label>
    <p class="hint">С ден на плащане сметката излиза в „🔔 Плащания“ на началния екран 5 дни преди срока и остава там, докато не въведеш сумата. Като разход се отчита чак в деня на плащане. Ако платиш по-рано, смени датата на записа.</p>
    <div class="sheet-actions">${b ? '<button class="btn danger" data-action="del-rec">Изтрий</button>' : ''}<button class="btn primary" data-action="save-rec">Запази</button></div>`);
  if (!b) setTimeout(() => $('#r-name')?.focus(), 60);
}
function saveRec() {
  if (F.loan) { const b = S.recurring.find((x) => x.id === F.id); const c = $('#r-cat').value; if (b && c) b.categoryId = c; save(); closeSheet(); render(); toast('Запазено ✓'); return; }
  const name = $('#r-name').value.trim(), categoryId = $('#r-cat').value, raw = $('#r-amount').value.trim(), day = Number($('#r-day')?.value) || null;
  const amount = raw ? parseAmt(raw) : null;
  if (!name) { toast('Въведи име'); return; }
  if (!categoryId) { toast('Избери категория'); return; }
  if (raw && !(amount > 0)) { toast('Невалидна сума'); return; }
  S.recurring = S.recurring || [];
  if (F.id) {
    const b = S.recurring.find((x) => x.id === F.id);
    const dayChanged = (b.day || null) !== day;
    Object.assign(b, { name, categoryId, amount, day });
    // Записът за текущия месец, ако още е без сума или предстои, взима новия ден на плащане
    const cur = periodRange(0), t = S.transactions.find((x) => x.id === `rec-${b.id}-${cur.start}`);
    if (t && (!t.amount || (dayChanged && t.date >= today()))) t.date = day ? dayInPeriod(cur, day) : cur.start;
  } else {
    const b = { id: uid(), name, categoryId, amount, day };
    S.recurring.push(b);
    const cur = periodRange(0);
    if (!S.recurringLast) S.recurringLast = cur.start;
    if (S.recurringLast >= cur.start && confirm(`Да добавя ли „${name}“ и за текущия месец (${cur.label})?`)) addRecurringTx(b, cur);
  }
  save(); closeSheet(); render(); toast('Запазено ✓');
}

// ---------- Наличности (ръчно въведени в началото на месеца) ----------
const account = (id) => (S.accounts || []).find((a) => a.id === id);
const activeAccounts = () => (S.accounts || []).filter((a) => !a.archived);
const balancesFor = (r) => (S.balances || {})[r.start] || null;
function lastBalancesBefore(r) {
  const keys = Object.keys(S.balances || {}).filter((k) => k < r.start).sort();
  return keys.length ? { key: keys[keys.length - 1], vals: S.balances[keys[keys.length - 1]] } : null;
}
const balTotal = (b) => (b ? round2(Object.values(b).reduce((a, v) => a + (Number(v) || 0), 0)) : 0);

function balancesCard(r, s) {
  if (!(S.accounts || []).length) return '';
  const b = balancesFor(r);
  if (!b) {
    return `<div class="card"><div class="row between"><h2 style="margin:0">Наличност в началото</h2><button class="btn sm primary" data-action="edit-balances">Въведи</button></div>
      <p class="small muted" style="margin:8px 0 0">Още не са въведени наличностите в ${esc(activeAccounts().map((a) => a.name).join(', '))} за ${esc(r.label)}.</p></div>`;
  }
  const total = balTotal(b);
  const accs = (S.accounts || []).filter((a) => !a.archived || b[a.id] != null);
  const end = round2(total + s.free - s.planned);
  // сверка: за текущия месец — ръчна; за минал — спрямо въведеното в началото на следващия
  const rc = (S.recon || {})[r.start];
  const nextB = r.offset < 0 ? balancesFor(periodRange(r.offset + 1)) : null;
  const diffTxt = (d) => (Math.abs(d) < 0.01 ? '<span class="pos">✓ съвпада</span>' : `<span class="${d < 0 ? 'neg' : 'pos'}">разлика ${money(d, true)}</span>`);
  const reconLine = r.offset === 0 && rc ? `<div class="small" style="margin-top:6px">Сверено на ${dmy(rc.date)}: ${diffTxt(rc.diff)}${Object.keys(reconLog(r.start)).length > 1 ? `<div class="muted" style="margin-top:2px">По-рано: ${Object.entries(reconLog(r.start)).filter(([k]) => k !== rc.date).sort().map(([k, v]) => `${dmy(k).slice(0, 5)} ${Math.abs(v.diff) < 0.01 ? '✓' : money(v.diff, true)}`).join(' · ')}</div>` : ''}</div>`
    : nextB ? `<div class="small" style="margin-top:6px">Реално в началото на следващия месец: <b class="num">${money(balTotal(nextB))}</b> · ${diffTxt(round2(balTotal(nextB) - end))}</div>` : '';
  return `<div class="card"><div class="row between"><h2 style="margin:0">Наличност в началото</h2><span class="row" style="gap:6px">${r.offset === 0 ? `<button class="btn sm primary" data-action="recon-open">Свери</button>` : ''}<button class="btn sm" data-action="edit-balances">Промени</button></span></div>
    <div style="margin-top:8px">${accs.map((a) => `<div class="row between small" style="padding:4px 0"><span>${esc(a.icon)} ${esc(a.name)}</span><span class="num">${b[a.id] != null ? money(b[a.id]) : '—'}</span></div>`).join('')}
      <div class="row between" style="padding:6px 0 0;border-top:1px solid var(--border);margin-top:4px;font-weight:700"><span>Общо</span><span class="num">${money(total)}</span></div></div>
    <div class="small muted" style="margin-top:8px">Очаквано в края: ${money(total)} ${s.free < 0 ? '−' : '+'} ${money(Math.abs(s.free))} свободен остатък${s.planned > 0 ? ` − ${money(s.planned)} предстоящи сметки` : ''} = <b class="num" style="color:var(--text)">${money(end)}</b></div>${reconLine}</div>`;
}

// ---------- Сверка с банката ----------
// Очаквано сега = наличност в началото + приходи − разходи − вноски във фондове (записите до днес включително).
function reconExpected(r) {
  const b = balancesFor(r);
  const upto = { start: r.start, end: addDays(today(), 1) < r.end ? addDays(today(), 1) : r.end };
  const s = summary(upto);
  return { start: balTotal(b), flow: s.free, expected: round2(balTotal(b) + s.free) };
}
// Сверките през месеца се пазят по дата: S.recon[начало].log = { 'ГГГГ-ММ-ДД': { vals, diff } }
const reconLog = (key) => { const rc = (S.recon || {})[key]; return rc ? rc.log || { [rc.date]: { vals: rc.vals, diff: rc.diff } } : {}; };
const reconPrev = (key) => { const L = reconLog(key), d = Object.keys(L).filter((k) => k < today()).sort().pop(); return d && L[d].diff != null ? { date: d, ...L[d] } : null; };
function setRecon(key, vals, diff) {
  S.recon = S.recon || {};
  S.recon[key] = { date: today(), vals, diff, log: { ...reconLog(key), [today()]: { vals, diff } } };
}
// Седмично подсещане: 7 дни след последната сверка (или след началото на месеца)
function reconRemindCard() {
  if (UI.offset !== 0 || S.settings.reconWeekly === false || (S.settings.reconSnooze || '') > today()) return '';
  const r = periodRange(0), rc = (S.recon || {})[r.start], n = -daysFrom(rc?.date || r.start);
  if (!activeAccounts().length || !balancesFor(r) || n < 7) return '';
  return `<div class="card recon-home"><div class="row between" style="gap:8px"><div><div class="t" style="font-weight:700">🧮 Време е за седмична сверка</div>
      <div class="small muted">${rc ? `Последната беше преди ${nDays(n)}.` : 'Този месец още не си сверявал/а.'} Преброй парите и виж дали излизат.</div></div>
    <span class="row" style="gap:6px"><button class="btn sm primary" data-action="recon-open">Свери</button><button class="btn sm" data-action="recon-later">Утре</button></span></div></div>`;
}
function openRecon() {
  const r = periodRange(0);
  if (!balancesFor(r)) { toast('Първо въведи наличността в началото на месеца'); openBalances(); return; }
  const rc = (S.recon || {})[r.start], old = rc?.vals || {}, prev = rc?.date === today() ? old : {}; // старите суми са само за ориентир
  F = { form: 'recon', key: r.start };
  const accs = activeAccounts();
  const E = reconExpected(r);
  openSheet(`${sheetHead('Сверка на парите')}
    <p class="small muted" style="margin:0">Въведи колко реално имаш в момента. Приложението ще сравни с очакваното по записите.</p>
    ${accs.map((a) => `<label class="field"><span>${esc(a.icon)} ${esc(a.name)} — сега</span><input class="input num" inputmode="decimal" data-rc="${a.id}" placeholder="${old[a.id] != null && rc.date !== today() ? `на ${dmy(rc.date).slice(0, 5)}: ${esc(fmtInput(old[a.id]))}` : '0,00'}" value="${esc(prev[a.id] != null ? fmtInput(prev[a.id]) : '')}"></label>`).join('')}
    <div class="recon-box">
      <div class="xrow"><span>Наличност в началото</span><span class="num">${money(E.start)}</span></div>
      <div class="xrow"><span>Записано движение до днес</span><span class="num">${money(E.flow, true)}</span></div>
      <div class="xrow"><span><b>Очаквано сега</b></span><span class="num"><b>${money(E.expected)}</b></span></div>
      <div class="xrow"><span>Реално</span><span class="num" id="rc-actual-t">—</span></div>
      <div class="xrow xtot"><span>Разлика</span><span class="num" id="rc-diff">—</span></div>
      <div class="hint" id="rc-hint"></div>
    </div>
    <div class="sheet-actions"><button class="btn" data-action="recon-diff" id="rc-diff-btn" hidden>Запиши разликата</button><button class="btn primary" data-action="recon-save">Запази сверката</button></div>`);
  updateRecon();
}
function reconRead() {
  const o = {};
  $$('[data-rc]').forEach((i) => { const v = parseAmt(i.value); if (i.value.trim() !== '' && isFinite(v)) o[i.dataset.rc] = v; });
  return o;
}
function updateRecon() {
  if (!F || F.form !== 'recon') return;
  const vals = reconRead(), E = reconExpected(periodRange(0));
  const has = Object.keys(vals).length;
  const actual = balTotal(vals), diff = round2(actual - E.expected);
  F.diff = has ? diff : null;
  $('#rc-actual-t').textContent = has ? money(actual) : '—';
  $('#rc-diff').innerHTML = has ? (Math.abs(diff) < 0.01 ? '<span class="pos">0,00 € ✓</span>' : `<span class="${diff < 0 ? 'neg' : 'pos'}">${money(diff, true)}</span>`) : '—';
  $('#rc-hint').innerHTML = !has ? '' : Math.abs(diff) < 0.01 ? 'Всичко е записано. 👍'
    : diff < 0 ? `Имаш с ${money(-diff)} по-малко от очакваното — вероятно има незаписан разход (или приход, записан два пъти). Провери извлечението или запиши разликата като разход.`
    : `Имаш с ${money(diff)} повече от очакваното — вероятно има незаписан приход (или разход, записан два пъти).`;
  const pv = reconPrev(F.key);
  if (has && pv) {
    const ch = round2(diff - pv.diff), dt = dmy(pv.date).slice(0, 5);
    if (Math.abs(diff) >= 0.01 || Math.abs(ch) >= 0.01) $('#rc-hint').innerHTML += `<br><b>${Math.abs(ch) < 0.01 ? `Разликата е същата като на ${dt}: всичко след това е записано точно.` : `От сверката на ${dt} насам разликата се е променила с ${money(ch, true)} — провери само записите след тази дата.`}</b>`;
  }
  $('#rc-diff-btn').hidden = !has || Math.abs(diff) < 0.01;
}
function saveRecon() {
  const vals = reconRead();
  if (!Object.keys(vals).length) { toast('Въведи поне една наличност'); return; }
  updateRecon();
  setRecon(F.key, vals, F.diff);
  save(); closeSheet(); render(); toast('Сверката е запазена ✓');
}
function reconAddDiff() {
  updateRecon();
  const d = F.diff; if (!d) return;
  setRecon(F.key, reconRead(), 0);
  save();
  openEntry(null, { type: d < 0 ? 'expense' : 'income' });
  F.amount = fmtInput(Math.abs(d)); F.note = 'Разлика при сверка'; renderEntry();
}

function openBalances(keep) {
  const r = periodRange(UI.offset);
  const cur = balancesFor(r), prev = cur ? null : lastBalancesBefore(r);
  const src = keep || cur || prev?.vals || {};
  F = { form: 'bal', key: r.start };
  const accs = (S.accounts || []).filter((a) => !a.archived || (cur && cur[a.id] != null));
  openSheet(`${sheetHead('Наличност в началото')}
    <p class="small muted" style="margin:0">${esc(r.label)}${prev && !keep ? ' · попълнено от предишния месец, промени каквото трябва' : ''}</p>
    ${accs.map((a) => `<label class="field"><span>${esc(a.icon)} ${esc(a.name)}</span><input class="input num" inputmode="decimal" data-acc="${a.id}" placeholder="0,00" value="${esc(src[a.id] != null ? fmtInput(src[a.id]) : '')}"></label>`).join('')}
    <div class="row between" style="margin-top:14px;font-weight:700"><span>Общо</span><span class="num" id="bal-total"></span></div>
    <button type="button" class="link-btn" data-action="add-account" style="margin-top:10px">＋ Нова сметка</button>
    <div class="sheet-actions">${cur ? `<button class="btn danger" data-action="del-balances">Изтрий за месеца</button>` : ''}<button class="btn primary" data-action="save-balances">Запази</button></div>`);
  updateBalTotal();
}
function readBalInputs() {
  const o = {};
  $$('[data-acc]').forEach((i) => { const v = parseAmt(i.value); if (i.value.trim() !== '' && isFinite(v)) o[i.dataset.acc] = v; });
  return o;
}
function updateBalTotal() { const el = $('#bal-total'); if (el) el.textContent = money(balTotal(readBalInputs())); }
function saveBalances() {
  const vals = readBalInputs();
  if (!Object.keys(vals).length) { toast('Въведи поне една сума'); return; }
  S.balances = S.balances || {};
  S.balances[F.key] = vals;
  save(); closeSheet(); render(); toast('Наличностите са запазени ✓');
}
function addAccount(fromSheet) {
  const name = (prompt('Име на сметката (напр. Revolut, Кеш в евро):') || '').trim();
  if (!name) return;
  const keep = fromSheet ? readBalInputs() : null;
  S.accounts = S.accounts || [];
  S.accounts.push({ id: uid(), name, icon: '💰', archived: false });
  save();
  if (fromSheet) openBalances(keep); else render();
}

function viewAccounts() {
  const accs = S.accounts || [];
  const used = (id) => Object.values(S.balances || {}).filter((b) => b[id] != null).length;
  return `<div class="header"><a href="#/settings" class="link-btn" style="text-decoration:none">‹ Настройки</a></div><h1>Сметки</h1>
    <p class="muted small">Сметките, чиито наличности въвеждаш ръчно в началото на всеки месец (от началния екран).</p>
    ${accs.length ? `<div class="card" style="padding:4px 14px"><ul class="list">${accs.map((a) => `<li class="item" style="cursor:default">${badge(a.icon, '#0f766e')}<div class="grow"><div class="t">${esc(a.name)}${a.archived ? ' <span class="small muted">(архив)</span>' : ''}</div><div class="s">въведена в ${used(a.id)} месеца</div></div>
      <button class="btn sm" data-action="rename-account" data-id="${a.id}">Преименувай</button>
      <button class="btn sm" data-action="archive-account" data-id="${a.id}">${a.archived ? 'Върни' : 'Архив'}</button>
      <button class="icon-btn" data-action="del-account" data-id="${a.id}" aria-label="Изтрий">✕</button></li>`).join('')}</ul></div>` : empty('🏦', 'Няма сметки.')}
    <button class="btn primary block" data-action="add-account-settings" style="margin-top:12px">＋ Нова сметка</button>
    <p class="hint">Архивираната сметка не се показва при въвеждане, но старите месеци я пазят.</p>`;
}

// ---------- Внос на банково извлечение (CSV / XLSX) ----------
// Разпознава колоните по заглавията (ОББ, Revolut и др.); при нужда се избират ръчно.
function csvRows(text) {
  const first = text.split(/\r?\n/).slice(0, 15).join('\n');
  const cnt = (c) => (first.match(new RegExp(c === '\t' ? '\t' : '\\' + c, 'g')) || []).length;
  const sep = [';', ',', '\t'].sort((a, b) => cnt(b) - cnt(a))[0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c));
}
async function xlsxRows(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  let eo = -1; for (let i = u8.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { eo = i; break; }
  if (eo < 0) throw new Error('Файлът не е .xlsx');
  const files = {}; let p = dv.getUint32(eo + 16, true);
  for (let n = dv.getUint16(eo + 10, true); n > 0; n--) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    files[new TextDecoder().decode(u8.slice(p + 46, p + 46 + nl))] = { method, csize, lo };
    p += 46 + nl + xl + cl;
  }
  const read = async (name) => {
    const f = files[name]; if (!f) return null;
    const start = f.lo + 30 + dv.getUint16(f.lo + 26, true) + dv.getUint16(f.lo + 28, true);
    const data = u8.slice(start, start + f.csize);
    if (f.method === 0) return new TextDecoder().decode(data);
    const ds = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(ds).text();
  };
  const dp = new DOMParser();
  const ssXml = await read('xl/sharedStrings.xml');
  const ss = ssXml ? [...dp.parseFromString(ssXml, 'application/xml').getElementsByTagName('si')].map((si) => si.textContent) : [];
  const sheetName = Object.keys(files).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  const doc = dp.parseFromString(await read(sheetName), 'application/xml');
  const colIdx = (ref) => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  return [...doc.getElementsByTagName('row')].map((r) => {
    const out = [];
    for (const c of r.getElementsByTagName('c')) {
      const v = c.getElementsByTagName('v')[0]?.textContent ?? c.getElementsByTagName('t')[0]?.textContent ?? '';
      out[colIdx(c.getAttribute('r'))] = c.getAttribute('t') === 's' ? ss[+v] ?? '' : v;
    }
    return Array.from(out, (x) => (x ?? '').trim());
  }).filter((r) => r.some((c) => c));
}
function stmtDate(s) {
  s = String(s || '').trim();
  let m;
  if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5); return d.toISOString().slice(0, 10); }
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  if ((m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/))) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  return '';
}
function stmtNum(s) {
  s = String(s ?? '').replace(/[\s '’]/g, '').replace(/[^\d.,+-]/g, '');
  if (!s) return NaN;
  let neg = /^-|-$/.test(s); s = s.replace(/[+-]/g, '');
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc > ld) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
  const n = parseFloat(s); return isFinite(n) ? (neg ? -n : n) : NaN;
}
const STMT_COLS = [['date', 'Дата'], ['desc', 'Описание'], ['desc2', 'Контрагент / доп. описание'], ['amount', 'Сума (+/−)'], ['debit', 'Дебит (разход)'], ['credit', 'Кредит (приход)'], ['dk', 'Дебит/кредит знак'], ['fee', 'Такса'], ['cur', 'Валута'], ['state', 'Статус'], ['type', 'Вид операция']];
function stmtDetect(rows) {
  const tests = {
    date: /^(started date|начална дата|дата( на (операция|транзакция|плащане|сделка))?|date|transaction date|booking date|дата и час|вальор)$/i,
    desc: /(description|описание|основание|детайли|details|merchant|търговец|пояснение)/i,
    desc2: /(контрагент|получател|наредител|counterparty|beneficiary|име на)/i,
    amount: /^(сума|amount|сума на (операцията|транзакцията)|стойност)( ?\(.*\))?$/i,
    debit: /(дебит|debit|разход|теглене|withdrawal|money out)/i,
    credit: /(кредит|credit|приход|постъпление|deposit|money in)/i,
    dk: /^(д\/к|д\/кт|дт\/кт|d\/c|dr\/cr|д\/к знак)$/i,
    fee: /^(fee|такса|комисион)/i,
    cur: /^(currency|валута)$/i,
    state: /^(state|status|състояние|статус)$/i,
    type: /^(type|тип|вид операция|вид)$/i
  };
  let best = { score: 0, i: 0, cols: {} };
  rows.slice(0, 20).forEach((r, i) => {
    const cols = {}; let score = 0;
    for (const [k, re] of Object.entries(tests)) { const j = r.findIndex((c, ci) => re.test(c) && !Object.values(cols).includes(ci)); if (j >= 0) { cols[k] = j; score++; } }
    if (cols.date == null) { const j = r.findIndex((c) => /дата|date/i.test(c)); if (j >= 0) { cols.date = j; score++; } }
    if (score > best.score) best = { score, i, cols };
  });
  const cols = Object.fromEntries(STMT_COLS.map(([k]) => [k, best.cols[k] ?? -1]));
  return { header: best.i, cols };
}
function stmtGuessCat(text, type) {
  const t = text.toLowerCase();
  const ok = (id) => cat(id) && cat(id).type === type && !cat(id).archived;
  if (S.rules[t] && ok(S.rules[t])) return S.rules[t];
  let hit = '', len = 0;
  for (const [k, id] of Object.entries(S.rules)) if (k.length >= 3 && k.length > len && t.includes(k) && ok(id)) { hit = id; len = k.length; }
  return hit;
}
const stmtFallbackCat = (type) => (catsOf(type).find((c) => /друг/i.test(c.name) && !c.parentId) || topCats(type)[0])?.id || '';
function stmtParseRows() {
  const st = F.stmt, c = st.cols, base = baseCur();
  const g = (r, k) => (c[k] >= 0 ? r[c[k]] ?? '' : '');
  st.rows = [];
  st.raw.slice(st.header + 1).forEach((r) => {
    const date = stmtDate(g(r, 'date'));
    let amt = NaN;
    if (c.amount >= 0) amt = stmtNum(g(r, 'amount'));
    if (c.debit >= 0 || c.credit >= 0) { const d = stmtNum(g(r, 'debit')), k = stmtNum(g(r, 'credit')); if (isFinite(d) || isFinite(k)) amt = (isFinite(k) ? Math.abs(k) : 0) - (isFinite(d) ? Math.abs(d) : 0); }
    if (c.dk >= 0 && isFinite(amt)) { const v = g(r, 'dk').toLowerCase(); if (/^(d|д|dr|дт|дебит|debit)/.test(v)) amt = -Math.abs(amt); else if (/^(c|к|cr|кт|кредит|credit)/.test(v)) amt = Math.abs(amt); }
    const fee = c.fee >= 0 ? stmtNum(g(r, 'fee')) : NaN;
    if (isFinite(fee) && fee) amt -= Math.abs(fee);
    if (!date || !isFinite(amt) || Math.abs(amt) < 0.005) return;
    const state = g(r, 'state').toLowerCase();
    if (/(revert|declin|fail|cancel|отказ|анулир|върнат)/.test(state)) return;
    const desc = [g(r, 'desc'), g(r, 'desc2')].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ').replace(/\s+/g, ' ').trim();
    const type = amt < 0 ? 'expense' : 'income', amount = round2(Math.abs(amt));
    const cur = g(r, 'cur').toUpperCase(), opType = g(r, 'type').toUpperCase();
    const dup = S.transactions.some((t) => t.type === type && Math.abs(t.amount - amount) < 0.005 && Math.abs(parseD(t.date) - parseD(date)) <= 2 * 864e5);
    const internal = /^(TOPUP|EXCHANGE|ОБМЯНА|ЗАРЕЖДАНЕ)$/.test(opType) || /(собствена сметка|own account|between accounts|обмяна|exchange)/i.test(desc);
    const foreign = cur && cur !== base && /^[A-Z]{3}$/.test(cur);
    const guess = stmtGuessCat(desc, type);
    st.rows.push({ date, type, amount, desc: desc.slice(0, 80) || '(без описание)', cur, dup, internal, foreign, categoryId: guess || stmtFallbackCat(type), guessed: !guess, on: !dup && !internal && !foreign });
  });
  st.rows.sort((a, b) => (a.date < b.date ? 1 : -1));
}
async function readStatement(file) {
  try {
    let raw;
    if (/\.xlsx$/i.test(file.name)) raw = await xlsxRows(await file.arrayBuffer());
    else if (/\.xls$/i.test(file.name)) { alert('Старият формат .xls не се поддържа. Изтегли извлечението като CSV или .xlsx (или го отвори в Excel и запиши като .xlsx).'); return; }
    else {
      const buf = await file.arrayBuffer();
      let text = new TextDecoder('utf-8').decode(buf);
      if (text.includes('�')) text = new TextDecoder('windows-1251').decode(buf);
      raw = csvRows(text.replace(/^﻿/, ''));
    }
    if (raw.length < 2) { alert('Във файла няма редове.'); return; }
    const det = stmtDetect(raw);
    F = { form: 'stmt', stmt: { name: file.name, raw, header: det.header, cols: det.cols, rows: [] } };
    stmtParseRows();
    renderStmt();
  } catch (e) { alert('Не успях да прочета файла: ' + e.message); }
}
function syncStmt() { /* изборите се пазят директно в F.stmt при промяна */ }
function renderStmt() {
  const st = F.stmt, rows = st.rows, sel = rows.filter((r) => r.on);
  const width = Math.max(...st.raw.slice(st.header, st.header + 5).map((r) => r.length));
  const hdr = st.raw[st.header] || [];
  const colOpts = (k) => `<option value="">—</option>${Array.from({ length: width }, (_, i) => `<option value="${i}" ${st.cols[k] === i ? 'selected' : ''}>${esc(hdr[i] || 'Колона ' + (i + 1))}</option>`).join('')}`;
  const ok = st.cols.date >= 0 && (st.cols.amount >= 0 || st.cols.debit >= 0 || st.cols.credit >= 0);
  const catOpts = (type, id) => orderedCats(type).map((c) => `<option value="${c.id}" ${c.id === id ? 'selected' : ''}>${c.parentId ? '   › ' : ''}${esc(c.icon)} ${esc(c.name)}</option>`).join('');
  const sum = (t) => round2(sel.filter((r) => r.type === t).reduce((a, r) => a + r.amount, 0));
  openSheet(`${sheetHead('Внос на извлечение')}
    <p class="small muted" style="margin:0">${esc(st.name)} · ${rows.length} движения${rows.filter((r) => r.dup).length ? ` · ${rows.filter((r) => r.dup).length} вероятно вече записани` : ''}</p>
    <details class="field" ${ok && rows.length ? '' : 'open'}><summary class="small">Колони във файла ${ok ? '✓' : '— избери ги'}</summary>
      <div class="grid-2" style="gap:0 10px">${STMT_COLS.filter(([k]) => !['dk', 'state', 'type'].includes(k) || st.cols[k] >= 0).map(([k, l]) => `<label class="field"><span>${l}</span><select class="input" data-change="stmt-col" data-k="${k}">${colOpts(k)}</select></label>`).join('')}</div>
      <p class="hint">Ако банката дава една колона „Сума“ — избери нея (минус = разход). Ако има отделни „Дебит“ и „Кредит“ — избери тях.</p></details>
    ${rows.length ? `<div class="row between" style="margin:8px 0 4px"><span class="small"><b>${sel.length}</b> избрани · <span class="neg">−${money(sum('expense'))}</span> · <span class="pos">+${money(sum('income'))}</span></span>
        <span class="row" style="gap:10px"><button class="link-btn small" data-action="stmt-all" data-v="1">всички</button><button class="link-btn small" data-action="stmt-all" data-v="0">нито един</button></span></div>
      <div class="stmt-list">${rows.map((r, i) => `<div class="stmt-row ${r.on ? '' : 'off'}">
        <button type="button" class="stmt-chk" data-action="stmt-toggle" data-i="${i}" aria-label="Избери">${r.on ? '☑' : '☐'}</button>
        <div class="grow" style="min-width:0"><div class="stmt-top"><span class="small muted">${dmy(r.date)}</span><span class="stmt-d">${esc(r.desc)}</span><span class="num ${r.type === 'income' ? 'pos' : 'neg'}">${r.type === 'income' ? '+' : '−'}${money(r.amount)}${r.foreign ? ' ' + esc(r.cur) : ''}</span></div>
          <div class="row" style="gap:6px;margin-top:3px"><select class="input stmt-cat ${r.guessed ? 'guess' : ''}" data-change="stmt-cat" data-i="${i}">${catOpts(r.type, r.categoryId)}</select>
          ${r.dup ? '<span class="tag warn">вече записан?</span>' : r.internal ? '<span class="tag">вътрешен превод?</span>' : r.foreign ? '<span class="tag">друга валута</span>' : r.guessed ? '<span class="tag">без правило</span>' : ''}</div></div></div>`).join('')}</div>
      <p class="hint">Отметнатите се записват като разходи/приходи. Пропуснати са: вероятно вече записаните (същата сума ±2 дни), преводите между твои сметки и движенията в друга валута — можеш да ги отметнеш ръчно. Категорията се познава по правилата за търговци; когато я смениш, приложението я запомня за следващия път.</p>`
      : `<p class="small muted">${ok ? 'Не намерих движения с дата и сума.' : 'Избери колоните за дата и сума.'}</p>`}
    <div class="sheet-actions"><button class="btn primary" data-action="stmt-save" ${sel.length ? '' : 'disabled'}>Запиши ${sel.length} записа</button></div>`);
}
function saveStmt() {
  const sel = F.stmt.rows.filter((r) => r.on && r.categoryId);
  if (!sel.length) return;
  const now = Date.now();
  sel.forEach((r, i) => {
    S.transactions.push({ id: uid(), ts: now + i, type: r.type, amount: r.amount, categoryId: r.categoryId, splits: null, date: r.date, merchant: r.desc, note: 'от извлечение' });
    if (!r.guessed || r.changed) S.rules[r.desc.toLowerCase()] = r.categoryId;
  });
  save(); closeSheet(); location.hash = '#/entries'; render(); toast(`Записани ${sel.length} движения ✓`);
}

// ---------- Състояние на изгледа ----------
const UI = { offset: 0, offsetBase: 0, filter: 'all', cat: '', search: '', catTab: 'expense', reportType: 'expense', reportMonths: 6, scope: 'period', from: '', to: '', minA: '', maxA: '', showF: false, trendCat: '' };

// ---------- Общи UI ----------
// undo = функция за бутона „Отмени“ (по желание)
function toast(msg, undo) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button" class="toast-undo">Отмени</button>' : ''}`;
  t.classList.toggle('has-btn', !!undo); t.classList.add('show');
  if (undo) $('.toast-undo', t).onclick = () => { t.classList.remove('show'); clearTimeout(t._h); undo(); };
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), undo ? 5000 : 2200);
}
// ---------- Анимации (без вибрация) ----------
const animOn = () => S?.settings?.anim !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches;
function applyAnim() { document.body.classList.toggle('no-anim', !animOn()); }
function shake(el) {
  if (!el || !animOn()) return;
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 500);
}
function confetti() {
  if (!animOn()) return;
  const cv = document.createElement('canvas'); cv.className = 'confetti';
  const W = (cv.width = innerWidth), H = (cv.height = innerHeight); document.body.append(cv);
  const g = cv.getContext('2d'), cols = ['#0f766e', '#2dd4bf', '#f59e0b', '#db2777', '#2563eb', '#65a30d', '#f43f5e'];
  const ps = Array.from({ length: 140 }, () => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: cols[(Math.random() * cols.length) | 0] }));
  const t0 = performance.now();
  const step = (now) => {
    const t = now - t0; g.clearRect(0, 0, W, H);
    for (const q of ps) { q.vy += 0.35; q.vx *= 0.99; q.x += q.vx; q.y += q.vy; q.a += q.va; g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.globalAlpha = Math.max(0, 1 - t / 2200); g.fillStyle = q.c; g.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); g.restore(); }
    if (t < 2200) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}
// Фондове с цел, които са я достигнали — за конфети при достигане
const goalsReached = () => new Set(topFunds().filter((f) => { const st = fundStats(f); return st.target > 0 && st.current >= st.target; }).map((f) => f.id));
function celebrateGoals(before) {
  const now = goalsReached();
  const f = [...now].filter((id) => !before.has(id)).map(fund)[0];
  if (!f) return false;
  confetti(); setTimeout(() => toast(`🎉 ${f.name} стигна целта ${money(fundStats(f).target)}!`), 150);
  return true;
}
function openSheet(html) {
  $('#sheet-root').innerHTML = `<div class="sheet-backdrop"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  document.body.style.overflow = 'hidden';
}
function closeSheet() {
  const root = $('#sheet-root'), bd = root.firstElementChild;
  document.body.style.overflow = ''; F = null;
  if (!bd || !animOn()) { root.innerHTML = ''; return; }
  bd.classList.add('closing'); // плавно прибиране; ако междувременно се отвори друг лист, той не се пипа
  setTimeout(() => { if (bd.parentNode === root) bd.remove(); }, 200);
}
const sheetHead = (title) => `<div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-action="close-sheet" aria-label="Затвори">✕</button></div>`;
// Раздел „Спестявания“ на телефона: превключвател Фондове | Инвестиции | Баланс (на компютъра те са в страничното меню)
const savTabs = (cur) => `<div class="seg sav-tabs only-mobile">${[['#/funds', 'funds', '🏦 Фондове'], ['#/invest', 'invest', '💹 Инвестиции'], ['#/networth', 'networth', '⚖️ Баланс']]
  .map(([h, k, l]) => `<button data-action="goto" data-href="${h}" class="${k === cur ? 'on' : ''}">${l}</button>`).join('')}</div>`;
function badge(icon, color) {
  const st = icoStyle(), k = st !== 'emoji' && iconKey(icon);
  if (!k) return `<span class="badge" style="background:${esc(color)}22">${esc(icon)}</span>`;
  return `<span class="badge li-${st}" style="${st === 'box' ? `background:${esc(color)}1f;` : ''}color:${esc(color)}">${svgIcon(k)}</span>`;
}
const periodBar = (r) => `<div class="period"><button class="icon-btn" data-action="period" data-d="-1" aria-label="Предишен">‹</button>
  <div class="label">${esc(r.label)}${r.offset === 0 ? '<span class="sub">текущ период</span>' : `<span class="sub"><button class="link-btn small" data-action="period" data-d="0">към текущия</button></span>`}</div>
  <button class="icon-btn" data-action="period" data-d="1" aria-label="Следващ">›</button></div>`;
const seg = (action, value, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-action="${action}" data-v="${v}" class="${v === value ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
const empty = (icon, text) => `<div class="empty"><span class="e">${icon}</span>${text}</div>`;
function barClass(p) { return p > 1 ? 'over' : p >= 0.75 ? 'warn' : ''; }

// ---------- Записи (общ списък) ----------
function records(r) {
  const out = [];
  for (const t of r ? txIn(r) : S.transactions) if (!r || inR(t.date, r)) out.push({ kind: 'tx', ...t });
  for (const o of S.fundOps) if (o.type !== 'value' && o.type !== 'opening' && (!r || inR(o.date, r))) out.push({ kind: 'fund', ...o });
  return out.sort(byDateDesc);
}
function recordRow(x) {
  if (x.kind === 'fund') {
    const f = fund(x.fundId) || { name: '?', icon: '🏦', color: '#1d4ed8' };
    const dep = x.type === 'deposit';
    return `<li class="item${UI.flashId === x.id ? ' flash' : ''}" data-action="edit-op" data-id="${x.id}">${badge(f.icon, f.color)}
      <div class="grow"><div class="t">${dep ? 'Вноска' : 'Теглене'}: ${esc(fundName(x.fundId))}</div><div class="s">${(() => { const t = !dep && x.txId && S.transactions.find((y) => y.id === x.txId); return t ? `→ за ${esc(catName(t.categoryId))}${x.note ? ' · ' + esc(x.note) : ''}` : esc(x.note || (dep ? 'Към фонд' : 'Обратно в бюджета')); })()}</div></div>
      <div class="num sav">${dep ? '−' : '+'}${money(x.amount)}</div></li>`;
  }
  const ps = parts(x);
  const c = cat(ps[0].categoryId) || { name: '?', icon: '❔', color: '#475569' };
  const split = ps.length > 1;
  const names = ps.map((p) => catName(p.categoryId)).join(', ');
  const title = x.merchant || (split ? 'Разделен запис' : catName(ps[0].categoryId));
  const sub = [split ? names : x.merchant ? catName(ps[0].categoryId) : '', x.note].filter(Boolean).join(' · ');
  const future = x.date > today(); // предстоящо плащане (напр. повтаряща се сметка с дата по-късно в месеца)
  return `<li class="item ${future ? 'future' : ''}${UI.flashId === x.id ? ' flash' : ''}" data-action="edit-entry" data-id="${x.id}">${split ? badge('🧾', '#475569') : badge(c.icon, c.color)}
    <div class="grow"><div class="t">${esc(title)}</div>${sub || future ? `<div class="s">${future ? `<span class="tag soon">⏳ предстоящо · ${esc(x.date.slice(8, 10))}.${esc(x.date.slice(5, 7))}</span> ` : ''}${esc(sub)}</div>` : ''}</div>
    ${x.amount ? `<div class="num ${x.type === 'income' ? 'pos' : 'neg'}">${x.type === 'income' ? '+' : '−'}${money(x.amount)}</div>` : '<div class="nosum">без сума</div>'}</li>`;
}
function dayLabel(s) {
  if (s === today()) return 'Днес';
  if (s === addDays(today(), -1)) return 'Вчера';
  const d = parseD(s);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
function groupedList(list) {
  if (!list.length) return empty('🗒️', 'Няма записи за този период.');
  let html = '', cur = null, buf = [], net = 0;
  const flush = () => { if (cur) html += `<div class="day-head ${cur > today() ? 'future' : ''}"><span>${dayLabel(cur)}${cur > today() ? ' · предстоящо' : ''}</span><span class="num">${money(net, true)}</span></div><div class="card" style="margin-top:0;padding:4px 14px"><ul class="list">${buf.join('')}</ul></div>`; };
  for (const x of list) {
    if (x.date !== cur) { flush(); cur = x.date; buf = []; net = 0; }
    buf.push(recordRow(x));
    net += x.kind === 'fund' ? (x.type === 'deposit' ? -x.amount : x.amount) : x.type === 'income' ? x.amount : -x.amount;
  }
  flush();
  return html;
}

// ---------- Изгледи ----------
function viewHome() {
  const r = periodRange(UI.offset);
  const s = summary(r);
  const prev = summary(periodRange(UI.offset - 1));
  const mode = S.settings.homeMode;
  const shownExp = mode === 'included' ? round2(s.expense + s.savings) : s.expense;
  const prevExp = mode === 'included' ? prev.expense + prev.savings : prev.expense;
  const delta = prevExp > 0 ? Math.round(((shownExp - prevExp) / prevExp) * 100) : null;
  // Предстоящи до края на текущия период (ръчни записи с дата след днес) — включени в сумите, но показани отделно. Повтарящите се сметки са в s.planned и не са включени.
  const tmr = addDays(today(), 1);
  const up = r.start <= today() && tmr < r.end ? summary({ start: tmr, end: r.end }) : null;
  const upExp = up ? round2(up.expense + (mode === 'included' ? up.savings : 0)) : 0, upInc = up ? up.income : 0;
  const upLine = (v, total) => (v > 0 ? `<div class="delta soon" title="Записи с дата след днес — още не са платени">✓ ${money(round2(total - v))} досега<br>⏳ ${money(v)} предстоят</div>` : '');

  // Лимити
  const spentOf = (c) => round2((c.parentId ? s.byCat[c.id] : s.byTop[c.id]) || 0);
  const limited = orderedCats('expense').filter((c) => c.limit > 0);
  const limitsHtml = limited.length
    ? limited.map((c) => {
        const spent = spentOf(c), p = spent / c.limit;
        return `<div class="limit-row" data-action="goto" data-href="#/entries?cat=${c.id}" style="cursor:pointer">
          <div class="row between"><span>${ico(c.icon, c.color)} ${esc(catName(c.id))}</span><span class="num small ${p > 1 ? 'neg' : ''}">${money(spent)} / ${money(c.limit)}</span></div>
          <div class="bar ${barClass(p)}"><span style="width:${Math.min(100, p * 100)}%"></span></div>
          ${p > 1 ? `<div class="small neg">Превишен с ${money(spent - c.limit)}</div>` : ''}</div>`;
      }).join('')
    : `<p class="muted small" style="margin:0">Няма зададени лимити. <a href="#/settings/categories">Задай лимит</a> на категория, за да следиш харченето.</p>`;


  // Фондове
  const funds = topFunds();
  const fundsHtml = funds.length ? `<div class="card"><div class="row between"><h2 style="margin:0">Спестявания</h2><a href="#/funds" class="small">Всички ›</a></div>
    <ul class="list">${funds.map((f) => {
      const st = fundStats(f);
      const p = st.target ? st.current / st.target : null;
      const flow = fundFlow(s, f);
      return `<li class="item" data-action="goto" data-href="#/fund/${f.id}">${badge(f.icon, f.color)}<div class="grow"><div class="t">${esc(f.name)}</div>
        ${p !== null ? `<div class="bar sav"><span style="width:${Math.min(100, p * 100)}%"></span></div>` : `<div class="s">${flow ? 'този период ' + money(flow, true) : ''}</div>`}</div>
        <div class="num">${money(st.current)}</div></li>`;
    }).join('')}</ul></div>` : '';

  const hasData = S.transactions.length + S.fundOps.length > 0;
  const lb = S.settings.lastBackup;
  const needBackup = hasData && (!lb || (Date.now() - lb) / 86400000 > 30);

  const recent = records(r).slice(0, 8);

  if (S.settings.homeStyle === 'new' || S.settings.homeStyle === 'gauge') {
    // По колко на ден: само за текущия период — свободният остатък, разделен на оставащите дни (вкл. днес)
    const left = r.offset === 0 ? Math.round((parseD(r.end) - parseD(today())) / 86400000) : 0;
    const spentP = s.income > 0 ? Math.min(999, Math.round((shownExp / s.income) * 100)) : null;
    const perDay = left > 0 ? `<div class="perday">
        ${spentP !== null ? `<div class="ring" style="--p:${Math.min(100, spentP)}%"><i>${spentP}%</i></div>` : ''}
        <div class="grow">${s.free - s.planned > 0 ? `<div>Можеш да харчиш по <b class="num">${money((s.free - s.planned) / left)}</b> на ден</div>` : s.free > 0 ? '<div>Остатъкът е нужен за предстоящите сметки</div>' : `<div>Харчено е <b class="num">${money(-s.free)}</b> над приходите</div>`}
          <div class="small sub">Остават ${left} ${left === 1 ? 'ден' : 'дни'} до края на периода${spentP !== null ? ` · похарчени ${spentP}% от приходите` : ''}</div></div></div>` : '';
    return `<div class="home2"><div class="header"><h1>Бюджет</h1><span class="row" style="gap:6px"><button class="icon-btn" data-action="go-search" aria-label="Търси в записите" title="Търси в записите">🔍</button><button class="btn sm" data-action="qr-quick">📷 Бележка</button><button class="btn sm" data-action="open-table">▦ Таблица</button><a href="#/settings" class="icon-btn only-mobile" aria-label="Настройки" style="text-decoration:none">⚙️</a></span></div>
      ${periodBar(r)}
      ${reviewHomeCard()}
      ${expRemindHtml()}
      ${reconRemindCard()}
      ${needBackup ? `<div class="warnbox">${lb ? 'Последното резервно копие е отпреди повече от 30 дни.' : 'Още нямаш резервно копие на данните.'} <button class="link-btn" data-action="backup">Направи сега</button></div>` : ''}
      ${S.settings.homeStyle === 'gauge' ? gaugeHome({ s, mode, shownExp, delta, left, spentP, upLine, upInc, upExp }) : `<div class="card hero">
        <div class="row between"><span class="small sub">Свободен остатък</span><span class="row small sub" style="gap:6px">Спестявания ${seg('home-mode', mode, [['separate', 'Отделно'], ['included', 'Включени']])}</span></div>
        <div class="big num">${money(s.free)}</div>
        <div class="kpis">
          <div class="kpi"><div class="k">Приходи</div><div class="v num">${money(s.income)}</div>${upLine(upInc, s.income).replace('предстоят', 'очакват се')}</div>
          <div class="kpi"><div class="k">${mode === 'included' ? 'Разходи + спест.' : 'Разходи'}</div><div class="v num">${money(shownExp)}</div>${upLine(upExp, shownExp)}${planLine(s)}
            ${delta !== null ? `<div class="delta">${delta > 0 ? '▲' : '▼'} ${Math.abs(delta)}% спрямо предходния</div>` : ''}</div>
          <div class="kpi"><div class="k">Спестени</div><div class="v num">${money(s.savings)}</div>${s.income > 0 ? `<div class="delta">${Math.round((s.savings / s.income) * 100)}% от приходите</div>` : ''}${s.withdrawals > 0 ? `<div class="delta">↩ ${money(s.withdrawals)} изтеглени от фондове</div>` : ''}</div>
        </div>
        ${perDay}
      </div>`}
      ${billsCard()}
      ${subsHomeCard()}
      ${quickChips()}
      ${balancesCard(r, s)}
      <div class="grid-2 cards">
        <div class="card"><h2>Лимити</h2>${limitsHtml}</div>
        ${fundsHtml || ''}
      </div>
      ${expectedCard(r, s)}
      ${wealthCard()}
      <div class="card"><div class="row between"><h2 style="margin:0">Последни записи</h2><a href="#/entries" class="small">Всички ›</a></div>
        ${recent.length ? `<ul class="list">${recent.map(recordRow).join('')}</ul>` : empty('✍️', hasData ? 'Няма записи за този период.' : 'Добави първия си запис с бутона „+“.')}
      </div></div>`;
  }

  return `<div class="header"><h1>Бюджет</h1><span class="row" style="gap:6px"><button class="icon-btn" data-action="go-search" aria-label="Търси в записите" title="Търси в записите">🔍</button><button class="btn sm" data-action="qr-quick">📷 Бележка</button><button class="btn sm" data-action="open-table">▦ Таблица</button><a href="#/settings" class="icon-btn only-mobile" aria-label="Настройки" style="text-decoration:none">⚙️</a></span></div>
    ${periodBar(r)}
    ${reviewHomeCard()}
    ${expRemindHtml()}
      ${reconRemindCard()}
    ${needBackup ? `<div class="warnbox">${lb ? 'Последното резервно копие е отпреди повече от 30 дни.' : 'Още нямаш резервно копие на данните.'} <button class="link-btn" data-action="backup">Направи сега</button></div>` : ''}
    <div class="card">
      <div class="row between"><span class="muted small">Свободен остатък</span><span class="row small muted" style="gap:6px">Спестявания ${seg('home-mode', mode, [['separate', 'Отделно'], ['included', 'Включени']])}</span></div>
      <div class="big num ${s.free < 0 ? 'neg' : ''}">${money(s.free)}</div>
      <div class="kpis">
        <div class="kpi"><div class="k">Приходи</div><div class="v num pos">${money(s.income)}</div>${upLine(upInc, s.income).replace('предстоят', 'очакват се')}</div>
        <div class="kpi"><div class="k">${mode === 'included' ? 'Разходи + спест.' : 'Разходи'}</div><div class="v num neg">${money(shownExp)}</div>
          ${upLine(upExp, shownExp)}${planLine(s)}
          ${delta !== null ? `<div class="delta ${delta > 0 ? 'neg' : 'pos'}">${delta > 0 ? '▲' : '▼'} ${Math.abs(delta)}% спрямо предходния</div>` : ''}</div>
        <div class="kpi"><div class="k">Спестени</div><div class="v num sav">${money(s.savings)}</div>
          ${s.income > 0 ? `<div class="delta muted">${Math.round((s.savings / s.income) * 100)}% от приходите</div>` : ''}${s.withdrawals > 0 ? `<div class="delta muted">↩ ${money(s.withdrawals)} изтеглени от фондове</div>` : ''}</div>
      </div>
    </div>
    ${billsCard()}
    ${subsHomeCard()}
    ${balancesCard(r, s)}
    <div class="grid-2 cards">
      <div class="card"><h2>Лимити</h2>${limitsHtml}</div>
      ${fundsHtml || ''}
    </div>
    ${expectedCard(r, s)}
    ${wealthCard()}
    <div class="card"><div class="row between"><h2 style="margin:0">Последни записи</h2><a href="#/entries" class="small">Всички ›</a></div>
      ${recent.length ? `<ul class="list">${recent.map(recordRow).join('')}</ul>` : empty('✍️', hasData ? 'Няма записи за този период.' : 'Добави първия си запис с бутона „+“.')}
    </div>`;
}

// Начален екран „Със скала“: остатъкът с кръгова скала (каква част от приходите е похарчена) и приход → разходи / спестени.
function gaugeHome({ s, mode, shownExp, delta, left, spentP, upLine, upInc, upExp }) {
  const nice = (v) => money(v).replace(/([.,]\d\d\D*)$/, '<small>$1</small>');
  const p = Math.max(0, Math.min(100, spentP || 0)), a = ((135 + 2.7 * p) * Math.PI) / 180;
  const arc = 'M21.82 98.18A54 54 0 1 1 98.18 98.18';
  return `<div class="card g-hero">
      <div class="g-main"><div class="small muted">Свободен остатък</div>
        <div class="g-big num ${s.free < 0 ? 'neg' : ''}">${nice(s.free)}</div>
        <div class="small muted">след разходи и спестявания</div>
        ${left > 0 ? `<span class="g-pill">${left === 1 ? 'Остава 1 ден' : `Остават ${left} дни`}</span>` : ''}</div>
      <div class="gauge" role="img" aria-label="${spentP === null ? 'Няма приходи за периода' : `${mode === 'included' ? 'Похарчени и спестени' : 'Похарчени'} ${spentP}% от приходите`}"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="g-grad" x1="0" y1="1" x2="1" y2="0"><stop class="g-s1"/><stop class="g-s2" offset="1"/></linearGradient></defs>
          <path class="g-track" d="${arc}"/>${p > 0 ? `<path class="g-fill" d="${arc}" pathLength="100" stroke-dasharray="${p} 200"/><circle class="g-dot" cx="${(60 + 54 * Math.cos(a)).toFixed(2)}" cy="${(60 + 54 * Math.sin(a)).toFixed(2)}" r="6"/>` : ''}</svg>
        <div><b class="num">${spentP === null ? '—' : spentP + '%'}</b><span>${mode === 'included' ? 'разх. + спест.' : 'похарчени'}</span></div></div>
    </div>
    <div class="card"><div class="row between wrap" style="gap:8px;margin-bottom:12px"><h2 style="margin:0">Движение</h2><span class="row small muted" style="gap:6px">Спестявания ${seg('home-mode', mode, [['separate', 'Отделно'], ['included', 'Включени']])}</span></div>
      <div class="flow-box flow-in"><div class="k">Приходи</div><div class="g-mid num pos">${nice(s.income)}</div>${upLine(upInc, s.income).replace('предстоят', 'очакват се')}</div>
      <svg class="flow-line" viewBox="0 0 320 26" preserveAspectRatio="none" aria-hidden="true"><path class="fe" d="M160 0V12H90Q80 12 80 20V26"/><path class="fs" d="M160 12H230Q240 12 240 20V26"/></svg>
      <div class="flow-two">
        <div class="flow-box"><div class="k neg">${mode === 'included' ? 'Разходи + спест.' : 'Разходи'}</div><div class="g-mid num neg">${nice(shownExp)}</div>${upLine(upExp, shownExp)}${planLine(s)}
          ${delta !== null ? `<div class="delta muted">${delta > 0 ? '▲' : '▼'} ${Math.abs(delta)}% спрямо предходния</div>` : ''}</div>
        <div class="flow-box"><div class="k sav">Спестени</div><div class="g-mid num sav">${nice(s.savings)}</div>${s.income > 0 ? `<div class="delta muted">${Math.round((s.savings / s.income) * 100)}% от приходите</div>` : ''}${s.withdrawals > 0 ? `<div class="delta muted">↩ ${money(s.withdrawals)} изтеглени от фондове</div>` : ''}</div>
      </div></div>`;
}

// Бърз разход: най-честите търговци/категории от последните 90 дни — едно докосване отваря записа попълнен.
// Категория, свързана с фонд („Касичка“), отваря направо вноска във фонда; броят се и вноските, за да остане бутонът.
function quickChips() {
  const from = addDays(today(), -90), m = new Map();
  const addFund = (f) => { const k = '@' + f.id, x = m.get(k) || { n: 0, f }; x.n++; m.set(k, x); };
  const quickFund = (f) => !!f && !f.archived && (f.name.trim().toLowerCase() === 'касичка' || S.categories.some((c) => c.fundId === f.id));
  for (const o of S.fundOps) if (o.type === 'deposit' && o.date >= from && o.date <= today() && quickFund(fund(o.fundId))) addFund(fund(o.fundId));
  for (const t of S.transactions) {
    if (t.type !== 'expense' || t.recurringId || t.fromOp || t.date < from || t.date > today() || (t.splits && t.splits.length > 1)) continue;
    const c = cat(t.categoryId); if (!c) continue;
    const lf = c.fundId && fund(c.fundId); if (quickFund(lf)) { addFund(lf); continue; }
    if (c.archived) continue;
    const merchant = (t.merchant || '').trim(), key = merchant ? merchant.toLowerCase() : '#' + c.id;
    const x = m.get(key) || { n: 0, merchant, c }; x.n++; m.set(key, x);
  }
  const top = [...m.values()].sort((a, b) => b.n - a.n).slice(0, 7);
  return `<div class="card"><h2>Бърз разход</h2><div class="chips quick">${top.map((x) => x.f ? `<button type="button" class="chip" data-action="quick-fund" data-id="${x.f.id}">${ico(x.f.icon, x.f.color)} ${esc(x.f.name)}</button>` : `<button type="button" class="chip" data-action="quick-add" data-cat="${x.c.id}" data-m="${esc(x.merchant)}">${ico(x.c.icon, x.c.color)} ${esc(x.merchant || x.c.name)}</button>`).join('')}<button type="button" class="chip add" data-action="new-entry">＋ Друг</button></div>
    ${top.length ? '' : '<p class="hint">Тук ще се появят най-честите ти разходи, за да ги въвеждаш с едно докосване.</p>'}</div>`;
}

// Напомняне: повтарящите се сметки от текущия месец, които са без сума (неплатени) или наближават (до 5 дни).
function upcomingBills() {
  const r = periodRange(0), T = today(), lim = addDays(T, 5);
  return txIn(r).filter((t) => t.recurringId && t.type === 'expense' && inR(t.date, r) && (t.amount ? t.date >= T && t.date <= lim : t.date <= lim)).sort(byDateAsc);
}
function billsCard() {
  if (UI.offset !== 0) return '';
  const list = upcomingBills();
  if (!list.length) return '';
  const T = today(), days = (n) => `${n} ${n === 1 ? 'ден' : 'дни'}`;
  return `<div class="card bills"><div class="row between"><h2 style="margin:0">🔔 Плащания</h2><a href="#/settings/recurring" class="small">Сметки ›</a></div>
    <ul class="list">${list.slice(0, 6).map((t) => {
      const c = cat(t.categoryId) || { icon: '❔', color: '#475569' }, b = (S.recurring || []).find((x) => x.id === t.recurringId);
      const dd = Math.round((parseD(t.date) - parseD(T)) / 86400000);
      const when = !t.amount && !b?.day ? '<span class="tag soon">чака сума</span>' : dd < 0 ? `<span class="tag late">просрочено ${days(-dd)}</span>` : dd === 0 ? '<span class="tag late">днес</span>' : `<span class="tag soon">след ${days(dd)} · ${dmy(t.date).slice(0, 5)}</span>`;
      return `<li class="item" data-action="edit-entry" data-id="${t.id}">${badge(c.icon, c.color)}<div class="grow"><div class="t">${esc(t.merchant || catName(t.categoryId))}</div><div class="s">${when}${t.amount ? '' : ' въведи сумата, когато платиш'}</div></div>${t.amount ? `<span class="num">${money(t.amount)}</span>` : '<span class="nosum">без сума</span>'}</li>`;
    }).join('')}</ul>${list.length > 6 ? `<p class="hint" style="margin-bottom:0">…и още ${list.length - 6} в Записи.</p>` : ''}</div>`;
}

// ---------- Очаквани приходи: редовни (по категории) и еднократни (S.expectedInc) ----------
// Еднократните не влизат в сумите, докато не се отбележат като получени (тогава стават обикновен приход).
const EXP = () => (S.expectedInc = S.expectedInc || []);
const daysFrom = (d) => Math.round((parseD(d) - parseD(today())) / 86400000);
function expWhen(x) {
  const dd = daysFrom(x.date);
  return dd > 0 ? `<span class="tag soon">след ${nDays(dd)} · ${dmy(x.date).slice(0, 5)}</span>` : dd === 0 ? '<span class="tag soon">днес</span>' : `<span class="tag ${dd < -30 ? 'late' : 'soon'}">закъснява ${nDays(-dd)}</span>`;
}
const expInPeriod = (r) => EXP().filter((x) => inR(x.date, r));
function expectedCard(r, s) {
  const cur = r.offset === 0;
  const regular = orderedCats('income').filter((c) => c.expected > 0);
  const once = (cur ? [...EXP()] : expInPeriod(r)).sort(byDateAsc);
  if (!cur && !regular.length && !once.length) return '';
  const got = (c) => round2((c.parentId ? s.byCat[c.id] : s.byTop[c.id]) || 0);
  const regHtml = regular.map((c) => {
    const g = got(c), p = g / c.expected;
    const st = p >= 1 ? '✅ получен' : g > 0 ? 'частично' : 'още не е постъпил';
    return `<div class="limit-row"><div class="row between"><span>${ico(c.icon, c.color)} ${esc(c.name)} <span class="small muted">· ${st}</span></span><span class="num small">${money(g)} / ${money(c.expected)}</span></div>
      <div class="bar"><span style="width:${Math.min(100, p * 100)}%"></span></div></div>`;
  }).join('');
  const onceHtml = once.length ? `<ul class="list">${once.map((x) => { const c = cat(x.categoryId) || { icon: '💰', color: '#15803d' }; return `<li class="item" data-action="exp-edit" data-id="${x.id}">${badge(c.icon, c.color)}<div class="grow"><div class="t">⏳ ${esc(x.name)}</div><div class="s">${expWhen(x)}</div></div>
      <div style="text-align:right"><div class="num pos">${money(x.amount)}</div><button class="link-btn small" data-action="exp-got" data-id="${x.id}">✓ Получен</button></div></li>`; }).join('')}</ul>` : '';
  return `<div class="card expected"><div class="row between"><h2 style="margin:0">Очаквани приходи</h2>${cur ? '<button class="btn sm" data-action="exp-new">＋ Очакван приход</button>' : ''}</div>
    ${regHtml}${regular.length && once.length ? '<div class="small muted" style="margin:14px 0 0;font-weight:600">Еднократни</div>' : ''}${onceHtml}
    ${!regular.length && !once.length ? '<p class="small muted" style="margin:8px 0 0">Добави очакван приход — бонус, връщане на данък, пари, които ти дължат. Виждаш го тук, но не влиза в сумите, докато не го отбележиш като получен.</p>' : ''}
    ${cur && !regular.length ? '<p class="hint" style="margin-bottom:0">За редовни приходи (заплата) задай „Очаквана месечна сума“ в <button class="link-btn" data-action="exp-cats">категорията</button>.</p>' : ''}</div>`;
}
// Напомняне: еднократен очакван приход, който закъснява с повече от месец и още не е отбелязан като получен
function expRemindHtml() {
  if (UI.offset !== 0) return '';
  const T = today(), late = EXP().filter((x) => daysFrom(x.date) < -30 && !(x.snooze && x.snooze > T)).sort(byDateAsc);
  return late.map((x) => `<div class="warnbox exp-remind">⏰ Очакваният приход <b>„${esc(x.name)}“</b> (${money(x.amount)}) трябваше да дойде на ${dmy(x.date)} — получи ли го?
    <div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn sm primary" data-action="exp-got" data-id="${x.id}">✓ Получен</button><button class="btn sm" data-action="exp-snooze" data-id="${x.id}">Още чакам</button><button class="btn sm" data-action="exp-drop" data-id="${x.id}">Няма да дойде</button></div></div>`).join('');
}
function openExp(id) {
  const x = id ? EXP().find((e) => e.id === id) : null;
  const def = x?.categoryId || S.categories.find((c) => c.type === 'income' && !c.archived && c.name === 'Бонуси и премии')?.id || S.categories.find((c) => c.type === 'income' && !c.archived)?.id || '';
  F = { form: 'exp', id: x?.id || null };
  openSheet(`${sheetHead(x ? 'Очакван приход' : 'Нов очакван приход')}
    <label class="field"><span>Какво (напр. бонус, данъчно връщане)</span><input class="input" id="e-name" value="${esc(x?.name || '')}" autocomplete="off"></label>
    <label class="field"><span>Сума</span><input class="input num" id="e-amount" inputmode="decimal" value="${esc(x ? fmtInput(x.amount) : '')}"></label>
    <label class="field"><span>Категория</span>${catSelect('income', def, 'id="e-cat"')}</label>
    <label class="field"><span>Кога се очаква</span><input class="input" id="e-date" type="date" value="${esc(x?.date || today())}"></label>
    <p class="hint">Не влиза в приходите, докато не натиснеш „✓ Получен“. Ако закъснее с повече от месец, ще ти напомня на началния екран.</p>
    <div class="sheet-actions">${x ? '<button class="btn danger" data-action="exp-del">Изтрий</button><button class="btn" data-action="exp-got" data-id="' + x.id + '">✓ Получен</button>' : ''}<button class="btn primary" data-action="exp-save">Запази</button></div>`);
  if (!x) setTimeout(() => $('#e-name')?.focus(), 60);
}
function saveExp() {
  const name = $('#e-name').value.trim(), amount = parseAmt($('#e-amount').value), categoryId = $('#e-cat').value, date = $('#e-date').value;
  if (!name) { toast('Въведи какво очакваш'); return; }
  if (!(amount > 0)) { toast('Невалидна сума'); return; }
  if (!categoryId) { toast('Избери категория'); return; }
  if (!date) { toast('Избери дата'); return; }
  const x = F.id && EXP().find((e) => e.id === F.id);
  if (x) Object.assign(x, { name, amount, categoryId, date, snooze: null }); else EXP().push({ id: uid(), ts: Date.now(), name, amount, categoryId, date });
  save(); closeSheet(); render(); toast('Запазено ✓');
}
function openExpGot(id) {
  const x = EXP().find((e) => e.id === id);
  if (!x) return;
  F = { form: 'expGot', id };
  openSheet(`${sheetHead('Получен приход')}
    <p class="small" style="margin:0">⏳ <b>${esc(x.name)}</b> · ${esc(catName(x.categoryId))}</p>
    <label class="field"><span>Получена сума</span><input class="input num" id="g-amount" inputmode="decimal" value="${esc(fmtInput(x.amount))}"></label>
    <label class="field"><span>Дата на получаване</span><input class="input" id="g-date" type="date" value="${esc(today())}"></label>
    <p class="hint">Ще се запише като обикновен приход и ще излезе от очакваните.</p>
    <div class="sheet-actions"><button class="btn primary" data-action="exp-got-save">✓ Запиши като приход</button></div>`);
}
function saveExpGot() {
  const x = EXP().find((e) => e.id === F.id);
  const amount = parseAmt($('#g-amount').value), date = $('#g-date').value || today();
  if (!x) { closeSheet(); return; }
  if (!(amount > 0)) { toast('Невалидна сума'); return; }
  const t = { id: uid(), ts: Date.now(), type: 'income', amount, categoryId: x.categoryId, splits: null, date, merchant: x.name, note: '' };
  S.transactions.push(t);
  S.expectedInc = EXP().filter((e) => e !== x);
  save(); closeSheet(); render(); flash(t.id);
  toast(`Записан приход ${money(amount)} ✓`, () => { S.transactions = S.transactions.filter((y) => y !== t); EXP().push(x); save(); render(); });
}
function dropExp(id) {
  const x = EXP().find((e) => e.id === id);
  if (!x) return;
  S.expectedInc = EXP().filter((e) => e !== x);
  save(); if (F?.form === 'exp') closeSheet(); render();
  toast('Премахнат', () => { EXP().push(x); save(); render(); });
}

// На телефона (където няма място в долното меню) — бърз достъп до Инвестиции и Личен баланс.
function wealthCard() {
  const T = invTotals(), N = nwTotals();
  return `<div class="card only-mobile"><h2>Моите финанси</h2><ul class="list">
    <li class="item" data-action="goto" data-href="#/invest">${badge('💹', '#2563eb')}<div class="grow"><div class="t">Инвестиции</div><div class="s">${T.cost > 0 ? plSpan(T.unreal, T.unreal / T.cost) : 'ETF, акции, злато, крипто'}</div></div><span class="num">${money(T.value)}</span></li>
    <li class="item" data-action="goto" data-href="#/networth">${badge('⚖️', '#0f766e')}<div class="grow"><div class="t">Личен баланс</div><div class="s">нетна стойност</div></div><span class="num">${money(N.net)}</span></li></ul></div>`;
}

// Обхват на търсенето в Записи: текущият период, всички записи или избран интервал от дати.
function entriesRange() {
  if (UI.scope === 'all') return { start: '0000-01-01', end: '9999-12-31', label: 'Всички записи' };
  if (UI.scope === 'year') { const y = new Date().getFullYear(); return { start: `${y}-01-01`, end: `${y + 1}-01-01`, label: `${y} година` }; }
  if (UI.scope === 'range') return { start: UI.from || '0000-01-01', end: UI.to ? addDays(UI.to, 1) : '9999-12-31', label: `${UI.from ? dmy(UI.from) : 'началото'} – ${UI.to ? dmy(UI.to) : 'днес'}` };
  return periodRange(UI.offset);
}
const activeFilters = () => (UI.scope !== 'period' ? 1 : 0) + (UI.minA.trim() || UI.maxA.trim() ? 1 : 0);
function filteredRecords() {
  const r = entriesRange();
  const q = UI.search.trim().toLowerCase();
  const minA = parseAmt(UI.minA), maxA = parseAmt(UI.maxA);
  return records(r).filter((x) => {
    if (isFinite(minA) && !(x.amount >= minA)) return false;
    if (isFinite(maxA) && !(x.amount <= maxA)) return false;
    if (UI.filter === 'expense' && !(x.kind === 'tx' && x.type === 'expense')) return false;
    if (UI.filter === 'income' && !(x.kind === 'tx' && x.type === 'income')) return false;
    if (UI.filter === 'savings' && x.kind !== 'fund') return false;
    if (UI.cat) {
      if (x.kind === 'fund') { if (x.fundId !== UI.cat && fund(x.fundId)?.parentId !== UI.cat) return false; }
      else if (!parts(x).some((p) => inCat(p.categoryId, UI.cat))) return false;
    }
    if (q) {
      const names = x.kind === 'fund' ? fundName(x.fundId) : parts(x).map((p) => catName(p.categoryId)).join(' ');
      const hay = [x.merchant, x.note, names, String(x.amount), fmtInput(x.amount)].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
// Сборове на намереното. При избрана категория от разделен запис се брои само нейната част.
function sumFound(list) {
  let inc = 0, exp = 0, sav = 0, plan = 0;
  for (const x of list) {
    if (x.kind === 'fund') { sav += x.type === 'deposit' ? x.amount : -x.amount; continue; }
    const a = UI.cat ? parts(x).reduce((s, p) => s + (inCat(p.categoryId, UI.cat) ? p.amount : 0), 0) : x.amount;
    if (isPlanned(x)) plan += a; else if (x.type === 'income') inc += a; else exp += a;
  }
  return { inc: round2(inc), exp: round2(exp), sav: round2(sav), plan: round2(plan) };
}
// Карта с общата сума над списъка — само при търсене, избрана категория/фонд или граници на сумата.
function foundCard(list) {
  const q = UI.search.trim(), min = UI.minA.trim(), max = UI.maxA.trim();
  if (!list.length || !(q || UI.cat || min || max)) return '';
  const t = sumFound(list), has = (f) => list.some(f);
  const rows = [
    has((x) => x.kind === 'tx' && x.type !== 'income' && !isPlanned(x)) && ['Разходи', 'neg', t.exp],
    t.plan > 0 && ['Предстоящи', 'muted', t.plan],
    has((x) => x.kind === 'tx' && x.type === 'income') && ['Приходи', 'pos', t.inc],
    has((x) => x.kind === 'fund') && ['Спестени', 'sav', t.sav],
  ].filter(Boolean);
  const crit = [q && `„${q}“`, UI.cat && (cat(UI.cat) ? catName(UI.cat) : fundName(UI.cat)), min && `от ${min} €`, max && `до ${max} €`].filter(Boolean).join(' · ');
  return `<div class="card found"><div class="grow"><div class="fc">${esc(crit)}</div><div class="small muted">${esc(entriesRange().label)} · ${list.length} ${list.length === 1 ? 'запис' : 'записа'}</div></div>
    <div class="fs">${rows.map(([k, c, v]) => `<div><span class="small muted">${rows.length > 1 ? k : `Общо ${k.toLowerCase()}`}</span> <b class="num ${c}">${money(v)}</b></div>`).join('')}</div></div>`;
}
function entriesTotals(list) {
  const { inc, exp, sav, plan } = sumFound(list);
  let more = '';
  if (UI.search.trim() && UI.scope !== 'all') { const sc = UI.scope; UI.scope = 'all'; const n = filteredRecords().length; UI.scope = sc; if (n > list.length) more = `<div class="small muted" style="margin-top:6px">Още ${n - list.length} извън избрания период. <button type="button" class="link-btn small" data-action="ent-scope" data-v="all">Търси във всички записи</button></div>`; }
  return `<div class="row wrap small muted" style="gap:14px;margin-top:10px"><span>${list.length} записа</span><span class="pos">+${money(inc)}</span><span class="neg">−${money(exp)}</span>${sav ? `<span class="sav">спест. ${money(sav)}</span>` : ''}${plan ? `<span>⏳ предстоят ${money(plan)}</span>` : ''}</div>` + more;
}
function catChips(r) {
  const s = summary(r);
  const chip = (id, icon, name, amount, color) => `<button type="button" class="chip cat-chip ${UI.cat === id ? 'on' : ''}" data-action="cat-chip" data-id="${id}">${ico(icon, color)} ${esc(name)}${amount ? ` <span class="num muted">${money(amount)}</span>` : ''}</button>`;
  const catsFor = (type) => orderedCats(type, true)
    .map((c) => ({ c, amt: round2((c.parentId ? s.byCat[c.id] : s.byTop[c.id]) || 0) }))
    .filter(({ c, amt }) => !c.archived || amt)
    .map(({ c, amt }) => chip(c.id, c.icon, c.parentId ? `› ${c.name}` : c.name, amt, c.color));
  const fundsFor = () => orderedFunds(true)
    .map((f) => ({ f, amt: f.parentId ? round2(s.byFund[f.id] || 0) : fundFlow(s, f) }))
    .filter(({ f, amt }) => !f.archived || amt)
    .map(({ f, amt }) => chip(f.id, f.icon, f.parentId ? `› ${f.name}` : f.name, amt, f.color));
  const groups = UI.filter === 'expense' ? [['', catsFor('expense')]]
    : UI.filter === 'income' ? [['', catsFor('income')]]
    : UI.filter === 'savings' ? [['', fundsFor()]]
    : [['Разходи', catsFor('expense')], ['Приходи', catsFor('income')], ['Фондове', fundsFor()]];
  const all = `<button type="button" class="chip cat-chip ${UI.cat ? '' : 'on'}" data-action="cat-chip" data-id="">Всички категории</button>`;
  return `<div class="chips" style="margin-top:10px">${all}</div>` +
    groups.filter(([, chips]) => chips.length).map(([label, chips]) => `${label ? `<div class="small muted" style="margin:10px 0 0 2px;font-weight:600">${label}</div>` : ''}<div class="chips">${chips.join('')}</div>`).join('');
}
// Календарът е за избрания месец; при търсене във „Всички записи“ / „От – до“ остава списъкът.
function entriesBody(list) { return foundCard(list) + entriesView(list); }
function entriesView(list) {
  if (S.settings.entView !== 'cal') return groupedList(list);
  if (UI.scope !== 'period') return `<p class="hint">Календарът е за един месец — при търсене в повече месеци записите са като списък.</p>${groupedList(list)}`;
  return calendarView(list, periodRange(UI.offset));
}
function calendarView(list, r) {
  const T = today(), days = {};
  for (const x of list) {
    const d = (days[x.date] = days[x.date] || { exp: 0, plan: 0, inc: 0, dep: 0, n: 0 });
    d.n++;
    if (x.kind === 'tx') { if (x.type === 'income') d.inc += x.amount; else if (isPlanned(x)) d.plan += x.amount; else d.exp += x.amount; }
    else if (x.kind === 'fund' && x.type === 'deposit') d.dep += x.amount;
  }
  // При филтър „Приходи“ клетките се оцветяват в зелено по сумата на приходите, иначе — в оранжево по разходите.
  const incMode = UI.filter === 'income', key = incMode ? 'inc' : 'exp';
  const dates = []; for (let d = r.start; d < r.end; d = addDays(d, 1)) dates.push(d);
  const valOf = (x) => (x ? (incMode ? x.inc : x.exp + x.plan) : 0); // предстоящите се виждат в клетката, но не влизат в сбора
  const max = Math.max(1, ...dates.map((d) => valOf(days[d])));
  if (!UI.calDay || !inR(UI.calDay, r)) UI.calDay = inR(T, r) ? T : '';
  const lead = (parseD(r.start).getDay() + 6) % 7; // седмицата започва в понеделник
  const short = (v) => (v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + 'х' : String(Math.round(v)));
  const cells = dates.map((d) => {
    const x = days[d], dt = parseD(d), v = valOf(x), lvl = v ? Math.round(8 + (v / max) * 42) : 0;
    const cls = ['cal-d', d === T ? 'today' : '', d > T ? 'fut' : '', d === UI.calDay ? 'sel' : ''].filter(Boolean).join(' ');
    return `<button type="button" class="${cls}" data-action="cal-day" data-v="${d}"${lvl ? ` style="--h:${lvl}%"` : ''}>
      <span class="dn">${dt.getDate()}${dt.getDate() === 1 || d === r.start ? ` <small>${MONTHS_S[dt.getMonth()]}</small>` : ''}</span>
      ${v ? `<span class="da num"><span class="full">${money(v)}</span><span class="short">${short(v)}</span></span>` : ''}
      <span class="dots">${x?.inc && !incMode ? '<i class="inc"></i>' : ''}${x?.dep ? '<i class="dep"></i>' : ''}${d > T && x ? '<i class="soon"></i>' : ''}</span></button>`;
  }).join('');
  let exp = 0, inc = 0; for (const d of dates) { exp += days[d]?.exp || 0; inc += days[d]?.inc || 0; }
  const past = dates.filter((d) => d <= T), free = past.filter((d) => !days[d]?.exp).length;
  const avg = past.length ? past.reduce((a, d) => a + (days[d]?.exp || 0), 0) / past.length : 0; // предстоящите не влизат
  const topDays = dates.filter((d) => days[d]?.[key]).sort((a, b) => days[b][key] - days[a][key]).slice(0, 3);
  const incDays = dates.filter((d) => days[d]?.inc).length;
  const sel = UI.calDay ? list.filter((x) => x.date === UI.calDay) : [];
  const hasDep = dates.some((d) => days[d]?.dep);
  return `<div class="cal-wrap"><div class="card cal${incMode ? ' incm' : ''}">
      <div class="cal-g cal-h">${['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'].map((w) => `<span>${w}</span>`).join('')}</div>
      <div class="cal-g">${'<span></span>'.repeat(lead)}${cells}</div>
      <div class="cal-leg small muted"><span><i class="sw"></i> по-тъмно = ${incMode ? 'повече приходи' : 'повече разходи'}</span>${incMode ? '' : '<span><i class="inc"></i> приход</span>'}${hasDep ? '<span><i class="dep"></i> вноска във фонд</span>' : ''}<span><i class="soon"></i> предстоящо</span></div>
      ${incMode
        ? `<div class="kpis"><div class="kpi"><div class="k">Приходи</div><div class="v num pos">${money(inc)}</div></div><div class="kpi"><div class="k">Дни с приход</div><div class="v">${incDays}</div></div><div class="kpi"><div class="k">Най-голям ден</div><div class="v num">${topDays.length ? money(days[topDays[0]].inc) : '—'}</div></div></div>`
        : `<div class="kpis"><div class="kpi"><div class="k">Разходи</div><div class="v num neg">${money(exp)}</div></div><div class="kpi"><div class="k">Средно на ден</div><div class="v num">${money(avg)}</div></div><div class="kpi"><div class="k">Дни без харчене</div><div class="v">${free}</div></div></div>`}
      ${topDays.length ? `<div class="small muted" style="margin-top:10px">${incMode ? 'Най-големи приходи' : 'Най-скъпи дни'}: ${topDays.map((d) => `<button type="button" class="link-btn small" data-action="cal-day" data-v="${d}">${parseD(d).getDate()} ${MONTHS_S[parseD(d).getMonth()]} · ${money(days[d][key])}</button>`).join(' ')}</div>` : ''}
    </div>
    <div class="cal-day">${UI.calDay ? (sel.length ? groupedList(sel) : `<div class="day-head"><span>${dayLabel(UI.calDay)}</span></div><div class="card">${empty('🌿', 'Няма записи за този ден.')}<button class="btn block" data-action="cal-add" data-v="${UI.calDay}">＋ Запис за този ден</button></div>`) : `<p class="hint">Докосни ден, за да видиш записите му.</p>`}</div></div>`;
}
function viewEntries() {
  const r = entriesRange();
  const list = filteredRecords();
  const n = activeFilters();
  const cal = S.settings.entView === 'cal';
  return `<div class="header"><h1>Записи</h1><span class="row" style="gap:6px"><button class="icon-btn" data-action="ent-view" title="${cal ? 'Покажи като списък' : 'Покажи като календар'}" aria-label="${cal ? 'Покажи като списък' : 'Покажи като календар'}">${cal ? '☰' : '📅'}</button><button class="btn sm" data-action="stmt-import">⤓ Извлечение</button><button class="btn sm" data-action="open-table">▦ Таблица</button></span></div>
    ${UI.scope === 'period' ? periodBar(r) : `<div class="period"><div class="label">${esc(r.label)}<span class="sub"><button class="link-btn small" data-action="ent-scope" data-v="period">към месеца</button></span></div></div>`}
    <div class="card">
      <div class="row" style="gap:6px"><input class="input grow" id="search" type="search" placeholder="Търси по търговец, бележка, сума…" value="${esc(UI.search)}" autocomplete="off">
        <button class="btn sm ${n ? 'primary' : ''}" data-action="ent-filters" style="flex:none">Филтри${n ? ` (${n})` : ''}</button></div>
      ${UI.showF ? `<div class="filters">
        <div class="field" style="margin-top:10px"><span>Търси в</span>${seg('ent-scope', UI.scope, [['period', 'Избрания месец'], ['year', 'Тази година'], ['all', 'Всички записи'], ['range', 'От – до']])}</div>
        ${UI.scope === 'range' ? `<div class="grid-2" style="gap:0 10px"><label class="field"><span>От дата</span><input class="input" type="date" id="ef-from" value="${esc(UI.from)}"></label><label class="field"><span>До дата</span><input class="input" type="date" id="ef-to" value="${esc(UI.to)}"></label></div>` : ''}
        <div class="grid-2" style="gap:0 10px"><label class="field"><span>Сума от</span><input class="input num" id="ef-min" inputmode="decimal" placeholder="напр. 100" value="${esc(UI.minA)}"></label><label class="field"><span>Сума до</span><input class="input num" id="ef-max" inputmode="decimal" placeholder="без горна граница" value="${esc(UI.maxA)}"></label></div>
        ${n ? `<button type="button" class="link-btn small" data-action="ent-clear" style="margin-top:8px">Изчисти филтрите</button>` : ''}</div>` : ''}
      <div style="margin-top:10px">${seg('filter', UI.filter, [['all', 'Всички'], ['expense', 'Разходи'], ['income', 'Приходи'], ['savings', 'Фондове']])}</div>
      <div id="cat-chips">${catChips(r)}</div>
      <div id="entries-totals">${entriesTotals(list)}</div>
    </div>
    <div id="entries-list">${entriesBody(list)}</div>`;
}

// ---------- Таблица на месеца (като в Excel) ----------
function viewTable() {
  const r = periodRange(UI.offset);
  const s = summary(r);
  const back = UI.tableBack || '#/';
  // Колони: всяка основна категория (за записите директно в нея) и всяка подкатегория отделно
  const cells = {}; // categoryId -> [{tx, amount, split}]
  for (const t of txIn(r)) {
    if (t.type !== 'expense' || !inR(t.date, r)) continue;
    const ps = parts(t);
    for (const p of ps) (cells[p.categoryId] = cells[p.categoryId] || []).push({ t, amount: p.amount, split: ps.length > 1 });
  }
  // Архивираните категории се показват само ако имат записи в месеца.
  // Основна категория с подкатегории има своя колона само ако има записи директно в нея.
  const shown = [];
  for (const top of topCats('expense', true)) {
    const subs = subsOf(top.id, true).filter((c) => !c.archived || cells[c.id]);
    const topVisible = cells[top.id] || (!top.archived && !subs.length);
    if (topVisible) shown.push({ c: top, parent: null });
    for (const sc of subs) shown.push({ c: sc, parent: top });
  }
  for (const k in cells) cells[k].sort((a, b) => byDateAsc(a.t, b.t));
  const rows = Math.max(0, ...shown.map(({ c }) => (cells[c.id] || []).length)) + 1;
  const colTotal = (id) => round2((cells[id] || []).reduce((a, x) => a + (isPlanned(x.t) ? 0 : x.amount), 0));

  const head = shown.map(({ c, parent }) => `<th style="--cc:${esc(c.color)}"><div class="xh">${parent ? `<span class="xp">${esc(parent.name)} ›</span>` : ''}<span>${esc(c.icon)} ${esc(c.name)}</span></div></th>`).join('');
  let body = '';
  for (let i = 0; i < rows; i++) {
    body += '<tr>' + shown.map(({ c }) => {
      const x = (cells[c.id] || [])[i];
      if (x) {
        const label = x.t.merchant || x.t.note || '';
        return `<td class="xc${isPlanned(x.t) ? ' xplan' : ''}" data-action="edit-entry" data-id="${x.t.id}" title="${esc(dayLabel(x.t.date))}${label ? ' · ' + esc(label) : ''}"><span class="xd">${isPlanned(x.t) ? '⏳ ' : ''}${x.split ? '🧾 ' : ''}${esc(label)}</span>${x.amount ? `<span class="num">${money(x.amount)}</span>` : '<span class="nosum">—</span>'}</td>`;
      }
      if (i === (cells[c.id] || []).length) return `<td class="xc xadd" data-action="table-add" data-cat="${c.id}" aria-label="Нов разход в ${esc(catName(c.id))}">＋</td>`;
      return '<td class="xc xe"></td>';
    }).join('') + '</tr>';
  }
  const foot = shown.map(({ c }) => `<td class="num">${colTotal(c.id) ? money(colTotal(c.id)) : '—'}</td>`).join('');

  // Странични блокове
  const inc = txIn(r).filter((t) => t.type === 'income' && inR(t.date, r)).sort(byDateAsc);
  const ops = S.fundOps.filter((o) => (o.type === 'deposit' || o.type === 'withdraw') && inR(o.date, r)).sort(byDateAsc);
  const b = balancesFor(r);
  const bt = balTotal(b);
  const line = (l, v, attrs = '', cls = '') => `<div class="xrow ${cls}" ${attrs}><span>${l}</span><span class="num">${v}</span></div>`;
  // Еднократни очаквани приходи с дата в периода — бледи, с ⏳; не влизат в общата сума
  const pend = expInPeriod(r).sort(byDateAsc);
  const pendHtml = pend.map((x) => line(`⏳ ${esc(cat(x.categoryId)?.icon || '')} ${esc(catName(x.categoryId))} <span class="muted">· ${esc(x.name)} · очаква се ${dmy(x.date).slice(0, 5)}</span>`, money(x.amount), `data-action="exp-edit" data-id="${x.id}"`, 'click pend')).join('');
  const incHtml = inc.map((t) => line(`${esc(cat(t.categoryId)?.icon || '')} ${esc(catName(t.categoryId))}${t.merchant || t.note ? ` <span class="muted">· ${esc(t.merchant || t.note)}</span>` : ''}`, t.amount ? money(t.amount) : 'без сума', `data-action="edit-entry" data-id="${t.id}"`, 'click')).join('');
  // Фондове: начално салдо, добавка през месеца и наличност в края — за всеки фонд (подфондовете с отстъп)
  const fRows = orderedFunds(true).map((f) => ({ f, m: fundMonth(f, r) })).filter(({ f, m }) => !f.archived || m.start || m.add || m.end);
  const fTot = fRows.filter(({ f }) => !f.parentId).reduce((a, { m }) => ({ start: a.start + m.start, add: a.add + m.add, end: a.end + m.end }), { start: 0, add: 0, end: 0 });
  const addTxt = (v) => (v ? (v > 0 ? '+' : '−') + money(Math.abs(v)) : '—');
  const fundsTable = fRows.length ? `<table class="xft"><thead><tr><th>Фонд</th><th>Нач. салдо</th><th>Добавка</th><th>Наличност</th></tr></thead><tbody>
      ${fRows.map(({ f, m }) => `<tr data-action="goto" data-href="#/fund/${f.id}" class="${f.parentId ? 'sub' : ''}"><td title="${esc(fundName(f.id))}">${f.parentId ? '› ' : ''}${esc(f.icon)} ${esc(f.name)}</td><td class="num">${money(m.start)}</td><td class="num sav">${addTxt(m.add)}</td><td class="num"><b>${money(m.end)}</b></td></tr>`).join('')}
    </tbody><tfoot><tr><td>Общо</td><td class="num">${money(round2(fTot.start))}</td><td class="num sav">${addTxt(round2(fTot.add))}</td><td class="num">${money(round2(fTot.end))}</td></tr></tfoot></table>` : '';
  const accs = (S.accounts || []).filter((a) => !a.archived || (b && b[a.id] != null));

  return `<div class="header"><a href="${esc(back)}" class="link-btn" style="text-decoration:none">‹ Назад</a><h1 style="margin:0">Таблица</h1><span style="width:60px"></span></div>
    ${periodBar(r)}
    <div class="xwrap">
      <div class="xmain card">
        <div class="row between" style="margin-bottom:8px"><h2 style="margin:0">Разходи</h2><span class="num neg" style="font-weight:700">${money(s.expense)}</span></div>
        <div class="xscroll"><table class="xt">
          <thead><tr>${head}</tr></thead>
          <tbody>${body}</tbody>
          <tfoot><tr>${foot}</tr></tfoot>
        </table></div>
        <p class="hint" style="margin-bottom:0">Натисни сума, за да я промениш, или ＋ под категория, за да добавиш разход в нея.</p>
      </div>
      <div class="xside">
        <div class="card"><div class="row between"><h2 style="margin:0">Наличност в началото</h2><button class="btn sm" data-action="edit-balances">${b ? 'Промени' : 'Въведи'}</button></div>
          <div class="xlist">${b ? accs.map((a) => line(`${esc(a.icon)} ${esc(a.name)}`, b[a.id] != null ? money(b[a.id]) : '—')).join('') : '<p class="small muted">Не са въведени.</p>'}</div>
          ${b ? line('Общо', money(bt), '', 'xtot') : ''}</div>
        <div class="card"><div class="row between"><h2 style="margin:0">Към фондове</h2><button class="btn sm" data-action="new-op" data-type="deposit">＋</button></div>
          <div class="xlist">${fundsTable || '<p class="small muted">Няма фондове.</p>'}</div>
          <p class="hint" style="margin-bottom:0">Добавка = вноските през месеца (вкл. разходите в „Касичка“) минус тегленията. Наличността е към края на месеца.</p></div>
        <div class="card"><div class="row between"><h2 style="margin:0">Приходи</h2><button class="btn sm" data-action="table-add-income">＋</button></div>
          <div class="xlist">${incHtml || (pend.length ? '' : '<p class="small muted">Няма приходи.</p>')}${pendHtml}</div>
          ${line('Общо', money(s.income), '', 'xtot pos')}</div>
        <div class="card"><h2>Обобщение</h2>
          ${line('Приходи', money(s.income), '', 'pos')}
          ${line('Разходи', '−' + money(s.expense), '', 'neg')}
          ${line('Към фондове (нето)', (s.savings < 0 ? '+' : '−') + money(Math.abs(s.savings)), '', 'sav')}
          ${line('Свободен остатък', money(s.free), '', 'xtot ' + (s.free < 0 ? 'neg' : ''))}
          ${s.planned > 0 ? line('⏳ Предстоящи сметки (не са включени)', money(s.planned)) : ''}
          ${b ? line('Очаквано в края', money(round2(bt + s.free - s.planned)), '', 'xtot') : ''}</div>
      </div>
    </div>`;
}

// --- Графики ---
function donutSvg(slices, centerTop, centerBottom) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  const R = 15.9155, C = 100;
  let off = 25, arcs = '';
  if (total > 0) for (const s of slices) {
    const len = (s.value / total) * C;
    arcs += `<circle r="${R}" cx="21" cy="21" fill="none" stroke="${esc(s.color)}" stroke-width="5" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${off}"><title>${esc(s.label)}: ${money(s.value)}</title></circle>`;
    off -= len;
  }
  return `<svg class="donut" viewBox="0 0 42 42" role="img" aria-label="Разпределение"><circle r="${R}" cx="21" cy="21" fill="none" stroke="var(--surface-2)" stroke-width="5"/>${arcs}
    <text x="21" y="20" text-anchor="middle" style="font-size:3px;fill:var(--muted)">${esc(centerTop)}</text>
    <text x="21" y="25" text-anchor="middle" style="font-size:4.2px;font-weight:700;fill:var(--text)">${esc(centerBottom)}</text></svg>`;
}
function barsSvg(groups, series, opt = {}) {
  // С opt.labels над всяка група колони се пише сумата хоризонтално; при няколко серии — една под друга, в цвета на серията.
  // Шрифтът е колкото позволява ширината на колоната (за да се чете и на телефон)
  const maxChars = Math.max(1, ...groups.flatMap((g) => series.map((s) => Math.round(Math.max(0, g[s.key] || 0)).toLocaleString('bg-BG').length)));
  const fs = Math.round(Math.min(24, ((640 - 16) / groups.length) * 0.95 / (maxChars * 0.6))), lh = fs + 3;
  const W = 640, H = 240 + (opt.labels ? lh * series.length : 0), padL = 8, padB = 34, padT = opt.labels ? 8 + lh * series.length : 10;
  const max = Math.max(1, ...groups.flatMap((g) => series.map((s) => g[s.key] || 0)));
  const gw = (W - padL * 2) / groups.length;
  const bw = Math.min(30, (gw - 12) / series.length);
  let out = '';
  for (let i = 0; i <= 3; i++) { const y = padT + ((H - padB - padT) * i) / 3; out += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="var(--border)" stroke-width="1"/>`; }
  groups.forEach((g, gi) => {
    const x0 = padL + gi * gw + (gw - bw * series.length - 2 * (series.length - 1)) / 2;
    let hMax = 0;
    series.forEach((s, si) => {
      const v = Math.max(0, g[s.key] || 0);
      const h = ((H - padB - padT) * v) / max;
      hMax = Math.max(hMax, h);
      out += `<rect x="${x0 + si * (bw + 2)}" y="${H - padB - h}" width="${bw}" height="${Math.max(h, v > 0 ? 1 : 0)}" rx="3" fill="${s.color}"><title>${esc(g.label)} · ${s.label}: ${money(v)}</title></rect>`;
    });
    if (opt.labels) {
      const vals = series.map((s) => ({ s, v: Math.max(0, g[s.key] || 0) })).filter((x) => x.v > 0), cx = padL + gi * gw + gw / 2;
      vals.forEach((x, k) => {
        const y = H - padB - hMax - 5 - (vals.length - 1 - k) * lh;
        out += `<text x="${cx}" y="${y}" text-anchor="middle" style="font-size:${fs}px;font-weight:600;fill:${series.length > 1 ? x.s.color : 'var(--text)'}">${Math.round(x.v).toLocaleString('bg-BG')}</text>`;
      });
    }
    out += `<text x="${padL + gi * gw + gw / 2}" y="${H - 6}" text-anchor="middle">${esc(g.label)}</text>`;
    // opt.tap(g, s) → data-атрибути: ивицата на месеца (колона, сума и име) се натиска; при няколко серии е разделена поравно
    if (opt.tap) series.forEach((s, si) => {
      const tap = opt.tap(g, s), tw = gw / series.length;
      if (tap) out += `<rect class="tap" x="${padL + gi * gw + si * tw}" y="0" width="${tw}" height="${H}" rx="8" ${tap}><title>${esc(g.label)} · ${s.label}: ${money(g[s.key] || 0)}</title></rect>`;
    });
  });
  const legend = series.map((s) => `<span class="row small" style="gap:5px"><span class="dot" style="background:${s.color}"></span>${s.label}</span>`).join('');
  return `<svg class="bars-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Сравнение по периоди">${out}</svg><div class="row wrap" style="gap:14px;margin-top:6px">${legend}</div>
    <div class="small muted" style="margin-top:4px">Максимум: ${money(max)}</div>`;
}
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// ---------- Месечен преглед ----------
const pctNum = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(Math.round(x * 100))}%`;
function monthReview(r) {
  const s = summary(r);
  const txs = S.transactions.filter((t) => inR(t.date, r));
  if (!txs.length) return null;
  const prev = [];
  for (let i = 1; i <= 6; i++) { const ps = summary(periodRange(r.offset - i)); if (ps.income || ps.expense) prev.push(ps); }
  const avg = (f) => (prev.length ? prev.reduce((a, p) => a + f(p), 0) / prev.length : null);
  const avgExp = avg((p) => p.expense), avgInc = avg((p) => p.income);
  const rate = s.income > 0 ? s.savings / s.income : null;
  const avgRate = avg((p) => (p.income > 0 ? p.savings / p.income : 0));
  // категории със съществена разлика спрямо средното
  const dev = topCats('expense', true).map((c) => {
    const cur = round2(s.byTop[c.id] || 0), a = avg((p) => p.byTop[c.id] || 0) || 0;
    return { c, cur, a, diff: round2(cur - a) };
  }).filter((x) => prev.length && Math.abs(x.diff) >= Math.max(20, x.a * 0.2)).sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff)).slice(0, 5);
  // търговци
  const mm = {};
  for (const t of txs) if (t.type === 'expense' && t.merchant) { const k = t.merchant.trim().toLowerCase(); (mm[k] ||= { name: t.merchant.trim(), sum: 0, n: 0 }); mm[k].sum += t.amount; mm[k].n++; }
  const merchants = Object.values(mm).sort((a, b) => b.sum - a.sum).slice(0, 5);
  const big = txs.filter((t) => t.type === 'expense' && t.amount > 0 && !isPlanned(t)).sort((a, b) => b.amount - a.amount).slice(0, 3);
  const over = orderedCats('expense').filter((c) => c.limit > 0 && ((c.parentId ? s.byCat[c.id] : s.byTop[c.id]) || 0) > c.limit);
  const ly = summary(periodRange(r.offset - 12));
  const noAmt = txs.filter((t) => !t.amount).length;
  return { s, prevN: prev.length, avgExp, avgInc, rate, avgRate, dev, merchants, big, over, ly, noAmt, n: txs.length };
}
function reviewCard(r) {
  const R = monthReview(r);
  if (!R) return '';
  const { s } = R;
  const cmp = (cur, a, goodUp) => (a ? `<div class="delta ${Math.abs(cur - a) / a < 0.01 ? 'muted' : (cur - a > 0) === goodUp ? 'pos' : 'neg'}">${Math.abs(cur - a) / a < 0.01 ? 'колкото обичайно' : pctNum((cur - a) / a) + ' спрямо средното'}</div>` : '');
  const kpi = (k, v, cls, extra = '') => `<div class="kpi"><div class="k">${k}</div><div class="v num ${cls}">${v}</div>${extra}</div>`;
  const points = [];
  if (R.over.length) points.push(`⚠️ Превишени лимити: ${R.over.map((c) => `<b>${esc(c.name)}</b>`).join(', ')}`);
  if (R.big.length) points.push(`💸 ${R.big.length > 1 ? `Най-големите ${R.big.length} разхода` : 'Най-голям разход'}:${R.big.map((t) => `<div class="xrow" data-action="edit-entry" data-id="${t.id}" style="cursor:pointer;padding-left:22px"><span>${esc(t.merchant || catName(t.categoryId))} <span class="small muted">${dmy(t.date)}</span></span><b class="num">${money(t.amount)}</b></div>`).join('')}`);
  if (R.ly.expense > 0) points.push(`📅 Същият месец миналата година: разходи ${money(R.ly.expense)} (${pctNum((s.expense - R.ly.expense) / R.ly.expense)})`);
  if (s.planned > 0) points.push(`⏳ Предстоящи сметки: ${money(s.planned)} — още не са включени в разходите`);
  if (R.noAmt) points.push(`✏️ ${R.noAmt} запис(а) без сума — <a href="#/entries">допълни ги</a>`);
  return `<div class="card review"><h2>Преглед — ${esc(r.label)}</h2>
    <div class="kpis" style="margin-top:0">${kpi('Приходи', money(s.income), 'pos', cmp(s.income, R.avgInc, true))}${kpi('Разходи', money(s.expense), 'neg', cmp(s.expense, R.avgExp, false))}
      ${kpi('Спестени', R.rate !== null ? Math.round(R.rate * 100) + '%' : '—', 'sav', R.avgRate !== null && R.rate !== null ? `<div class="delta muted">средно ${Math.round(R.avgRate * 100)}%</div>` : '')}</div>
    ${R.dev.length ? `<h3>Спрямо обичайното${R.prevN < 6 ? ` <span class="small muted">(средно за ${R.prevN} мес.)</span>` : ''}</h3>${R.dev.map((x) => `<div class="xrow" data-action="goto" data-href="#/entries?cat=${x.c.id}" style="cursor:pointer"><span>${esc(x.c.icon)} ${esc(x.c.name)} <span class="small muted">${money(x.cur)} при средно ${money(x.a)}</span></span><span class="num ${x.diff > 0 ? 'neg' : 'pos'}">${x.diff > 0 ? '▲' : '▼'} ${money(Math.abs(x.diff))}${x.a ? ` (${pctNum(x.diff / x.a)})` : ''}</span></div>`).join('')}`
      : R.prevN ? `<p class="small muted">Няма категории със съществена разлика спрямо средното. 👍</p>` : `<p class="small muted">Сравнението със средното ще се появи, щом има поне един предходен месец с данни.</p>`}
   ${points.length ? `<div class="review-pts">${points.map((p) => `<div>${p}</div>`).join('')}</div>` : ''}</div>`;
}
// Карта на Начало в първите дни на месеца
function reviewHomeCard() {
  if (UI.offset !== 0) return '';
  const cur = periodRange(0), pr = periodRange(-1);
  if (today() > addDays(cur.start, 9) || S.settings.reviewSeen === pr.start) return '';
  if (!S.transactions.some((t) => inR(t.date, pr))) return '';
  const s = summary(pr);
  return `<div class="card review-home"><div class="row between"><div><div class="t" style="font-weight:700">📋 Прегледът за ${esc(pr.label)} е готов</div><div class="small muted">Разходи ${money(s.expense)} · спестени ${s.income > 0 ? Math.round((s.savings / s.income) * 100) + '%' : money(s.savings)}</div></div>
    <span class="row" style="gap:6px"><button class="btn sm primary" data-action="review-open">Виж</button><button class="icon-btn" data-action="review-hide" aria-label="Скрий">✕</button></span></div></div>`;
}
// ---------- Годината в числа (отваря се само от бутон в Отчети) ----------
const dLong = (d) => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
const nDays = (n) => `${n} ${n === 1 ? 'ден' : 'дни'}`;
const yearsWithData = () => { const T = today().slice(0, 4); return [...new Set(S.transactions.filter((t) => t.amount > 0).map((t) => t.date.slice(0, 4)))].filter((y) => y >= '2000' && y <= T).sort().reverse(); };
function yearStats(y) {
  const T = today(), ys = `${y}-01-01`, ye = `${Number(y) + 1}-01-01`;
  const partial = T < ye, end = partial ? addDays(T, 1) : ye;
  const txs = S.transactions.filter((t) => t.date >= ys && t.date < end && t.amount > 0);
  if (!txs.length) return null;
  const first = txs.reduce((a, t) => (t.date < a ? t.date : a), end);
  const start = first <= addDays(ys, 14) ? ys : first;
  const days = Math.round((parseD(end) - parseD(start)) / 86400000);
  if (days < 28 || txs.length < 10) return { tooEarly: true };
  const r = { start, end }, s = summary(r);
  // Същият период на предходната година — само ако тогава вече е имало записи
  const py = String(Number(y) - 1), pr = { start: py + start.slice(4), end: partial ? py + end.slice(4) : ys };
  const hadPrev = S.transactions.some((t) => t.date <= addDays(pr.start, 14) && t.amount > 0);
  const ps = hadPrev ? summary(pr) : null;
  // По месеци
  const curM = T.slice(0, 7), months = [];
  for (let m = 1; m <= 12; m++) {
    const k = `${y}-${String(m).padStart(2, '0')}`;
    const v = round2((M().byMonth.get(k) || []).reduce((a, t) => a + (t.type === 'expense' ? t.amount : 0), 0));
    months.push({ m: m - 1, v, st: k > curM ? 'fut' : k === curM ? 'cur' : k < start.slice(0, 7) ? 'none' : 'done' });
  }
  const done = months.filter((x) => x.st === 'done' && x.v > 0);
  const hi = done.length >= 2 ? done.reduce((a, x) => (x.v > a.v ? x : a)) : null;
  const lo = done.length >= 2 ? done.reduce((a, x) => (x.v < a.v ? x : a)) : null;
  // Търговци
  const exp = txs.filter((t) => t.type === 'expense');
  const mm = new Map();
  for (const t of exp) {
    const n = (t.merchant || '').trim(); if (!n) continue;
    const k = n.toLowerCase(), x = mm.get(k) || { name: n, sum: 0, n: 0, icon: cat(t.categoryId)?.icon || '🛒' };
    x.sum += t.amount; x.n++; mm.set(k, x);
  }
  const merchants = [...mm.values()].sort((a, b) => b.sum - a.sum).slice(0, 5);
  // Навици: дни без харчене, ден от седмицата, най-голям разход
  const spentDays = new Set(exp.map((t) => t.date)), wd = [0, 0, 0, 0, 0, 0, 0];
  for (const t of exp) wd[parseD(t.date).getDay()] += t.amount;
  let streak = 0, best = 0, bestEnd = null, free = 0;
  for (let d = start; d < end; d = addDays(d, 1)) {
    if (spentDays.has(d)) { streak = 0; continue; }
    free++; streak++;
    if (streak > best) { best = streak; bestEnd = d; }
  }
  const big = exp.reduce((a, t) => (!a || t.amount > a.amount ? t : a), null);
  const topWd = wd.indexOf(Math.max(...wd));
  // Фондове
  const funds = topFunds(true).map((f) => ({ f, ...fundMonth(f, r) })).filter((x) => x.end || x.add || x.start);
  const cats = new Set(); for (const t of txs) for (const p of parts(t)) cats.add(topId(p.categoryId));
  return { y, partial, start, end, T, days, n: txs.length, cats: cats.size, s, py, ps, months, hi, lo, merchants, best, bestStart: bestEnd && addDays(bestEnd, 1 - best), bestEnd, free, big, topWd, funds };
}
function yearSlides(Y) {
  const out = [], { s } = Y, y = Y.y;
  const span = Y.partial ? `${dLong(Y.start)} – ${dLong(Y.T)}` : Y.start > `${y}-01-01` ? `от ${dLong(Y.start)}, откакто има записи` : '';
  out.push(['s1', `<div class="tag-y">Семеен бюджет · ${y}</div><h3>${Y.partial ? `${y} досега 🎆` : `Твоята ${y}<br>в числа 🎆`}</h3><div class="huge">${nDays(Y.days)}</div>
    <div class="sub">${span ? span + '<br>' : ''}${Y.n.toLocaleString('bg-BG')} ${Y.n === 1 ? 'запис' : 'записа'} в ${Y.cats} ${Y.cats === 1 ? 'категория' : 'категории'}.<br>Да видим какво се случи…</div><div class="grow"></div><div class="hint2">Докосни, за да продължиш ›</div>`]);
  const rate = s.income > 0 ? ` · ${Math.round((s.savings / s.income) * 100)}%` : '';
  let cmp = '';
  if (Y.ps && Y.ps.expense > 0) {
    const d = Math.round(((s.expense - Y.ps.expense) / Y.ps.expense) * 100);
    cmp = `<div class="sub" style="margin-top:16px">${d > 0 ? '📈' : '📉'} Разходите са с <b>${Math.abs(d)}% ${d > 0 ? 'повече' : 'по-малко'}</b> ${Y.partial ? `от същия период на ${Y.py}` : `от ${Y.py}`}.</div>`;
  }
  out.push(['s5', `<div class="tag-y">Приходи и разходи</div>${s.income > 0 ? `<h3>Изкарахте</h3><div class="huge">${money(s.income)}</div>` : `<h3>Похарчихте</h3><div class="huge">${money(s.expense)}</div>`}
    <div class="rows">${s.income > 0 ? `<div class="r"><span>Похарчени</span><b>${money(s.expense)}</b></div>` : ''}<div class="r"><span>Спестени</span><b>${money(s.savings)}${rate}</b></div>${s.income > 0 ? `<div class="r"><span>Свободен остатък</span><b>${money(s.free)}</b></div>` : ''}</div>${cmp}`]);
  if (Y.hi) {
    const max = Math.max(...Y.months.map((x) => x.v), 1);
    const avg = Y.months.filter((x) => x.st === 'done').reduce((a, x, _, arr) => a + x.v / arr.length, 0);
    out.push(['s2', `<div class="tag-y">Месец по месец</div><h3>Най-скъп беше<br><b>${MONTHS[Y.hi.m]}</b> — ${money(Y.hi.v)}</h3>
      <div class="mbars">${Y.months.map((x) => `<div class="${x.st === 'fut' || x.st === 'none' ? 'fut' : x.st === 'cur' ? 'cur' : x === Y.hi ? 'hi' : x === Y.lo ? 'lo' : ''}" style="height:${x.st === 'fut' || x.st === 'none' ? 3 : Math.max(3, Math.round((x.v / max) * 100))}%"></div>`).join('')}</div>
      <div class="mlab">${MONTHS_S.map((m) => `<span>${m.slice(0, 1)}</span>`).join('')}</div>
      <div class="sub" style="margin-top:16px">Най-пестелив: <b>${MONTHS[Y.lo.m]}</b> — ${money(Y.lo.v)} 💚<br>Средно на месец: <b>${money(avg)}</b>${Y.partial ? '<br><span style="opacity:.8">Текущият месец (на райета) още тече и не се сравнява.</span>' : ''}</div>`]);
  }
  if (Y.merchants.length) {
    const t = Y.merchants[0];
    out.push(['s3', `<div class="tag-y">Любими места</div><h3>Най-много харчихте в</h3><div class="rows">${Y.merchants.map((x) => `<div class="r"><span>${esc(x.icon)} ${esc(x.name)}</span><b>${money(x.sum)} · ${x.n}×</b></div>`).join('')}</div>
      ${t.n > 1 ? `<div class="sub" style="margin-top:14px">Средно по <b>${money(t.sum / t.n)}</b> на посещение в ${esc(t.name)}.</div>` : ''}`]);
  }
  if (Y.best > 0) {
    out.push(['s4', `<div class="tag-y">Навици</div><h3>Най-дълга серия<br>без харчене</h3><div class="huge">${nDays(Y.best)} 🔥</div>
      <div class="sub">${Y.best > 1 ? `${dLong(Y.bestStart)} – ${dLong(Y.bestEnd)}` : dLong(Y.bestEnd)}.<br>Общо <b>${nDays(Y.free)}</b> без нито един разход.</div>
      <div class="rows"><div class="r"><span>Най-харчещ ден от седмицата</span><b>${WEEKDAYS[Y.topWd]}</b></div>${Y.big ? `<div class="r"><span>Най-голям разход</span><b>${money(Y.big.amount)} · ${esc(Y.big.merchant || cat(Y.big.categoryId)?.name || '')}</b></div>` : ''}</div>`]);
  }
  if (Y.funds.length) {
    const grow = round2(Y.funds.reduce((a, x) => a + x.end - x.start, 0));
    out.push(['s6', `<div class="tag-y">Спестявания</div><h3>Фондовете ${grow >= 0 ? 'пораснаха с' : 'намаляха с'}</h3><div class="huge">${money(Math.abs(grow))}</div>
      <div class="rows">${Y.funds.slice(0, 5).map((x) => `<div class="r"><span>${esc(x.f.icon)} ${esc(x.f.name)}</span><b>${money(x.end)} · ${money(round2(x.end - x.start), true)}</b></div>`).join('')}</div>`]);
  }
  out.push(['s1', `<div class="tag-y">${y}</div><div class="grow"></div><h3 style="font-size:30px">${Y.partial ? 'Пълната картина —<br>в края на декември 🎆' : `Това беше ${y}.<br>Браво! 🎉`}</h3>
    <div class="sub" style="margin-top:12px">${Y.partial ? 'Отвори пак „Годината в числа“ от Отчети, когато годината свърши.' : 'Успех и през следващата година!'}</div><div class="grow"></div><div class="hint2">Докосни, за да започнеш отначало</div>`]);
  return out;
}
function openYear(y) {
  const Y = yearStats(y);
  if (!Y) { toast('Няма записи за тази година'); return; }
  if (Y.tooEarly) { toast('Още е рано — върни се, когато има поне месец записи'); return; }
  const slides = yearSlides(Y);
  let i = 0;
  const ov = document.createElement('div');
  ov.className = 'story-ov';
  const show = () => {
    const [cls, html] = slides[i];
    ov.innerHTML = `<div class="story ${cls}"><div class="bars">${slides.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><button class="story-x" aria-label="Затвори">✕</button>${html}</div>`;
  };
  const close = () => { ov.remove(); document.removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') { i = (i + 1) % slides.length; show(); } else if (e.key === 'ArrowLeft') { i = Math.max(0, i - 1); show(); } };
  ov.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target.closest('.story-x') || e.target === ov) { close(); return; }
    const st = e.target.closest('.story'); if (!st) return;
    const b = st.getBoundingClientRect();
    if (e.clientX < b.left + b.width * 0.3) i = Math.max(0, i - 1); else i = (i + 1) % slides.length;
    show();
  });
  document.addEventListener('keydown', key);
  show();
  document.body.appendChild(ov);
}

// ---------- Абонаменти: плащания към един и същ търговец всеки месец с почти еднаква сума ----------
const normM = (s) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const prevYm = (k) => { const [y, m] = k.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
const median = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
function detectSubs() {
  const memoS = M();
  if (memoS.subs) return memoS.subs;
  const T = today(), from = addDays(T, -400), g = new Map();
  for (const t of S.transactions) {
    if (t.type !== 'expense' || t.recurringId || t.fromOp || !(t.amount > 0) || t.date > T || t.date < from) continue;
    const k = normM(t.merchant); if (!k) continue;
    let x = g.get(k); if (!x) g.set(k, (x = { key: k, name: t.merchant.trim(), txs: [] }));
    x.txs.push(t);
  }
  const recNames = (S.recurring || []).map((b) => normM(b.name)).filter((n) => n.length >= 3);
  const out = [];
  for (const x of g.values()) {
    const last = x.txs.reduce((a, t) => (t.date > a.date || (t.date === a.date && (t.ts || 0) > (a.ts || 0)) ? t : a));
    if (parseD(T) - parseD(last.date) > 40 * 86400000) continue; // вече не се плаща
    const byM = new Map();
    for (const t of x.txs) { const k = t.date.slice(0, 7); if (!byM.has(k)) byM.set(k, []); byM.get(k).push(t); }
    const run = [];
    for (let k = last.date.slice(0, 7); byM.has(k) && byM.get(k).length === 1; k = prevYm(k)) run.unshift(byM.get(k)[0]);
    if (run.length < 3) continue;
    const l3 = run.slice(-3), ref = median(l3.map((t) => t.amount));
    if (l3.some((t) => Math.abs(t.amount - ref) > ref * 0.12)) continue;
    const ds = l3.map((t) => Number(t.date.slice(8))), alt = ds.map((d) => (d < 15 ? d + 30 : d));
    if (Math.min(Math.max(...ds) - Math.min(...ds), Math.max(...alt) - Math.min(...alt)) > 8) continue;
    // Промяна в цената: от кой месец се плаща текущата сума и колко беше преди това (показва се до 3 месеца след промяната)
    let j = run.length - 1;
    while (j > 0 && Math.abs(run[j - 1].amount - last.amount) < 0.01) j--;
    const prev = j > 0 ? run[j - 1].amount : last.amount, since = run[j].date.slice(0, 7);
    const recent = run.length - j <= 3 && Math.abs(last.amount - prev) >= Math.max(0.3, prev * 0.02);
    const tracked = recNames.some((n) => n === x.key || x.key.includes(n) || n.includes(x.key));
    out.push({ key: x.key, name: x.name, n: run.length, amount: last.amount, prev, change: recent ? round2(last.amount - prev) : 0, since, day: Number(last.date.slice(8)), categoryId: last.categoryId, last, tracked });
  }
  memoS.subs = out.sort((a, b) => b.amount - a.amount);
  return memoS.subs;
}
const newSubs = () => { const ign = S.settings.subsIgnored || []; return detectSubs().filter((x) => !x.tracked && !ign.includes(x.key)); };
// Повтарящите се сметки (без кредитите) с последната известна сума
function trackedBills() {
  return (S.recurring || []).filter((b) => !b.loanId).map((b) => {
    let amt = b.amount || 0;
    if (!amt) { const t = S.transactions.filter((x) => x.recurringId === b.id && x.amount > 0).sort(byDateDesc)[0]; amt = t ? t.amount : 0; }
    return { b, amt };
  });
}
function subsHomeCard() {
  if (UI.offset !== 0) return '';
  const seen = S.settings.subsSeen || [], list = newSubs().filter((x) => !seen.includes(x.key));
  if (!list.length) return '';
  const n = list.length;
  return `<div class="card subs-home"><div class="row between" style="gap:8px"><div><div class="t" style="font-weight:700">🔎 Намерих ${n === 1 ? '1 нов абонамент' : `${n} нови абонамента`}</div>
      <div class="small muted">${list.slice(0, 3).map((x) => esc(x.name)).join(', ')}${n > 3 ? '…' : ''} — ${n === 1 ? 'плаща се всеки месец, но не е' : 'плащат се всеки месец, но не са'} в повтарящите се сметки.</div></div>
    <span class="row" style="gap:6px"><button class="btn sm primary" data-action="subs-open">Виж</button><button class="icon-btn" data-action="subs-later" aria-label="По-късно" title="По-късно">✕</button></span></div></div>`;
}
function viewSubs() {
  const all = detectSubs(), ign = S.settings.subsIgnored || [];
  const fresh = all.filter((x) => !x.tracked && !ign.includes(x.key)), hidden = all.filter((x) => !x.tracked && ign.includes(x.key));
  const bills = trackedBills();
  const monthly = round2(fresh.reduce((a, x) => a + x.amount, 0) + bills.reduce((a, x) => a + x.amt, 0));
  const incs = [1, 2, 3].map((i) => summary(periodRange(-i)).income).filter((v) => v > 0);
  const inc = incs.length ? incs.reduce((a, v) => a + v, 0) / incs.length : 0;
  const changes = all.filter((x) => x.change && !ign.includes(x.key));
  const row = (x) => { const c = cat(x.categoryId) || { icon: '❔', color: '#475569' }; return `<li class="item">${badge(c.icon, c.color)}<div class="grow"><div class="t"><span class="new-dot"></span>${esc(x.name)}</div><div class="s"><span class="tag">${x.n} месеца подред</span> около ${x.day}-о число</div></div>
    <div style="text-align:right"><div class="num">${money(x.amount)}</div><span class="row" style="gap:10px;justify-content:flex-end"><button class="link-btn small" data-action="subs-add" data-k="${esc(x.key)}">＋ Добави</button><button class="link-btn small muted" data-action="subs-ignore" data-k="${esc(x.key)}" title="Не е абонамент — скрий">Скрий</button></span></div></li>`; };
  return `<div class="header"><a href="#/reports" class="link-btn" style="text-decoration:none">‹ Отчети</a></div><h1>Абонаменти</h1>
    <div class="card"><div class="subs-total"><div><div class="small muted">Редовните плащания ти струват</div><div class="v num">${money(monthly)} <span class="small muted" style="font-weight:500">/ месец</span></div></div>
      <div style="text-align:right"><div class="small muted">на година</div><div class="num" style="font-weight:700;font-size:18px">${money(monthly * 12)}</div></div></div>
      ${inc > 0 ? `<div class="bar" style="margin-top:10px"><span style="width:${Math.min(100, (monthly / inc) * 100)}%"></span></div><div class="small muted" style="margin-top:4px">${Math.round((monthly / inc) * 1000) / 10}% от средния ти месечен приход</div>` : ''}
      ${bills.some((x) => !x.amt) ? '<div class="hint" style="margin-bottom:0">Сметките без въведена сума още не са включени.</div>' : ''}</div>
    <h2 class="muted" style="margin:18px 4px 6px;font-size:15px">Нови — открити в записите</h2>
    ${fresh.length ? `<div class="card" style="padding:4px 14px"><ul class="list">${fresh.map(row).join('')}</ul></div><p class="hint">„Добави“ ги прави повтаряща се сметка: всеки месец ще се появяват сами и ще ти напомнят преди плащане.</p>` : '<p class="muted small">Няма нови. 👍</p>'}
    ${changes.length ? `<div class="card"><h2 style="margin:0 0 6px">⚠️ Промяна в цената</h2>${changes.map((x) => `<p class="small" style="margin:4px 0">${esc(x.name)}: <b class="num">${money(x.prev)} → ${money(x.amount)}</b> от ${MONTHS[Number(x.since.slice(5)) - 1]} (${money(x.change, true)}/месец, ${money(x.change * 12, true)}/година)</p>`).join('')}</div>` : ''}
    <h2 class="muted" style="margin:18px 4px 6px;font-size:15px">Вече в повтарящите се сметки</h2>
    ${bills.length ? `<div class="card" style="padding:4px 14px"><ul class="list">${bills.map(({ b, amt }) => { const c = cat(b.categoryId) || { icon: '❔', color: '#475569' }; return `<li class="item" data-action="edit-rec" data-id="${b.id}">${badge(c.icon, c.color)}<div class="grow"><div class="t">${esc(b.name)}</div><div class="s">${b.day ? `на ${b.day}-о число` : 'без конкретен ден'}${b.amount ? '' : ' · сумата се мени'}</div></div>${amt ? `<span class="num">${money(amt)}</span>` : '<span class="nosum">без сума</span>'}</li>`; }).join('')}</ul></div>` : '<p class="muted small">Още няма. <a href="#/settings/recurring">Добави</a></p>'}
    ${hidden.length ? `<p class="hint">Скрити: ${hidden.map((x) => esc(x.name)).join(', ')}. <button class="link-btn" data-action="subs-unhide">Покажи ги отново</button></p>` : ''}
    <p class="hint">Откриват се сами от записите: един и същ търговец, по едно плащане на месец поне 3 месеца подред, със сума ±12% и около една и съща дата. Кредитите не влизат тук.</p>`;
}
function addSub(key) {
  const x = detectSubs().find((s) => s.key === key);
  if (!x) return;
  S.recurring = S.recurring || [];
  const b = { id: uid(), name: x.name, categoryId: x.categoryId, amount: x.amount, day: x.day };
  S.recurring.push(b);
  const cur = periodRange(0);
  if (!S.recurringLast) S.recurringLast = cur.start;
  if (inR(x.last.date, cur)) { x.last.id = `rec-${b.id}-${cur.start}`; x.last.recurringId = b.id; } // този месец вече е платен
  else if (S.recurringLast >= cur.start) addRecurringTx(b, cur);
  save(); render(); toast(`„${x.name}“ е добавен в повтарящите се сметки ✓`);
}
function reportsExtras() {
  const ys = yearsWithData().slice(0, 3), T = today().slice(0, 4), nNew = newSubs().length;
  return `<div class="grid-2 extras">
    <div class="card"><h2 style="margin:0 0 2px">🎆 Годината в числа</h2><div class="small muted">Цялата година в няколко карти</div>
      <div class="row wrap" style="gap:6px;margin-top:10px">${ys.length ? ys.map((y, i) => `<button class="btn sm ${i ? '' : 'primary'}" data-action="year-open" data-v="${y}">${y}${y === T ? ' досега' : ''}</button>`).join('') : '<span class="small muted">Още няма записи.</span>'}</div></div>
    <div class="card" data-action="goto" data-href="#/subs" style="cursor:pointer"><div class="row between"><h2 style="margin:0 0 2px">🔎 Абонаменти</h2><span class="muted">›</span></div>
      <div class="small muted">${nNew ? `<span class="new-dot"></span><b>${nNew === 1 ? '1 нов открит' : `${nNew} нови открити`}</b> · ` : ''}Колко струват редовните плащания и кои са поскъпнали</div></div>
  </div>`;
}

// Лист със записите от една категория (или фонд) за период — от Разпределение и Тенденция по категория.
// От разделен запис се показва само частта за категорията, за да излиза сборът колкото в графиката.
// ownOnly = само записаното направо в основната категория, без подкатегориите.
function openCatList(id, offset, ownOnly) {
  const r = periodRange(offset), c = cat(id), f = c ? null : fund(id);
  if (!c && !f) return;
  const inFund = (fid) => !!fid && (fid === id || fund(fid)?.parentId === id);
  const hit = (p) => (c ? (ownOnly ? p.categoryId === id : inCat(p.categoryId, id)) : inFund(cat(p.categoryId)?.fundId));
  let total = 0, plan = 0;
  const list = [];
  for (const x of records(r)) {
    if (x.kind === 'fund') { if (f && inFund(x.fundId)) { list.push(x); total += x.type === 'deposit' ? x.amount : -x.amount; } continue; }
    if (f && x.type !== 'expense') continue;
    const all = parts(x), ps = all.filter(hit);
    if (!ps.length) continue;
    const amount = round2(ps.reduce((a, p) => a + p.amount, 0));
    if (isPlanned(x)) plan += amount; else total += amount;
    list.push(ps.length === all.length ? x : { ...x, amount, splits: ps, note: [x.note, `част от ${money(x.amount)}`].filter(Boolean).join(' · ') });
  }
  const o = c || f, cls = f ? 'sav' : c.type === 'income' ? 'pos' : 'neg';
  F = { form: 'catList' };
  openSheet(`${sheetHead(`${o.icon} ${o.name}`)}
    <div class="row between" style="margin:2px 4px 10px"><span class="small muted">${esc(r.label)} · ${list.length} ${list.length === 1 ? 'запис' : 'записа'}</span><span style="text-align:right"><b class="num ${cls}" style="font-size:20px">${money(round2(total))}</b>${plan ? `<div class="small muted">⏳ предстоят ${money(round2(plan))}</div>` : ''}</span></div>
    ${list.length ? `<div class="card" style="margin-top:0;padding:4px 14px"><ul class="list">${list.map(recordRow).join('')}</ul></div>` : empty('🗒️', 'Няма записи за този период.')}`);
}

// Тенденция по категория и таблица по месеци
function trendCard(hist) {
  const cats = topCats('expense', true).map((c) => ({ c, tot: hist.reduce((a, h) => a + (h.byTop[c.id] || 0), 0) })).filter((x) => x.tot > 0).sort((a, b) => b.tot - a.tot);
  if (!cats.length) return '';
  const sel = cats.find((x) => x.c.id === UI.trendCat)?.c || cats[0].c;
  // Категория с подкатегории (напр. „Деца“) → отделна колона за всяка; записаното направо в основната е „Общи“.
  const split = [...subsOf(sel.id, true), sel].filter((c) => hist.some((h) => h.byCat[c.id] > 0));
  const used = new Set();
  const own = (c) => { let k = c.color; if (!k || used.has(k)) k = COLORS.find((x) => !used.has(x)); used.add(k); return k; };
  const series = split.length > 1
    ? split.map((c) => ({ key: c.id, id: c.id, label: c === sel ? 'Общи' : esc(c.name), color: c === sel ? cssVar('--muted') : own(c) }))
    : [{ key: 'v', id: sel.id, label: esc(sel.name), color: sel.color || cssVar('--expense') }];
  const groups = hist.map((h) => ({ label: h.label, v: round2(h.byTop[sel.id] || 0), off: h.pr.offset, ...Object.fromEntries(split.map((c) => [c.id, round2(h.byCat[c.id] || 0)])) }));
  const avgOf = (s) => groups.reduce((a, g) => a + g[s.key], 0) / groups.length;
  const avg = groups.reduce((a, g) => a + g.v, 0) / groups.length;
  return `<div class="card"><div class="row between wrap" style="margin-bottom:10px;gap:8px"><h2 style="margin:0">Тенденция по категория</h2>
      <select class="input" data-change="trend-cat" style="width:auto;max-width:60%">${cats.map((x) => `<option value="${x.c.id}" ${x.c.id === sel.id ? 'selected' : ''}>${esc(x.c.icon)} ${esc(x.c.name)}</option>`).join('')}</select></div>
    ${barsSvg(groups, series, { labels: true, tap: (g, s) => (g[s.key] > 0 ? `data-action="cat-list" data-id="${s.id}" data-off="${g.off}"${s.id === sel.id && series.length > 1 ? ' data-own="1"' : ''}` : '') })}
    <div class="small muted">Средно на месец: <b class="num">${money(avg)}</b>${sel.limit ? ` · лимит ${money(sel.limit)}` : ''}${series.length > 1 ? `<br>${series.map((s) => `${s.label}: <b class="num">${money(avgOf(s))}</b>`).join(' · ')}` : ''}</div></div>`;
}
function monthsTable(hist) {
  const rows = hist.filter((h) => h.income || h.expense || h.savings);
  if (!rows.length) return '';
  const sum = (k) => rows.reduce((a, h) => a + h[k], 0);
  const rate = (inc, sav) => (inc > 0 ? Math.round((sav / inc) * 100) : null);
  const tr = (label, inc, exp, sav, free, cls = '') => { const p = rate(inc, sav); return `<tr class="${cls}"><td>${esc(label)}</td><td class="num pos">${money(inc)}</td><td class="num neg">${money(exp)}</td><td class="num sav">${money(sav)}</td><td class="num">${p === null ? '—' : `<span class="rate"><span style="width:${Math.max(0, Math.min(100, p))}%"></span></span>${p}%`}</td><td class="num ${free < 0 ? 'neg' : ''}">${money(free)}</td></tr>`; };
  const n = rows.length;
  return `<div class="card"><h2>Приходи, разходи и спестяване по месеци</h2><div style="overflow-x:auto"><table class="simple mt"><thead><tr><th>Месец</th><th class="num">Приходи</th><th class="num">Разходи</th><th class="num">Спестени</th><th class="num">% спест.</th><th class="num">Остатък</th></tr></thead><tbody>
    ${rows.map((h) => tr(h.pr.label, h.income, h.expense, h.savings, h.free)).join('')}
    ${tr('Средно', sum('income') / n, sum('expense') / n, sum('savings') / n, sum('free') / n, 'avg')}</tbody></table></div></div>`;
}

function viewReports() {
  const r = periodRange(UI.offset);
  const s = summary(r);
  const mode = S.settings.reportMode;
  const N = UI.reportMonths;
  const hist = [];
  for (let i = N - 1; i >= 0; i--) { const pr = periodRange(UI.offset - i); const ps = summary(pr); hist.push({ label: pr.short, ...ps, pr }); }
  const cInc = cssVar('--income'), cExp = cssVar('--expense'), cSav = cssVar('--savings');

  let body = '';
  if (mode !== 'only') {
    const type = UI.reportType;
    let slices = topCats(type, true).map((c) => ({ id: c.id, label: c.name, icon: c.icon, color: c.color, value: round2(s.byTop[c.id] || 0) })).filter((x) => x.value > 0);
    if (mode === 'included' && type === 'expense') {
      for (const f of topFunds(true)) { const v = fundFlow(s, f); if (v > 0) slices.push({ id: f.id, label: f.name, icon: f.icon, color: f.color, value: v, fund: true }); }
    }
    slices.sort((a, b) => b.value - a.value);
    const total = slices.reduce((a, x) => a + x.value, 0);
    const donut = slices.length
      ? `<div class="chart-wrap">${donutSvg(slices, type === 'income' ? 'Приходи' : mode === 'included' ? 'Разх.+спест.' : 'Разходи', money(total))}
          <div class="legend">${slices.map((x) => `<div class="li" data-action="cat-list" data-id="${x.id}" data-off="${UI.offset}"><span class="dot" style="background:${esc(x.color)}"></span><span class="grow">${esc(x.icon)} ${esc(x.label)}${x.fund ? ' <span class="small sav">(фонд)</span>' : ''}</span><span class="num">${money(x.value)}</span><span class="num small muted" style="width:40px;text-align:right">${Math.round((x.value / total) * 100)}%</span></div>`).join('')}</div></div>`
      : empty('📊', 'Няма данни за този период.');

    const series = [{ key: 'income', label: 'Приходи', color: cInc }, { key: 'expense', label: 'Разходи', color: cExp }];
    if (mode === 'included') series.push({ key: 'savings', label: 'Спестявания', color: cSav });

    // Таблица по категории
    const rowOf = (c) => {
      const key = c.parentId ? 'byCat' : 'byTop';
      const cur = round2(s[key][c.id] || 0);
      const avg = hist.reduce((a, h) => a + (h[key][c.id] || 0), 0) / hist.length;
      return { c, cur, avg };
    };
    const keep = (x) => x.cur > 0 || x.avg > 0 || x.c.limit;
    const rows = topCats('expense', true).map(rowOf).filter(keep).sort((a, b) => b.avg - a.avg)
      .flatMap((x) => [x, ...subsOf(x.c.id, true).map(rowOf).filter(keep).sort((a, b) => b.avg - a.avg)]);

    body = `
      ${reviewCard(r)}
      <div class="card">
        <div class="row between wrap" style="margin-bottom:10px"><h2 style="margin:0">Разпределение</h2>${seg('report-type', type, [['expense', 'Разходи'], ['income', 'Приходи']])}</div>
        ${donut}
      </div>
      <div class="card">
        <div class="kpis" style="margin-top:0">
          <div class="kpi"><div class="k">Приходи</div><div class="v num pos">${money(s.income)}</div></div>
          <div class="kpi"><div class="k">Разходи</div><div class="v num neg">${money(s.expense)}</div></div>
          <div class="kpi"><div class="k">Спестени</div><div class="v num sav">${money(s.savings)}</div><div class="delta muted">${s.income > 0 ? Math.round((s.savings / s.income) * 100) + '% от приходите' : '—'}</div></div>
        </div>
      </div>
      <div class="card">
        <div class="row between wrap" style="margin-bottom:10px"><h2 style="margin:0">По периоди</h2>${seg('report-months', String(N), [['6', '6 мес.'], ['12', '12 мес.']])}</div>
        ${barsSvg(hist, series, { labels: true })}
      </div>
      <div class="card">
        <h2>Разходи по категории</h2>
        ${rows.length ? `<div class="tscroll"><table class="simple cats"><thead><tr><th>Категория</th><th class="num">Този период</th><th class="num">Средно (${N} м.)</th><th class="num">Лимит</th></tr></thead><tbody>
          ${rows.map((x) => `<tr data-action="goto" data-href="#/entries?cat=${x.c.id}" style="cursor:pointer"><td${x.c.parentId ? ' style="padding-left:22px" class="small"' : ''}>${x.c.parentId ? '↳ ' : ''}${esc(x.c.icon)} ${esc(x.c.name)}</td><td class="num ${x.c.limit && x.cur > x.c.limit ? 'neg' : ''}">${money(x.cur)}${x.c.limit ? `<div class="lim muted">от ${money(x.c.limit)}</div>` : ''}</td><td class="num muted">${money(x.avg)}</td><td class="num muted">${x.c.limit ? money(x.c.limit) : '—'}</td></tr>`).join('')}
          </tbody></table></div>` : empty('📋', 'Още няма разходи.')}
      </div>
      ${trendCard(hist)}
      ${monthsTable(hist)}`;
  } else {
    const funds = orderedFunds(true);
    const totalNow = topFunds(true).reduce((a, f) => a + fundStats(f).current, 0);
    const fundSeries = [{ key: 'deposits', label: 'Вноски', color: cSav }, { key: 'withdrawals', label: 'Тегления', color: cExp }];
    body = `
      <div class="card">
        <div class="kpis" style="margin-top:0">
          <div class="kpi"><div class="k">Вноски</div><div class="v num sav">${money(s.deposits)}</div></div>
          <div class="kpi"><div class="k">Тегления</div><div class="v num neg">${money(s.withdrawals)}</div></div>
          <div class="kpi"><div class="k">Процент спестяване</div><div class="v num">${s.income > 0 ? Math.round((s.savings / s.income) * 100) + '%' : '—'}</div></div>
        </div>
      </div>
      <div class="card"><h2>Фондове</h2>
        ${funds.length ? `<div class="tscroll"><table class="simple"><thead><tr><th>Фонд</th><th class="num">Този период</th><th class="num">Вложено</th><th class="num">Стойност</th></tr></thead><tbody>
        ${funds.map((f) => { const st = fundStats(f); return `<tr data-action="goto" data-href="#/fund/${f.id}" style="cursor:pointer"><td${f.parentId ? ' style="padding-left:22px" class="small"' : ''}>${f.parentId ? '↳ ' : ''}${esc(f.icon)} ${esc(f.name)}${f.archived ? ' <span class="small muted">(архив)</span>' : ''}</td><td class="num">${money(f.parentId ? s.byFund[f.id] || 0 : fundFlow(s, f), true)}</td><td class="num muted">${money(st.contributed)}</td><td class="num">${money(st.current)}${st.gain ? `<div class="small ${st.gain > 0 ? 'pos' : 'neg'}">${money(st.gain, true)}</div>` : ''}</td></tr>`; }).join('')}
        <tr><td><b>Общо</b></td><td></td><td></td><td class="num"><b>${money(totalNow)}</b></td></tr></tbody></table></div>` : empty('🏦', 'Няма фондове.')}
      </div>
      <div class="card"><div class="row between wrap" style="margin-bottom:10px"><h2 style="margin:0">Вноски по периоди</h2>${seg('report-months', String(N), [['6', '6 мес.'], ['12', '12 мес.']])}</div>
        ${barsSvg(hist, fundSeries)}</div>`;
  }
  return `<h1>Отчети</h1>${periodBar(r)}
    <div style="margin-top:12px"><div class="small muted" style="margin:0 0 4px 2px">Спестявания в отчета</div>${seg('report-mode', mode, [['separate', 'Отделно'], ['included', 'Включени'], ['only', 'Само тях']])}</div>
    ${body}
    ${reportsExtras()}`;
}

function viewFunds() {
  const active = topFunds(), archived = S.funds.filter((f) => f.archived);
  const stats = active.map((f) => ({ f, st: fundStats(f) }));
  const total = stats.reduce((a, x) => a + x.st.current, 0);
  const contributed = stats.reduce((a, x) => a + x.st.contributed, 0);
  const card = ({ f, st }) => {
    const p = st.target ? st.current / st.target : null;
    const avg = avgMonthlyExpense();
    let extra = '';
    if (f.kind === 'emergency' && avg > 0) extra = `<div class="small muted">${(st.current / avg).toFixed(1).replace('.', ',')} месеца покрити${f.targetMonths ? ` от ${f.targetMonths}` : ''}</div>`;
    if (f.kind === 'investment' && st.hasValue) extra = `<div class="small">Вложено ${money(st.contributed)} · <span class="${st.gain >= 0 ? 'pos' : 'neg'}">${money(st.gain, true)} (${st.contributed > 0 ? ((st.gain / st.contributed) * 100).toFixed(1).replace('.', ',') : '0'}%)</span></div>`;
    return `<div class="card"><div class="row" data-action="goto" data-href="#/fund/${f.id}" style="cursor:pointer">${badge(f.icon, f.color)}<div class="grow"><div style="font-weight:600">${esc(f.name)}</div>${extra}</div><div class="num" style="font-weight:700;font-size:18px">${money(st.current)}</div></div>
      ${p !== null ? `<div class="bar sav"><span style="width:${Math.min(100, p * 100)}%"></span></div><div class="small muted" style="margin-top:4px">${Math.round(p * 100)}% от целта ${money(st.target)}</div>` : ''}
      ${subFundsOf(f.id).length ? `<ul class="list" style="margin-top:8px">${subFundsOf(f.id).map((c) => { const cs = fundStats(c); return `<li class="item" data-action="goto" data-href="#/fund/${c.id}" style="padding:7px 0 7px 12px">${badge(c.icon, c.color)}<div class="grow"><div class="t">${esc(c.name)}</div>${cs.hasValue && cs.gain ? `<div class="s ${cs.gain > 0 ? 'pos' : 'neg'}">${money(cs.gain, true)}</div>` : ''}</div><span class="num">${money(cs.current)}</span></li>`; }).join('')}</ul>` : ''}
      <div class="row" style="margin-top:12px;gap:6px"><button class="btn sm" data-action="new-op" data-fund="${f.id}" data-type="deposit">＋ Вноска</button><button class="btn sm" data-action="new-op" data-fund="${f.id}" data-type="withdraw">− Теглене</button>${f.kind === 'investment' ? `<button class="btn sm" data-action="new-op" data-fund="${f.id}" data-type="value">Стойност</button>` : ''}</div></div>`;
  };
  return `${savTabs('funds')}<div class="header"><h1>Фондове</h1><button class="btn sm" data-action="new-fund">＋ Нов фонд</button></div>
    <div class="card"><div class="muted small">Моите финанси — общо във фондовете</div><div class="big num">${money(total)}</div>
      ${total !== contributed ? `<div class="small">Вложено ${money(contributed)} · <span class="${total - contributed >= 0 ? 'pos' : 'neg'}">${money(total - contributed, true)}</span></div>` : ''}
      ${stats.length ? `<div style="margin-top:10px">${stats.map(({ f, st }) => `<div class="row between small" style="padding:3px 0"><span>${esc(f.icon)} ${esc(f.name)}</span><span class="num">${money(st.current)}${total > 0 ? ` <span class="muted">· ${Math.round((st.current / total) * 100)}%</span>` : ''}</span></div>`).join('')}</div>` : ''}
    </div>
    <div class="grid-2 cards">${stats.map(card).join('')}</div>
    ${!active.length ? empty('🏦', 'Нямаш активни фондове. Създай авариен фонд или фонд за цел.') : ''}
    ${archived.length ? `<h3>Архивирани</h3><div class="card" style="padding:4px 14px"><ul class="list">${archived.map((f) => `<li class="item" data-action="goto" data-href="#/fund/${f.id}">${badge(f.icon, f.color)}<div class="grow t">${esc(fundName(f.id))}</div><span class="num">${money(fundStats(f).current)}</span></li>`).join('')}</ul></div>` : ''}
    <p class="hint">Вноските във фонд намаляват свободния остатък, но не се броят за разход. „Стойност“ при инвестициите е текущата им пазарна стойност, която въвеждаш ръчно — освен ако фондът е свързан с Инвестиции (Редактирай → Стойност на фонда).</p>`;
}

// ---------- Монети: екрани ----------
const grams = (g) => round2(g).toLocaleString('bg-BG', { maximumFractionDigits: 2 });
function coinsCard(f) {
  const hs = fundCoins(f);
  if (!hs.length && f.kind !== 'investment') return '';
  const metals = [...new Set(hs.map((h) => coinType(h.typeId)?.metal).filter(Boolean))];
  const upd = Metal.data.ts ? new Date(Metal.data.ts).toLocaleString('bg-BG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const priceLine = (m) => { const p = Metal.price(m); return `<div class="row between small"><span>${METALS[m]}</span><span class="num">${p ? `${money(p)} / oz · ${money(p / OZ)} / g` : 'няма цена'}</span></div>`; };
  const total = coinsValue(f);
  return `<div class="card"><div class="row between"><h2 style="margin:0">Монети</h2><span class="row" style="gap:6px">${hs.length ? `<button class="icon-btn" data-action="metal-refresh" aria-label="Обнови цените">🔄</button>` : ''}<button class="btn sm primary" data-action="new-coin" data-fund="${f.id}">＋ Добави</button></span></div>
    ${hs.length ? `<div style="margin-top:8px">${metals.map(priceLine).join('')}<div class="small muted">${Metal.busy ? 'Обновяване…' : upd ? 'Обновено ' + esc(upd) : ''}</div></div>
      ${Metal.error ? `<div class="warnbox">⚠️ Цената не можа да се обнови (${esc(Metal.error)}). Показва се последната известна.</div>` : ''}
      <ul class="list" style="margin-top:6px">${hs.map((h) => {
        const t = coinType(h.typeId);
        const fine = fineGrams(t) * h.count, p = t && Metal.price(t.metal);
        return `<li class="item" data-action="edit-coin" data-id="${h.id}"><div class="grow"><div class="t">${esc(t?.name || 'Изтрит вид')} × ${esc(String(h.count).replace('.', ','))}</div><div class="s">${t ? METALS[t.metal] + ' · ' + grams(fine) + ' г чист метал' + (p && t.premium > 1 ? ' (' + money((fine / OZ) * p) + ')' : '') : ''}${h.date ? ' · от ' + esc(h.date.split('-').reverse().join('.')) : ''}${h.note ? ' · ' + esc(h.note) : ''}</div></div><div class="num">${p ? money(coinPrice(t, p) * h.count) : '—'}</div></li>`;
      }).join('')}</ul>
      <div class="row between" style="font-weight:700;margin-top:8px"><span>Общо</span><span class="num">${total !== null ? money(total) : '—'}</span></div>
      <p class="hint" style="margin-bottom:0">Стойността е по продажните цени в igold и Limar: борсовата цена на метала × надценката за вида монета (към ${PREMIUM_DATE} г.). Следва цената на среброто и се обновява на няколко минути. При продажба търговците изкупуват по-ниско. За видовете без въведена надценка се смята само металът.</p>`
    : `<p class="small muted" style="margin:8px 0 0">Добави монетите си и стойността на фонда ще се смята сама по текущата цена на среброто и златото.</p>`}</div>`;
}
function coinTypeOptions(sel) {
  const grp = (label, list) => (list.length ? `<optgroup label="${esc(label)}">${list.map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>` : '');
  const mine = S.coinTypes || [];
  return grp('Мои видове', mine) + grp('Сребро', COIN_CATALOG.filter((t) => t.metal === 'XAG')) + grp('Злато', COIN_CATALOG.filter((t) => t.metal === 'XAU'));
}
function openCoin(id, preset = {}) {
  const h = id ? (S.coins || []).find((x) => x.id === id) : null;
  F = { form: 'coin', id: h?.id || null, fundId: h?.fundId || preset.fundId, typeId: preset.typeId || h?.typeId || '', count: h ? String(h.count).replace('.', ',') : '1', date: h?.date || '', note: h?.note || '' };
  renderCoin();
}
function syncCoin() {
  if (!F || F.form !== 'coin') return;
  F.typeId = $('#c-type')?.value ?? F.typeId; F.count = $('#c-count')?.value ?? F.count; F.date = $('#c-date')?.value ?? F.date; F.note = $('#c-note')?.value ?? F.note;
}
function renderCoin() {
  openSheet(`${sheetHead(F.id ? 'Монети' : 'Добави монети')}
    <p class="small muted" style="margin:0">Фонд: ${esc(fundName(F.fundId))}</p>
    <label class="field"><span>Вид</span><select class="input" id="c-type"><option value="">— избери —</option>${coinTypeOptions(F.typeId)}</select></label>
    <button type="button" class="link-btn small" data-action="new-coin-type" style="margin-top:6px">＋ Моят вид не е в списъка</button>
    <label class="field"><span>Брой</span><input class="input num" id="c-count" inputmode="decimal" value="${esc(F.count)}"></label>
    <label class="field"><span>Дата на покупка (по желание)</span><input class="input" id="c-date" type="date" value="${esc(F.date)}"></label>
    <p class="hint">Ако я въведеш, монетите се броят в отчетите от тази дата нататък.</p>
    <label class="field"><span>Бележка (по желание)</span><input class="input" id="c-note" value="${esc(F.note)}"></label>
    <div class="hint" id="c-preview"></div>
    <div class="sheet-actions">${F.id ? '<button class="btn danger" data-action="del-coin">Изтрий</button>' : ''}<button class="btn primary" data-action="save-coin">Запази</button></div>`);
  updateCoinPreview();
}
function updateCoinPreview() {
  const el = $('#c-preview'); if (!el) return;
  const t = coinType($('#c-type').value), n = parseAmt($('#c-count').value) || 0;
  if (!t) { el.textContent = ''; return; }
  const fine = fineGrams(t) * n, p = Metal.price(t.metal);
  el.innerHTML = `${esc(t.name)}: ${grams(t.weight)} г, проба ${String(t.fineness).replace('.', ',')} → <b>${grams(fine)} г</b> чист метал${p ? ` ≈ <b class="num">${money(coinPrice(t, p) * n)}</b>` : ''}`;
}
function saveCoin() {
  syncCoin();
  const n = parseAmt(F.count);
  if (!coinType(F.typeId)) { toast('Избери вид монета'); return; }
  if (!(n > 0)) { toast('Въведи брой'); return; }
  S.coins = S.coins || [];
  const rec = { fundId: F.fundId, typeId: F.typeId, count: n, date: F.date || '', note: F.note.trim() };
  if (F.id) Object.assign(S.coins.find((x) => x.id === F.id), rec); else S.coins.push({ id: uid(), ...rec });
  save(); closeSheet(); render(); toast('Запазено ✓');
  Metal.refresh(!Metal.data.ts);
}
function openCoinType(id, back) {
  const t = id ? (S.coinTypes || []).find((x) => x.id === id) : null;
  F = { form: 'coinType', id: t?.id || null, back: back || null, name: t?.name || '', metal: t?.metal || 'XAG', weight: t ? String(t.weight).replace('.', ',') : '', fineness: t ? String(t.fineness).replace('.', ',') : '0,999' };
  renderCoinType();
}
function renderCoinType() {
  const used = F.id ? (S.coins || []).filter((h) => h.typeId === F.id).length : 0;
  openSheet(`${sheetHead(F.id ? 'Вид монета' : 'Нов вид монета')}
    <label class="field"><span>Име</span><input class="input" id="t-name" value="${esc(F.name)}" placeholder="напр. БНБ 10 лева „Рилски манастир“"></label>
    <div class="field"><span>Метал</span>${seg('coin-metal', F.metal, [['XAG', 'Сребро'], ['XAU', 'Злато']])}</div>
    <label class="field"><span>Тегло на монетата (грама)</span><input class="input num" id="t-weight" inputmode="decimal" value="${esc(F.weight)}" placeholder="напр. 23,33"></label>
    <label class="field"><span>Проба</span><input class="input num" id="t-fine" inputmode="decimal" value="${esc(F.fineness)}" placeholder="напр. 0,925 или 925"></label>
    <p class="hint">Пробата може да е като 0,999 или 999. Теглото е на цялата монета — чистият метал се смята сам.</p>
    <div class="sheet-actions">${F.id ? `<button class="btn danger" data-action="del-coin-type" ${used ? 'disabled title="Използва се"' : ''}>Изтрий</button>` : ''}<button class="btn primary" data-action="save-coin-type">Запази</button></div>
    ${used ? `<p class="hint">Използва се в ${used} записа с монети — не може да се изтрие.</p>` : ''}`);
}
function syncCoinType() { if (!F || F.form !== 'coinType') return; F.name = $('#t-name')?.value ?? F.name; F.weight = $('#t-weight')?.value ?? F.weight; F.fineness = $('#t-fine')?.value ?? F.fineness; }
function saveCoinType() {
  syncCoinType();
  const name = F.name.trim(), weight = parseAmt(F.weight);
  let fine = parseAmt(F.fineness);
  if (fine > 1) fine = fine / 1000;
  if (!name) { toast('Въведи име'); return; }
  if (!(weight > 0)) { toast('Въведи тегло'); return; }
  if (!(fine > 0 && fine <= 1)) { toast('Невалидна проба'); return; }
  S.coinTypes = S.coinTypes || [];
  const rec = { name, metal: F.metal, weight, fineness: round2(fine * 10000) / 10000 };
  let id = F.id;
  if (id) Object.assign(S.coinTypes.find((x) => x.id === id), rec); else { id = 'my-' + uid(); S.coinTypes.push({ id, ...rec }); }
  save();
  const back = F.back;
  if (back?.inv) { F = { ...back.inv, coinTypeId: id }; renderInvAsset(); }
  else if (back) openCoin(back.id, { fundId: back.fundId, typeId: id });
  else { closeSheet(); render(); }
  toast('Запазено ✓');
}
function viewCoinTypes() {
  const mine = S.coinTypes || [];
  const row = (t) => `<li class="item" ${t.builtin ? 'style="cursor:default"' : `data-action="edit-coin-type" data-id="${t.id}"`}><div class="grow"><div class="t">${esc(t.name)}</div><div class="s">${METALS[t.metal]} · ${grams(t.weight)} г · проба ${String(t.fineness).replace('.', ',')} → ${grams(fineGrams(t))} г чист${t.premium > 1 ? ' · надценка ' + Math.round((t.premium - 1) * 100) + '%' : ''}</div></div></li>`;
  return `<div class="header"><a href="#/settings" class="link-btn" style="text-decoration:none">‹ Настройки</a></div><h1>Видове монети</h1>
    <p class="muted small">Монетите добавяш от фонда (напр. Фондове → Сребърни монети → Монети → Добави). Тук са твоите видове и готовият списък.</p>
    <h3>Мои видове</h3>
    ${mine.length ? `<div class="card" style="padding:4px 14px;margin-top:6px"><ul class="list">${mine.map(row).join('')}</ul></div>` : '<p class="small muted">Още няма.</p>'}
    <button class="btn primary block" data-action="new-coin-type-settings" style="margin-top:12px">＋ Нов вид монета</button>
    <h3>Готов списък</h3>
    <div class="card" style="padding:4px 14px;margin-top:6px"><ul class="list">${COIN_CATALOG.map(row).join('')}</ul></div>`;
}

const KIND_LABEL = { emergency: 'Авариен фонд', investment: 'Инвестиции', goal: 'Цел / спестяване' };
function viewFund(id) {
  const f = fund(id);
  if (!f) return empty('❔', 'Фондът не е намерен. <a href="#/funds">Назад</a>');
  const st = fundStats(f);
  const p = st.target ? st.current / st.target : null;
  const ops = [...st.ops].sort(byDateDesc);
  const OPL = { deposit: ['Вноска', 'sav', '+'], withdraw: ['Теглене', 'neg', '−'], value: ['Обновена стойност', '', '='], opening: ['Начално салдо', '', ''] };
  const parent = f.parentId && fund(f.parentId);
  const subs = subFundsOf(f.id, true);
  return `<div class="header"><a href="${parent ? '#/fund/' + parent.id : '#/funds'}" class="link-btn" style="text-decoration:none">‹ ${parent ? esc(parent.name) : 'Фондове'}</a><button class="btn sm" data-action="edit-fund" data-id="${f.id}">Редактирай</button></div>
    <div class="row" style="margin-top:8px">${badge(f.icon, f.color)}<div><h1 style="margin:0">${esc(f.name)}</h1><div class="small muted">${parent ? 'Подфонд на ' + esc(parent.name) + ' · ' : ''}${KIND_LABEL[f.kind]}${f.archived ? ' · архивиран' : ''}</div></div></div>
    <div class="card"><div class="muted small">Текуща стойност</div><div class="big num">${money(st.current)}</div>
      ${fundInvTotals(f) ? `<div class="small muted">🔗 Следва цените в <a href="#/invest">Инвестиции</a> (${FUND_INV[f.inv][0]})</div>` : ''}
      ${f.kind === 'investment' ? `<div class="small">Вложено ${money(st.contributed)} · <span class="${st.gain >= 0 ? 'pos' : 'neg'}">${money(st.gain, true)}</span></div>` : ''}
      ${p !== null ? `<div class="bar sav"><span style="width:${Math.min(100, p * 100)}%"></span></div><div class="small muted" style="margin-top:4px">${Math.round(p * 100)}% от целта ${money(st.target)}${f.kind === 'emergency' && f.targetMonths && !f.target ? ` (${f.targetMonths} × средни месечни разходи)` : ''}</div>` : ''}
      <div class="row wrap" style="margin-top:12px;gap:6px"><button class="btn sm" data-action="new-op" data-fund="${f.id}" data-type="deposit">＋ Вноска</button><button class="btn sm" data-action="new-op" data-fund="${f.id}" data-type="withdraw">− Теглене</button>${f.kind === 'investment' && !fundInvTotals(f) ? `<button class="btn sm" data-action="new-op" data-fund="${f.id}" data-type="value">Обнови стойност</button>` : ''}</div>
    </div>
    ${coinsCard(f)}
    ${subs.length ? `<div class="card"><div class="row between"><h2 style="margin:0">Подфондове</h2><button class="btn sm" data-action="new-subfund" data-id="${f.id}">＋ Подфонд</button></div><ul class="list">${subs.map((c) => { const cs = fundStats(c); return `<li class="item" data-action="goto" data-href="#/fund/${c.id}">${badge(c.icon, c.color)}<div class="grow"><div class="t">${esc(c.name)}${c.archived ? ' <span class="small muted">(архив)</span>' : ''}</div><div class="s">Вложено ${money(cs.contributed)}${cs.hasValue ? ` · <span class="${cs.gain >= 0 ? 'pos' : 'neg'}">${money(cs.gain, true)}</span>` : ''}</div></div><span class="num">${money(cs.current)}</span></li>`; }).join('')}</ul></div>`
      : !parent ? `<div style="margin-top:10px"><button class="link-btn" data-action="new-subfund" data-id="${f.id}">＋ Добави подфонд</button></div>` : ''}
    <h2 style="margin:18px 2px 0">История</h2>${ops.length ? fundHistory(f, ops, OPL) : `<div class="card">${empty('🕘', 'Още няма движения.')}</div>`}`;
}
// Историята на фонд, групирана по месеци: заглавие „декември 2026 · +45,00 €“ и движенията под него
function fundHistory(f, ops, OPL) {
  const groups = [];
  for (const o of ops) {
    const ym = o.date.slice(0, 7);
    let g = groups[groups.length - 1];
    if (!g || g.ym !== ym) groups.push((g = { ym, list: [], dep: 0, wd: 0 }));
    g.list.push(o);
    if (o.type === 'deposit') g.dep += o.amount; else if (o.type === 'withdraw') g.wd += o.amount;
  }
  // Разгънат е само текущият месец; предходните се отварят с докосване (по един наведнъж)
  // (засега само за „Касичка“; другите фондове показват всички месеци разгънати)
  const curYm = today().slice(0, 7), open = UI.fhOpen || {}, fold = f.name.trim().toLowerCase() === 'касичка';
  return groups.map((g) => {
    const [y, m] = g.ym.split('-').map(Number);
    const net = round2(g.dep - g.wd);
    const parts = [g.dep ? `вноски ${money(g.dep)}` : '', g.wd ? `тегления ${money(g.wd)}` : ''].filter(Boolean).join(' · ');
    const isOpen = !fold || (g.ym === curYm ? open.cur !== f.id + '|' + g.ym : open.fid === f.id && open.ym === g.ym);
    return `<div class="day-head month-head${fold ? ' fh-toggle" data-action="fh-toggle" data-f="' + f.id + '" data-ym="' + g.ym + '" role="button" aria-expanded="' + isOpen : ''}"><span>${fold ? `<span class="fh-arr">${isOpen ? '▾' : '▸'}</span> ` : ''}${MONTHS[m - 1][0].toUpperCase() + MONTHS[m - 1].slice(1)} ${y}${parts && g.dep && g.wd ? ` <span class="small muted">(${parts})</span>` : ''}</span><span class="num ${net > 0 ? 'sav' : net < 0 ? 'neg' : 'muted'}">${net ? money(net, true) : ''}</span></div>
      ${isOpen ? `<div class="card" style="margin-top:0;padding:4px 14px"><ul class="list">${g.list.map((o) => {
        const [l, cls, sg] = OPL[o.type];
        const d = parseD(o.date);
        return `<li class="item" data-action="${o.tx ? 'edit-entry' : 'edit-op'}" data-id="${o.id}"><div class="grow"><div class="t">${l}${o.tx ? ' (от бюджета)' : ''}${o.fundId !== f.id ? ` · ${esc(fund(o.fundId)?.name || '?')}` : ''}</div><div class="s">${d.getDate()} ${MONTHS[d.getMonth()]}${o.note ? ' · ' + esc(o.note) : ''}</div></div><div class="num ${cls}">${sg}${money(o.amount)}</div></li>`;
      }).join('')}</ul></div>` : ''}`;
  }).join('');
}

function viewSettings() {
  const st = S.settings;
  const lb = st.lastBackup ? new Date(st.lastBackup) : null;
  const days = Array.from({ length: 28 }, (_, i) => i + 1);
  return `<h1>Настройки</h1>
    <div class="card settings-list" style="padding:4px 14px"><ul class="list">
      <li class="item" data-action="goto" data-href="#/settings/categories">${badge('🗂️', '#0f766e')}<div class="grow"><div class="t">Категории</div><div class="s">Добавяне, промяна, лимити, архив</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/settings/accounts">${badge('💵', '#15803d')}<div class="grow"><div class="t">Сметки (наличности)</div><div class="s">${esc((S.accounts || []).filter((a) => !a.archived).map((a) => a.name).join(', ') || 'няма')}</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/funds">${badge('🏦', '#1d4ed8')}<div class="grow"><div class="t">Фондове</div><div class="s">Авариен фонд, инвестиции, цели</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/invest">${badge('💹', '#2563eb')}<div class="grow"><div class="t">Инвестиции</div><div class="s">ETF, акции, злато, сребро, крипто — с цени на живо</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/networth">${badge('⚖️', '#0f766e')}<div class="grow"><div class="t">Личен баланс</div><div class="s">Активи, пасиви и нетна стойност</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/settings/recurring">${badge('🔁', '#dc2626')}<div class="grow"><div class="t">Повтарящи се сметки</div><div class="s">${(S.recurring || []).length} сметки, добавят се всеки месец</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/settings/coins">${badge('🪙', '#ca8a04')}<div class="grow"><div class="t">Видове монети</div><div class="s">Сребро и злато · ${COIN_CATALOG.length} готови + ${(S.coinTypes || []).length} твои</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/settings/templates">${badge('⚡', '#ca8a04')}<div class="grow"><div class="t">Шаблони за бързо въвеждане</div><div class="s">${S.templates.length} шаблона</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/settings/rules">${badge('🏪', '#7c3aed')}<div class="grow"><div class="t">Търговци и категории</div><div class="s">${Object.keys(S.rules).length} правила, учат се от твоя избор</div></div><span class="chev">›</span></li>
    </ul></div>
    <div class="card"><h2>Общи</h2>
      <label class="field"><span>Начало на бюджетния месец</span>
        <select class="input" id="set-startday">${days.map((d) => `<option value="${d}" ${d === st.monthStartDay ? 'selected' : ''}>${d === 1 ? '1-во число (календарен месец)' : d + '-о число'}</option>`).join('')}</select></label>
      <p class="hint">Например 25-о, ако мислиш бюджета „от заплата до заплата“.</p>
      <div class="field"><span>Седмична сверка</span>${seg('recon-weekly', st.reconWeekly === false ? 'off' : 'on', [['on', 'Напомняй'], ['off', 'Не напомняй']])}</div>
      <p class="hint">7 дни след последната сверка на началния екран излиза подсещане да преброиш парите.</p>
      <label class="field"><span>Валута</span>
        <select class="input" id="set-currency">${['EUR', 'BGN', 'USD', 'GBP'].map((c) => `<option ${c === st.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    </div>
    <div class="card"><h2>Изглед</h2>
      <div class="field" style="margin-top:0"><span>Стил</span>${seg('look', st.look || 'standard', [['standard', 'Стандартен'], ['graphite', 'Графит']])}</div>
      <p class="hint">${st.look === 'graphite' ? 'Графит е само тъмен. Светлата и тъмната тема са към стандартния стил.' : 'Графит е тъмен стил с меки карти, приглушени цветове и скала на началния екран.'}</p>
      ${st.look === 'graphite' ? '' : `<div class="field"><span>Тема</span>${seg('theme', st.theme, [['auto', 'Авто'], ['light', 'Светла'], ['dark', 'Тъмна'], ['schedule', 'По график']])}</div>`}
      ${st.look !== 'graphite' && st.theme === 'schedule' ? `<div class="grid-2" style="gap:0 10px"><label class="field"><span>Тъмна от</span><input class="input" type="time" id="set-dark-from" value="${esc(st.darkFrom || '20:00')}"></label><label class="field"><span>до</span><input class="input" type="time" id="set-dark-to" value="${esc(st.darkTo || '07:00')}"></label></div>
        <p class="hint">Вечер темата става тъмна сама, а сутрин се връща светла.</p>` : ''}
      <div class="field"><span>Начален екран</span>${seg('home-style', st.homeStyle || 'classic', [['classic', 'Класически'], ['new', 'Нов'], ['gauge', 'Със скала']])}</div>
      <p class="hint">„Нов“ е с цветна карта и „по колко на ден“, „Със скала“ показва каква част от приходите е похарчена. И двата имат бутони за бърз разход.</p>
      <div class="field"><span>Иконки на категориите</span>${seg('icon-style', st.iconStyle || 'emoji', [['emoji', 'Емоджи'], ['box', 'Линейни в поле'], ['line', 'Само линейни']])}</div>
      <div class="row" style="gap:6px;margin-top:8px">${['🛒', '⛽', '🍽️', '💡', '💊', '🧸', '🎁'].map((e, i) => badge(e, COLORS[[7, 1, 5, 6, 4, 3, 8][i]])).join('')}</div>
      <div class="field"><span>Записи</span>${seg('ent-view-set', st.entView || 'list', [['list', '☰ Списък'], ['cal', '📅 Календар']])}</div>
      <p class="hint">Можеш да превключваш и с бутона 📅 / ☰ горе в Записи.</p>
      <div class="field"><span>Анимации</span>${seg('anim', st.anim === false ? 'off' : 'on', [['on', 'Включени'], ['off', 'Изключени']])}</div>
      <p class="hint">Плавни ленти и листове, конфети при достигната цел. Плъзни ред в Записи наляво, за да го изтриеш.</p>
    </div>
    <div class="card"><h2>Вход с парола</h2>
      ${Lock.key ? `<p class="small muted" style="margin-top:0">✅ Включен. Данните на това устройство са криптирани.</p>
        <label class="field"><span>Заключвай при излизане от приложението след</span>
          <select class="input" id="set-lockmin">${[[0, 'веднага'], [1, '1 минута'], [5, '5 минути'], [15, '15 минути'], [60, '1 час']].map(([v, l]) => `<option value="${v}" ${v === (st.lockMin ?? 5) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="row wrap" style="gap:8px;margin-top:12px">
          <button class="btn primary" data-action="lock-now">🔒 Заключи сега</button>
          <button class="btn" data-action="auth-change">Смени паролата</button>
          <button class="btn danger" data-action="auth-off">Изключи</button>
        </div>`
      : `<p class="small muted" style="margin-top:0">Изключен. Приложението се отваря без парола.</p>
        <button class="btn primary" data-action="auth-on">Включи вход с потребител и парола</button>`}
    </div>
    <div class="card"><h2>Синхронизация (телефон ↔ компютър)</h2>
      ${!Lock.key ? `<p class="small muted" style="margin-top:0">Първо включи <b>вход с парола</b> по-горе — данните се качват в GitHub криптирани с нея.</p>`
      : Sync.on ? `<p class="small muted" style="margin-top:0">✅ Свързано с GitHub.${Sync.dirty ? ' Има промени за качване…' : ''}</p>
          <div class="sync-last ${Sync.lastOk && Date.now() - Sync.lastOk < 86400000 ? '' : 'old'}"><span>Последна синхронизация</span><b>${Sync.lastText()}</b></div>
          <p class="hint">Синхронизира се само: при всяка промяна, при отваряне на приложението и задължително поне веднъж на ден.</p>
          ${Sync.status ? `<div class="warnbox" style="margin-top:6px">⚠️ ${esc(Sync.status)}</div>` : ''}
          <div class="row wrap" style="gap:8px;margin-top:12px">
            <button class="btn primary" data-action="sync-now">🔄 Синхронизирай сега</button>
            <button class="btn danger" data-action="sync-off">Прекъсни</button>
          </div>`
      : `<p class="small muted" style="margin-top:0">Изключена. Данните са само на това устройство.</p>
          <button class="btn primary" data-action="sync-connect">Свържи с GitHub</button>`}
    </div>
    <div class="card"><h2>Данни и резервни копия</h2>
      <p class="small muted" style="margin-top:0">Данните се пазят само на това устройство, в браузъра. Последно копие: <b>${lb ? `${lb.getDate()} ${MONTHS[lb.getMonth()]} ${lb.getFullYear()}` : 'никога'}</b>.</p>
      <div class="row wrap" style="gap:8px">
        <button class="btn primary" data-action="backup">Запази резервно копие</button>
        <button class="btn" data-action="restore">Възстанови от копие</button>
        <button class="btn" data-action="export-csv">Експорт в CSV (Excel)</button>
        <button class="btn" data-action="data-check">🩺 Провери данните</button>
      </div>
      <input type="file" id="restore-file" accept=".json,application/json" hidden>
      <p class="hint">🔒 Резервните копия са криптирани ${Lock.key ? 'с потребителя и паролата за вход' : 'с парола, която задаваш при запазване'} — без нея файлът не може да бъде отворен. Пази ги в Files / iCloud Drive или на компютъра; със същия файл пренасяш данните на друго устройство. CSV файлът не е криптиран.</p>
      <button class="btn danger" data-action="wipe" style="margin-top:8px;padding-left:0">Изтрий всички данни</button>
    </div>
    <p class="hint" style="text-align:center">Семеен бюджет · версия 1.2</p>`;
}

function viewCategories() {
  const type = UI.catTab;
  const tops = topCats(type), arch = S.categories.filter((c) => c.type === type && c.archived);
  const usage = (id) => S.transactions.filter((t) => parts(t).some((p) => p.categoryId === id)).length;
  const list = [];
  tops.forEach((t, i) => { list.push([t, i, tops.length]); const subs = subsOf(t.id); subs.forEach((s, j) => list.push([s, j, subs.length])); });
  const row = (c, i, n) => `<li class="item"${c.parentId && !c.archived ? ' style="padding-left:28px"' : ''}><div class="row grow" data-action="edit-cat" data-id="${c.id}" style="min-width:0">${badge(c.icon, c.color)}<div class="grow"><div class="t">${esc(c.archived ? catName(c.id) : c.name)}</div>
      <div class="s">${usage(c.id)} записа${type === 'expense' && c.limit ? ` · лимит ${money(c.limit)}` : ''}${type === 'income' && c.expected ? ` · очаквано ${money(c.expected)}` : ''}</div></div></div>
      ${c.archived ? `<button class="btn sm" data-action="unarchive-cat" data-id="${c.id}">Върни</button>` : `<button class="icon-btn" data-action="move-cat" data-id="${c.id}" data-d="-1" ${i === 0 ? 'disabled style="opacity:.3"' : ''} aria-label="Нагоре">↑</button><button class="icon-btn" data-action="move-cat" data-id="${c.id}" data-d="1" ${i === n - 1 ? 'disabled style="opacity:.3"' : ''} aria-label="Надолу">↓</button>`}</li>`;
  return `<div class="header"><a href="#/settings" class="link-btn" style="text-decoration:none">‹ Настройки</a></div><h1>Категории</h1>
    ${seg('cat-tab', type, [['expense', 'Разходи'], ['income', 'Приходи']])}
    <div class="card" style="padding:4px 14px"><ul class="list">${list.map(([c, i, n]) => row(c, i, n)).join('')}</ul></div>
    <p class="hint">Подкатегориите са с отстъп под основната. Отвори категория, за да ѝ добавиш подкатегория.</p>
    <button class="btn primary block" data-action="new-cat" style="margin-top:12px">＋ Нова категория</button>
    ${arch.length ? `<h3>Архивирани</h3><p class="hint" style="margin-top:0">Не се показват при нов запис, но старите записи и отчети ги пазят.</p><div class="card" style="padding:4px 14px;margin-top:6px"><ul class="list">${arch.map((c, i) => row(c, i, arch.length)).join('')}</ul></div>` : ''}`;
}

function viewTemplates() {
  return `<div class="header"><a href="#/settings" class="link-btn" style="text-decoration:none">‹ Настройки</a></div><h1>Шаблони</h1>
    <p class="muted small">Шаблоните се показват най-горе при нов запис — едно докосване попълва сума, категория и търговец.</p>
    ${S.templates.length ? `<div class="card" style="padding:4px 14px"><ul class="list">${S.templates.map((t) => { const c = cat(t.categoryId) || { icon: '❔', color: '#475569', name: '?' }; return `<li class="item" data-action="edit-tpl" data-id="${t.id}">${badge(c.icon, c.color)}<div class="grow"><div class="t">${esc(t.name)}</div><div class="s">${esc(catName(t.categoryId))}${t.merchant ? ' · ' + esc(t.merchant) : ''}</div></div><span class="num ${t.type === 'income' ? 'pos' : 'neg'}">${t.amount ? money(t.amount) : '—'}</span></li>`; }).join('')}</ul></div>` : empty('⚡', 'Още няма шаблони.')}
    <button class="btn primary block" data-action="new-tpl" style="margin-top:12px">＋ Нов шаблон</button>`;
}

function viewRules() {
  const keys = Object.keys(S.rules).sort();
  const opts = (sel) => orderedCats('expense').concat(orderedCats('income')).map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.icon)} ${esc(catName(c.id))}${c.type === 'income' ? ' (приход)' : ''}</option>`).join('');
  return `<div class="header"><a href="#/settings" class="link-btn" style="text-decoration:none">‹ Настройки</a></div><h1>Търговци и категории</h1>
    <p class="muted small">Когато напишеш търговец при нов запис, категорията се избира сама. Правилата се обновяват автоматично от твоя избор.</p>
    <div class="card"><div class="row" style="gap:6px"><input class="input grow" id="rule-name" placeholder="Търговец, напр. Lidl"><button class="btn primary" data-action="add-rule">Добави</button></div></div>
    ${keys.length ? `<div class="card" style="padding:4px 14px"><ul class="list">${keys.map((k) => `<li class="item" style="cursor:default"><div class="grow t">${esc(k)}</div><select class="input" style="width:auto;max-width:55%;padding:7px 8px;font-size:14px" data-change="rule-cat" data-key="${esc(k)}">${opts(S.rules[k])}</select><button class="icon-btn" data-action="del-rule" data-key="${esc(k)}" aria-label="Изтрий">✕</button></li>`).join('')}</ul></div>` : empty('🏪', 'Няма правила.')}`;
}

// ==================== ИНВЕСТИЦИИ ====================
// S.inv = { assets: [{ id, kind, name, symbol, cgId, coinTypeId, currency, manualPrice, note }], trades: [{ id, assetId, type: 'buy'|'sell', date, qty, price, fee, fx, note, ts }] }
// Цените (Quotes) се пазят само на устройството, не се синхронизират.
const INV_KINDS = {
  etf: { label: 'ETF', icon: '📊', color: '#2563eb' },
  stock: { label: 'Акции', icon: '📈', color: '#7c3aed' },
  metal: { label: 'Злато и сребро', icon: '🪙', color: '#ca8a04' },
  crypto: { label: 'Крипто', icon: '₿', color: '#ea580c' },
  other: { label: 'Други', icon: '💼', color: '#475569' }
};
const CRYPTO_LIST = [['bitcoin', 'Bitcoin', 'BTC'], ['ethereum', 'Ethereum', 'ETH'], ['solana', 'Solana', 'SOL'], ['ripple', 'XRP', 'XRP'], ['binancecoin', 'BNB', 'BNB'], ['cardano', 'Cardano', 'ADA'], ['dogecoin', 'Dogecoin', 'DOGE'], ['polkadot', 'Polkadot', 'DOT'], ['litecoin', 'Litecoin', 'LTC'], ['chainlink', 'Chainlink', 'LINK'], ['avalanche-2', 'Avalanche', 'AVAX'], ['tron', 'TRON', 'TRX']];
const POPULAR_ETFS = [['VWCE.DE', 'Vanguard FTSE All-World (Xetra)'], ['IWDA.AS', 'iShares Core MSCI World (Амстердам)'], ['EUNL.DE', 'iShares Core MSCI World (Xetra)'], ['SXR8.DE', 'iShares Core S&P 500 (Xetra)'], ['VUAA.DE', 'Vanguard S&P 500 (Xetra)'], ['CSPX.L', 'iShares Core S&P 500 (Лондон)'], ['SXRV.DE', 'iShares Nasdaq 100 (Xetra)'], ['IS3N.DE', 'iShares Core MSCI EM IMI (Xetra)']];
const INV = () => S.inv || (S.inv = { assets: [], trades: [] });
const invAsset = (id) => INV().assets.find((a) => a.id === id);
const baseCur = () => S.settings.currency || 'EUR';
const parseNum = (v) => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : NaN; };
const numIn = (n) => (n == null || n === '' || !isFinite(n) ? '' : String(+Number(n).toFixed(8)).replace('.', ','));
const fmtQty = (n) => Number(n || 0).toLocaleString('bg-BG', { maximumFractionDigits: 6 });
const pctTxt = (x, sign = true) => (x == null || !isFinite(x) ? '' : (sign && x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x * 100).toFixed(1).replace('.', ',') + '%');
const dmy = (s) => (s ? s.split('-').reverse().join('.') : '');
const fmtCache2 = {};
function fmtCcy(n, cur) {
  cur = cur || baseCur();
  const dec = Math.abs(n) > 0 && Math.abs(n) < 1 ? 4 : 2;
  const k = cur + dec;
  try { fmtCache2[k] = fmtCache2[k] || new Intl.NumberFormat('bg-BG', { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: dec }); return (n < 0 ? '−' : '') + fmtCache2[k].format(Math.abs(n)); }
  catch { return (n < 0 ? '−' : '') + Math.abs(n).toFixed(dec).replace('.', ',') + ' ' + cur; }
}
const timeTxt = (ts) => (ts ? new Date(ts).toLocaleString('bg-BG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

const Quotes = {
  data: { px: {}, fx: {}, fxBase: null, ts: 0 }, busy: false, error: '', lastTry: 0,
  async load() { const d = await Store.get('quotes').catch(() => null); if (d) this.data = { px: {}, fx: {}, ...d }; },
  key(a) { return a.kind === 'crypto' ? 'c:' + a.cgId : a.kind === 'etf' || a.kind === 'stock' ? 'y:' + (a.symbol || '').toUpperCase() : null; },
  // Yahoo Finance не позволява заявки директно от браузъра, затова минаваме през безплатен посредник (с резервен).
  proxies: [(u) => 'https://r.jina.ai/' + u, (u) => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u)],
  async yahoo(url) {
    let last;
    for (const mk of this.proxies) {
      const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 12000);
      try {
        const r = await fetch(mk(url), { signal: ac.signal, cache: 'no-store' });
        if (!r.ok) throw new Error('отговор ' + r.status);
        const t = await r.text(); const i = t.indexOf('{');
        if (i < 0) throw new Error('празен отговор');
        return JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
      } catch (e) { last = e; } finally { clearTimeout(tm); }
    }
    throw last || new Error('няма връзка');
  },
  async chart(sym) {
    const j = await this.yahoo(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=1d&_=${Date.now()}`);
    const m = j?.chart?.result?.[0]?.meta;
    if (!m || !(m.regularMarketPrice > 0)) throw new Error(j?.chart?.error?.description || 'няма такъв тикер');
    let p = m.regularMarketPrice, prev = m.chartPreviousClose ?? m.previousClose ?? null, cur = m.currency || 'USD';
    if (cur === 'GBp' || cur === 'GBX') { p /= 100; if (prev) prev /= 100; cur = 'GBP'; }
    return { p, prev, cur, name: m.longName || m.shortName || sym, ex: m.fullExchangeName || m.exchangeName || '', t: (m.regularMarketTime || 0) * 1000, ts: Date.now() };
  },
  async search(q) {
    const j = await this.yahoo(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=10&newsCount=0&_=${Date.now()}`);
    return (j.quotes || []).filter((x) => x.symbol && ['ETF', 'EQUITY', 'MUTUALFUND'].includes(x.quoteType)).map((x) => ({ symbol: x.symbol, name: x.longname || x.shortname || x.symbol, ex: x.exchDisp || x.exchange || '', type: x.quoteType }));
  },
  // Цена на актива във валутата на актива: { p, prev, cur, ts, manual }
  price(a) {
    if (a.kind === 'metal') {
      const t = coinType(a.coinTypeId); const mp = t && Metal.price(t.metal);
      if (mp) return { p: coinPrice(t, mp), cur: baseCur(), ts: Metal.data.ts, prev: null };
    } else {
      const k = this.key(a), q = k && this.data.px[k];
      if (q && q.p > 0) return q;
    }
    if (a.manualPrice > 0) return { p: a.manualPrice, cur: a.currency || baseCur(), manual: true, ts: a.manualDate ? parseD(a.manualDate).getTime() : 0, prev: null };
    return null;
  },
  // Колко от основната валута струва 1 единица от cur (по последния курс)
  fx(cur) {
    if (!cur || cur === baseCur()) return 1;
    return this.data.fxBase === baseCur() ? this.data.fx[cur] || null : null;
  },
  async histFx(date, cur) {
    const base = baseCur();
    if (!cur || cur === base) return 1;
    try {
      const r = await fetch(`https://api.frankfurter.dev/v1/${date}?from=${cur}&to=${base}`);
      const j = await r.json(); return j?.rates?.[base] || null;
    } catch { return null; }
  },
  async refresh(force) {
    const assets = INV().assets.filter((a) => !a.archived);
    if (this.busy || !assets.length) return;
    if (!force && Date.now() - this.lastTry < 4 * 60000) return;
    this.busy = true; this.lastTry = Date.now();
    const base = baseCur(), errs = [];
    if (!F) render();
    try {
      // ETF и акции
      const syms = [...new Set(assets.filter((a) => (a.kind === 'etf' || a.kind === 'stock') && a.symbol).map((a) => a.symbol.toUpperCase()))];
      let i = 0;
      const worker = async () => { while (i < syms.length) { const s = syms[i++]; try { this.data.px['y:' + s] = await this.chart(s); } catch (e) { errs.push(s); } } };
      await Promise.all([worker(), worker(), worker()]);
      // Крипто (CoinGecko)
      const ids = [...new Set(assets.filter((a) => a.kind === 'crypto' && a.cgId).map((a) => a.cgId))];
      if (ids.length) {
        try {
          const vs = base.toLowerCase();
          const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids.map(encodeURIComponent).join(',')}&vs_currencies=${vs}&include_24hr_change=true`, { cache: 'no-store' });
          const j = await r.json();
          for (const id of ids) {
            const p = j?.[id]?.[vs]; if (!(p > 0)) { errs.push(id); continue; }
            const ch = j[id][vs + '_24h_change'];
            this.data.px['c:' + id] = { p, prev: isFinite(ch) ? p / (1 + ch / 100) : null, cur: base, ts: Date.now() };
          }
        } catch { errs.push('крипто'); }
      }
      // Валутни курсове (ЕЦБ, през Frankfurter)
      const curs = [...new Set([...assets.map((a) => this.price(a)?.cur || a.currency), ...Object.values(this.data.px).map((q) => q.cur)].filter((c) => c && c !== base))];
      if (curs.length) {
        try {
          const r = await fetch(`https://api.frankfurter.dev/v1/latest?from=${base}&to=${curs.join(',')}`, { cache: 'no-store' });
          const j = await r.json();
          if (this.data.fxBase !== base) this.data.fx = {};
          for (const c of curs) if (j?.rates?.[c] > 0) this.data.fx[c] = 1 / j.rates[c];
          this.data.fxBase = base;
        } catch { errs.push('валутни курсове'); }
      }
      if (assets.some((a) => a.kind === 'metal')) await Metal.refresh(force);
      this.data.ts = Date.now();
      this.error = errs.length ? 'не се обновиха: ' + errs.join(', ') : '';
      await Store.set('quotes', this.data);
      if (!errs.length) snapFundInv();
    } catch (e) { this.error = e.message || 'няма връзка'; }
    finally { this.busy = false; }
    if (!F) render();
  }
};

// Позиция по метода на средната цена. Сумите са в основната валута.
function invPos(a) {
  const tr = INV().trades.filter((t) => t.assetId === a.id).sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : (x.ts || 0) - (y.ts || 0)));
  const cur = a.currency || baseCur();
  let qty = 0, cost = 0, costC = 0, realized = 0, fees = 0, missingFx = false;
  for (const t of tr) {
    let fx = cur === baseCur() ? 1 : t.fx || Quotes.fx(cur);
    if (!fx) { fx = 1; missingFx = true; }
    const fee = t.fee || 0;
    fees += fee * fx;
    if (t.type === 'sell') {
      const q = Math.min(t.qty, qty);
      const avg = qty ? cost / qty : 0, avgC = qty ? costC / qty : 0;
      realized += (q * t.price - fee) * fx - avg * q;
      cost -= avg * q; costC -= avgC * q; qty -= q;
      if (qty < 1e-9) { qty = 0; cost = 0; costC = 0; }
    } else { qty += t.qty; cost += (t.qty * t.price + fee) * fx; costC += t.qty * t.price + fee; }
  }
  const pr = Quotes.price(a);
  const fxNow = pr ? Quotes.fx(pr.cur) : null;
  const value = pr && fxNow ? qty * pr.p * fxNow : null;
  const unreal = value !== null ? value - cost : null;
  const day = pr && pr.prev && fxNow ? qty * (pr.p - pr.prev) * fxNow : null;
  return { qty, cost, avgC: qty ? costC / qty : 0, realized, fees, value, unreal, unrealPct: unreal !== null && cost > 0 ? unreal / cost : null, day, dayPct: pr && pr.prev ? pr.p / pr.prev - 1 : null, pr, trades: tr, missingFx, cur };
}
const posValue = (p) => (p.value !== null ? p.value : p.cost); // без цена → по вложеното
function invTotals(pred = () => true) {
  const t = { value: 0, cost: 0, unreal: 0, realized: 0, day: 0, noPrice: 0, byKind: {} };
  for (const a of INV().assets) {
    if (a.archived || !pred(a)) continue;
    const p = invPos(a);
    t.realized += p.realized;
    if (!p.qty) continue;
    const v = posValue(p);
    t.value += v; t.cost += p.cost;
    if (p.value !== null) t.unreal += p.unreal; else t.noPrice++;
    if (p.day) t.day += p.day;
    t.byKind[a.kind] = (t.byKind[a.kind] || 0) + v;
  }
  return t;
}
const assetIcon = (a) => (a.kind === 'metal' ? (coinType(a.coinTypeId)?.metal === 'XAU' ? '🥇' : '🥈') : INV_KINDS[a.kind]?.icon || '💼');
const assetSub = (a) => (a.kind === 'etf' || a.kind === 'stock' ? a.symbol : a.kind === 'crypto' ? (CRYPTO_LIST.find((c) => c[0] === a.cgId)?.[2] || a.cgId) : a.kind === 'metal' ? METALS[coinType(a.coinTypeId)?.metal] || '' : 'ръчна цена');
const plSpan = (v, p) => (v === null || v === undefined ? '' : `<span class="${v >= 0 ? 'pos' : 'neg'}">${money(v, true)}${p !== null && p !== undefined ? ' · ' + pctTxt(p) : ''}</span>`);

function viewInvest() {
  if (Date.now() - Quotes.lastTry > 4 * 60000) setTimeout(() => Quotes.refresh(), 0);
  const all = INV().assets.filter((a) => !a.archived);
  const rows = all.map((a) => ({ a, p: invPos(a) }));
  const open = rows.filter((x) => x.p.qty > 0), closed = rows.filter((x) => !x.p.qty);
  const T = invTotals();
  const upd = Quotes.busy ? 'Обновяване на цените…' : Quotes.data.ts ? 'Цени: ' + timeTxt(Quotes.data.ts) : '';
  const row = ({ a, p }) => `<li class="item" data-action="goto" data-href="#/invest/${a.id}">${badge(assetIcon(a), INV_KINDS[a.kind].color)}<div class="grow"><div class="t">${esc(a.name)}</div><div class="s">${esc(assetSub(a))} · ${fmtQty(p.qty)} бр.${p.qty ? ' · ср. ' + fmtCcy(p.avgC, p.cur) : ''}${p.pr?.manual ? ' · ръчна цена' : ''}</div></div>
    <div class="right"><div class="num" style="font-weight:700">${p.qty ? money(posValue(p)) : '—'}</div><div class="small num">${p.qty ? (p.value !== null ? plSpan(p.unreal, p.unrealPct) : '<span class="muted">няма цена</span>') : `<span class="muted">реализ.</span> ${plSpan(p.realized)}`}</div></div></li>`;
  const kinds = Object.keys(INV_KINDS).filter((k) => open.some((x) => x.a.kind === k));
  return `${savTabs('invest')}<div class="header"><h1>Инвестиции</h1><span class="row" style="gap:6px">${all.length ? `<button class="icon-btn" data-action="inv-refresh" aria-label="Обнови цените">🔄</button>` : ''}<button class="btn sm" data-action="inv-import">⤓ Импорт</button><input type="file" id="inv-import-file" accept=".json,application/json" hidden><button class="btn sm primary" data-action="inv-new">＋ Позиция</button></span></div>
    ${all.length ? `<div class="card"><div class="muted small">Текуща стойност на портфейла</div><div class="big num">${money(T.value)}</div>
      <div class="small">Вложено ${money(T.cost)} · ${T.cost > 0 ? plSpan(T.unreal, T.unreal / T.cost) : plSpan(T.unreal)}${T.noPrice ? ` <span class="muted">(${T.noPrice} без цена)</span>` : ''}</div>
      ${T.day ? `<div class="small">Днес ${plSpan(T.day, T.value - T.day > 0 ? T.day / (T.value - T.day) : null)}</div>` : ''}
      ${T.realized ? `<div class="small">Реализирана печалба/загуба ${plSpan(T.realized)}</div>` : ''}
      <div class="small muted" style="margin-top:4px">${esc(upd)}</div>
      ${Quotes.error && !Quotes.busy ? `<div class="warnbox">⚠️ Някои цени ${esc(Quotes.error)}. Показват се последните известни.</div>` : ''}
      ${T.value > 0 && kinds.length > 1 ? `<div style="margin-top:10px">${kinds.map((k) => { const v = T.byKind[k] || 0; return `<div class="row between small" style="padding:3px 0"><span>${INV_KINDS[k].icon} ${INV_KINDS[k].label}</span><span class="num">${money(v)} <span class="muted">· ${Math.round((v / T.value) * 100)}%</span></span></div><div class="bar sav" style="margin:0 0 4px;height:5px"><span style="width:${(v / T.value) * 100}%;background:${INV_KINDS[k].color}"></span></div>`; }).join('')}</div>` : ''}
    </div>` : ''}
    ${kinds.map((k) => `<div class="card"><h2>${INV_KINDS[k].icon} ${INV_KINDS[k].label}</h2><ul class="list">${open.filter((x) => x.a.kind === k).map(row).join('')}</ul></div>`).join('')}
    ${closed.length ? `<h3>Затворени позиции и без покупки</h3><div class="card" style="padding:4px 14px"><ul class="list">${closed.map(row).join('')}</ul></div>` : ''}
    ${!all.length ? `<div class="card">${empty('💹', 'Още нямаш записани инвестиции.<br>Добави ETF, акция, злато, сребро или крипто с бутона „＋ Позиция“.')}</div>` : ''}
    <p class="hint">Цените се обновяват автоматично на около 5 минути: ETF и акции от Yahoo Finance (по реалния тикер, напр. VWCE.DE), крипто от CoinGecko, злато и сребро от gold-api.com, валутните курсове от ЕЦБ. Борсовите цени може да са със закъснение до 15 мин. Печалбата/загубата е по метода на средната цена, с включени такси.</p>`;
}

function viewInvAsset(id) {
  const a = invAsset(id);
  if (!a) return empty('❔', 'Позицията не е намерена. <a href="#/invest">Назад</a>');
  const p = invPos(a), pr = p.pr;
  const k = INV_KINDS[a.kind];
  const live = Quotes.data.px[Quotes.key(a)];
  const kpi = (l, v, cls = '') => `<div class="kpi"><div class="k">${l}</div><div class="v num ${cls}">${v}</div></div>`;
  return `<div class="header"><a href="#/invest" class="link-btn" style="text-decoration:none">‹ Инвестиции</a><button class="btn sm" data-action="inv-edit" data-id="${a.id}">Редактирай</button></div>
    <div class="row" style="margin-top:8px">${badge(assetIcon(a), k.color)}<div class="grow" style="min-width:0"><h1 style="margin:0">${esc(a.name)}</h1><div class="small muted">${k.label} · ${esc(assetSub(a))}${live?.ex ? ' · ' + esc(live.ex) : ''}${a.currency && a.currency !== baseCur() ? ' · в ' + esc(a.currency) : ''}</div></div></div>
    <div class="card"><div class="row between"><span class="muted small">Текуща стойност</span>${a.kind !== 'other' ? `<button class="icon-btn" data-action="inv-refresh" aria-label="Обнови">🔄</button>` : ''}</div>
      <div class="big num">${p.value !== null ? money(p.value) : '—'}</div>
      ${p.dayPct !== null ? `<div class="small">Днес <span class="${p.dayPct >= 0 ? 'pos' : 'neg'}">${pctTxt(p.dayPct)}</span>${p.day ? ' · ' + plSpan(p.day) : ''}</div>` : ''}
      <div class="small muted">${Quotes.busy ? 'Обновяване…' : pr?.ts ? (pr.manual ? 'към ' : 'обновена ') + esc(timeTxt(pr.ts)) : ''}${pr && pr.cur !== baseCur() && Quotes.fx(pr.cur) ? ` · 1 ${esc(pr.cur)} = ${fmtCcy(Quotes.fx(pr.cur))}` : ''}</div>
      ${!pr ? `<div class="warnbox">⚠️ Няма цена. ${a.kind === 'other' ? 'Въведи текуща цена от „Редактирай“.' : 'Провери тикера или въведи ръчна цена от „Редактирай“.'}</div>` : ''}
    </div>
    <div class="card"><h2>Позиция</h2>
      <div class="kpis">${kpi('Количество', fmtQty(p.qty))}${kpi('Печалба / загуба', p.unreal !== null && p.qty ? money(p.unreal, true) : '—', p.unreal >= 0 ? 'pos' : 'neg')}${kpi('Доходност', p.unrealPct !== null && p.qty ? pctTxt(p.unrealPct) : '—', p.unrealPct >= 0 ? 'pos' : 'neg')}
        ${kpi(pr?.manual ? 'Ръчна цена' : 'Текуща цена', pr ? fmtCcy(pr.p, pr.cur) : '—')}${kpi('Средна цена', p.qty ? fmtCcy(p.avgC, p.cur) : '—')}${kpi('Вложено', money(p.cost))}
        ${p.realized ? kpi('Реализирана', money(p.realized, true), p.realized >= 0 ? 'pos' : 'neg') : ''}${p.fees ? kpi('Такси общо', money(p.fees)) : ''}</div>
      ${p.missingFx ? `<p class="hint">Няма валутен курс — сумите са приблизителни, докато се обнови.</p>` : ''}
      <div class="row wrap" style="margin-top:12px;gap:6px"><button class="btn sm primary" data-action="inv-trade" data-id="${a.id}" data-type="buy">＋ Покупка</button>${p.qty ? `<button class="btn sm" data-action="inv-trade" data-id="${a.id}" data-type="sell">− Продажба</button>` : ''}</div>
    </div>
    <div class="card"><h2>Сделки</h2>${p.trades.length ? `<ul class="list">${[...p.trades].reverse().map((t) => {
      const tot = t.type === 'sell' ? t.qty * t.price - (t.fee || 0) : t.qty * t.price + (t.fee || 0);
      const fx = p.cur === baseCur() ? 1 : t.fx || Quotes.fx(p.cur);
      return `<li class="item" data-action="inv-edit-trade" data-id="${t.id}"><div class="grow"><div class="t">${t.type === 'sell' ? 'Продажба' : 'Покупка'} · ${fmtQty(t.qty)} × ${fmtCcy(t.price, p.cur)}</div><div class="s">${dmy(t.date)}${t.fee ? ' · такса ' + fmtCcy(t.fee, p.cur) : ''}${t.note ? ' · ' + esc(t.note) : ''}</div></div>
        <div class="right"><div class="num ${t.type === 'sell' ? 'pos' : ''}">${t.type === 'sell' ? '+' : ''}${fmtCcy(tot, p.cur)}</div>${p.cur !== baseCur() && fx ? `<div class="small muted num">≈ ${money(tot * fx)}</div>` : ''}</div></li>`;
    }).join('')}</ul>` : empty('🧾', 'Още няма сделки. Добави покупка.')}</div>
    ${a.note ? `<p class="hint">📝 ${esc(a.note)}</p>` : ''}`;
}

// --- Формуляр: позиция (актив) ---
function openInvAsset(id, preset = {}) {
  const a = id ? invAsset(id) : null;
  F = { form: 'invAsset', id: a?.id || null, kind: preset.kind || a?.kind || 'etf', name: a?.name || '', symbol: a?.symbol || '', cgId: a?.cgId || 'bitcoin', cgOther: '', coinTypeId: preset.coinTypeId || a?.coinTypeId || '', currency: a?.currency || '', manualPrice: a?.manualPrice ? numIn(a.manualPrice) : '', note: a?.note || '', results: null, searching: false, checking: false };
  if (a?.kind === 'crypto' && !CRYPTO_LIST.some((c) => c[0] === a.cgId)) { F.cgOther = a.cgId; F.cgId = '__other'; }
  renderInvAsset();
}
function syncInvAsset() {
  if (!F || F.form !== 'invAsset') return;
  const v = (s, k) => { const el = $(s); if (el) F[k] = el.value; };
  v('#ia-name', 'name'); v('#ia-symbol', 'symbol'); v('#ia-cg', 'cgId'); v('#ia-cgother', 'cgOther'); v('#ia-coin', 'coinTypeId'); v('#ia-manual', 'manualPrice'); v('#ia-note', 'note'); v('#ia-cur', 'currency');
}
function renderInvAsset() {
  const k = F.kind;
  let body = '';
  if (k === 'etf' || k === 'stock') {
    body = `<label class="field"><span>Тикер или име</span><div class="row" style="gap:6px"><input class="input grow" id="ia-symbol" value="${esc(F.symbol)}" placeholder="${k === 'etf' ? 'напр. VWCE.DE или Vanguard All-World' : 'напр. AAPL или Apple'}" autocapitalize="characters" autocomplete="off"><button class="btn" data-action="inv-search">${F.searching ? '…' : 'Търси'}</button></div></label>
      <p class="hint">Тикерът е като в Yahoo Finance — с наставка за борсата: <b>.DE</b> Xetra, <b>.AS</b> Амстердам, <b>.L</b> Лондон, <b>.MI</b> Милано, без наставка — САЩ.</p>
      ${F.results ? (F.results.length ? `<div class="card" style="padding:2px 12px;margin-top:8px"><ul class="list">${F.results.map((r) => `<li class="item" data-action="inv-pick" data-sym="${esc(r.symbol)}" data-name="${esc(r.name)}"><div class="grow"><div class="t">${esc(r.symbol)}</div><div class="s">${esc(r.name)} · ${esc(r.ex)}${r.type === 'ETF' ? ' · ETF' : ''}</div></div><span class="chev">›</span></li>`).join('')}</ul></div>` : '<p class="small muted">Нищо не е намерено.</p>') : ''}
      ${k === 'etf' && !F.results ? `<div class="field"><span>Популярни</span><div class="chips">${POPULAR_ETFS.map(([s, n]) => `<button class="chip ${F.symbol.toUpperCase() === s ? 'on' : ''}" data-action="inv-pick" data-sym="${s}" data-name="" title="${esc(n)}">${s}</button>`).join('')}</div></div>` : ''}`;
  } else if (k === 'crypto') {
    body = `<label class="field"><span>Криптовалута</span><select class="input" id="ia-cg" data-change="inv-cg">${CRYPTO_LIST.map(([id, n, s]) => `<option value="${id}" ${F.cgId === id ? 'selected' : ''}>${esc(n)} (${s})</option>`).join('')}<option value="__other" ${F.cgId === '__other' ? 'selected' : ''}>Друга…</option></select></label>
      ${F.cgId === '__other' ? `<label class="field"><span>Код в CoinGecko</span><input class="input" id="ia-cgother" value="${esc(F.cgOther)}" placeholder="напр. pepe (от адреса coingecko.com/bg/монети/…)"></label>` : ''}`;
  } else if (k === 'metal') {
    body = `<label class="field"><span>Монета или кюлче</span><select class="input" id="ia-coin"><option value="">— избери —</option>${coinTypeOptions(F.coinTypeId)}</select></label>
      <button type="button" class="link-btn small" data-action="inv-new-coin-type" style="margin-top:6px">＋ Моят вид не е в списъка</button>
      <p class="hint">Количеството в сделките е брой монети/кюлчета. Цената се смята от теглото, пробата и борсовата цена на метала, а при основните сребърни монети се добавя и надценката на търговците.</p>`;
  }
  const needName = k === 'other' || k === 'etf' || k === 'stock';
  openSheet(`${sheetHead(F.id ? 'Позиция' : 'Нова позиция')}
    <div class="field"><span>Вид</span>${seg('inv-kind', k, [['etf', 'ETF'], ['stock', 'Акция'], ['metal', 'Злато/сребро'], ['crypto', 'Крипто'], ['other', 'Друго']])}</div>
    ${body}
    ${needName ? `<label class="field"><span>Име${k === 'other' ? '' : ' (попълва се само)'}</span><input class="input" id="ia-name" value="${esc(F.name)}" placeholder="${k === 'other' ? 'напр. Облигации, P2P, дял в бизнес' : ''}"></label>` : ''}
    ${k === 'other' ? `<label class="field"><span>Текуща цена за 1 бр.</span><input class="input num" id="ia-manual" inputmode="decimal" value="${esc(F.manualPrice)}" placeholder="0,00"></label>
      <label class="field"><span>Валута</span><select class="input" id="ia-cur">${[baseCur(), 'EUR', 'USD', 'GBP', 'CHF', 'BGN'].filter((c, i, l) => l.indexOf(c) === i).map((c) => `<option ${c === (F.currency || baseCur()) ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`
    : k !== 'metal' ? `<details class="field"><summary class="small muted" style="cursor:pointer">Ръчна цена (ако няма връзка с борсата)</summary><input class="input num" id="ia-manual" inputmode="decimal" value="${esc(F.manualPrice)}" placeholder="само при нужда" style="margin-top:6px"></details>` : ''}
    <label class="field"><span>Бележка (по желание)</span><input class="input" id="ia-note" value="${esc(F.note)}" placeholder="напр. брокер Trading 212, IBKR, Revolut"></label>
    <div class="sheet-actions">${F.id ? '<button class="btn danger" data-action="inv-del">Изтрий</button>' : ''}<button class="btn primary" data-action="inv-save" ${F.checking ? 'disabled' : ''}>${F.checking ? 'Проверка…' : F.id ? 'Запази' : 'Напред'}</button></div>`);
}
async function invSearch() {
  syncInvAsset();
  const q = F.symbol.trim(); if (!q) { toast('Напиши тикер или име'); return; }
  F.searching = true; renderInvAsset();
  try { F.results = await Quotes.search(q); } catch { toast('Търсенето не успя — опитай пак или въведи тикера директно'); F.results = null; }
  if (F?.form !== 'invAsset') return;
  F.searching = false; renderInvAsset();
}
async function saveInvAsset() {
  syncInvAsset();
  const k = F.kind;
  const rec = { kind: k, note: F.note.trim(), manualPrice: null, symbol: '', cgId: '', coinTypeId: '' };
  const mp = parseNum(F.manualPrice);
  if (mp > 0) { rec.manualPrice = mp; rec.manualDate = today(); }
  if (k === 'etf' || k === 'stock') {
    const sym = F.symbol.trim().toUpperCase().replace(/\s+/g, '');
    if (!sym) { toast('Въведи тикер'); return; }
    rec.symbol = sym; rec.name = F.name.trim();
    const old = F.id && invAsset(F.id);
    if (!old || old.symbol !== sym || !old.currency) {
      F.checking = true; renderInvAsset();
      try {
        const q = await Quotes.chart(sym);
        Quotes.data.px['y:' + sym] = q; Store.set('quotes', Quotes.data);
        rec.currency = q.cur; if (!rec.name) rec.name = q.name;
      } catch (e) {
        F.checking = false; renderInvAsset();
        if (!confirm(`Не успях да взема цена за „${sym}“ (${e.message || 'няма връзка'}).\n\nПровери тикера (напр. VWCE.DE). Да го запазя ли все пак? Тогава въведи ръчна цена.`)) return;
        rec.currency = old?.currency || baseCur();
      }
      if (F?.form !== 'invAsset') return;
      F.checking = false;
    } else rec.currency = old.currency;
    rec.name = rec.name || sym;
  } else if (k === 'crypto') {
    const id = F.cgId === '__other' ? F.cgOther.trim().toLowerCase() : F.cgId;
    if (!id) { toast('Избери криптовалута'); return; }
    rec.cgId = id; rec.currency = baseCur();
    rec.name = CRYPTO_LIST.find((c) => c[0] === id)?.[1] || id;
  } else if (k === 'metal') {
    const t = coinType(F.coinTypeId);
    if (!t) { toast('Избери монета или кюлче'); return; }
    rec.coinTypeId = t.id; rec.currency = baseCur(); rec.name = t.name;
  } else {
    rec.name = F.name.trim(); rec.currency = F.currency || baseCur();
    if (!rec.name) { toast('Въведи име'); return; }
    if (!(mp > 0)) { toast('Въведи текуща цена'); return; }
  }
  const isNew = !F.id;
  let id = F.id;
  if (id) Object.assign(invAsset(id), rec); else { id = uid(); INV().assets.push({ id, ...rec }); }
  save();
  if (isNew) { UI.afterNav = () => openInvTrade(null, { assetId: id, type: 'buy' }); location.hash = '#/invest/' + id; toast('Сега въведи покупката'); }
  else { closeSheet(); render(); toast('Запазено ✓'); }
  Quotes.refresh(true);
}

// --- Формуляр: сделка ---
function openInvTrade(id, preset = {}) {
  const t = id ? INV().trades.find((x) => x.id === id) : null;
  const a = invAsset(t?.assetId || preset.assetId);
  const pr = a && Quotes.price(a);
  F = { form: 'invTrade', id: t?.id || null, assetId: a.id, type: t?.type || preset.type || 'buy', date: t?.date || today(), qty: t ? numIn(t.qty) : '', price: t ? numIn(t.price) : pr && !pr.manual ? numIn(+pr.p.toFixed(pr.p < 1 ? 6 : 2)) : '', fee: t?.fee ? numIn(t.fee) : '', note: t?.note || '', saving: false };
  renderInvTrade();
}
function syncInvTrade() {
  if (!F || F.form !== 'invTrade') return;
  F.date = $('#it-date')?.value ?? F.date; F.qty = $('#it-qty')?.value ?? F.qty; F.price = $('#it-price')?.value ?? F.price; F.fee = $('#it-fee')?.value ?? F.fee; F.note = $('#it-note')?.value ?? F.note;
}
function renderInvTrade() {
  const a = invAsset(F.assetId), cur = a.currency || baseCur();
  const avail = invPos(a).qty + (F.id && INV().trades.find((x) => x.id === F.id)?.type === 'sell' ? INV().trades.find((x) => x.id === F.id).qty : 0) - (F.id && INV().trades.find((x) => x.id === F.id)?.type === 'buy' ? INV().trades.find((x) => x.id === F.id).qty : 0);
  const unit = a.kind === 'metal' ? 'бр. монети/кюлчета' : a.kind === 'crypto' ? 'монети (напр. 0,05)' : 'дялове/акции';
  openSheet(`${sheetHead(F.id ? 'Сделка' : F.type === 'sell' ? 'Продажба' : 'Покупка')}
    <p class="small muted" style="margin:0">${esc(a.name)}${a.symbol ? ' · ' + esc(a.symbol) : ''}</p>
    <div class="field">${seg('inv-ttype', F.type, [['buy', 'Покупка'], ['sell', 'Продажба']])}</div>
    <label class="field"><span>Дата</span><input class="input" id="it-date" type="date" value="${esc(F.date)}"></label>
    <label class="field"><span>Количество (${unit})</span><input class="input num" id="it-qty" inputmode="decimal" value="${esc(F.qty)}" placeholder="0"></label>
    ${F.type === 'sell' ? `<p class="hint">Налични: ${fmtQty(Math.max(0, avail))}</p>` : ''}
    <label class="field"><span>Цена за 1 бр. (${esc(cur)})</span><input class="input num" id="it-price" inputmode="decimal" value="${esc(F.price)}" placeholder="0,00"></label>
    <label class="field"><span>Такси и комисионни (${esc(cur)}, общо за сделката)</span><input class="input num" id="it-fee" inputmode="decimal" value="${esc(F.fee)}" placeholder="0,00"></label>
    <label class="field"><span>Бележка (по желание)</span><input class="input" id="it-note" value="${esc(F.note)}"></label>
    <div class="hint" id="it-preview"></div>
    <div class="sheet-actions">${F.id ? '<button class="btn danger" data-action="inv-del-trade">Изтрий</button>' : ''}<button class="btn primary" data-action="inv-save-trade" ${F.saving ? 'disabled' : ''}>${F.saving ? 'Запазване…' : 'Запази'}</button></div>`);
  updateTradePreview();
}
function updateTradePreview() {
  const el = $('#it-preview'); if (!el || !F || F.form !== 'invTrade') return;
  const a = invAsset(F.assetId), cur = a.currency || baseCur();
  const q = parseNum($('#it-qty').value), p = parseNum($('#it-price').value), fee = parseNum($('#it-fee').value) || 0;
  if (!(q > 0) || !(p >= 0)) { el.textContent = ''; return; }
  const tot = F.type === 'sell' ? q * p - fee : q * p + fee;
  const fx = Quotes.fx(cur);
  el.innerHTML = `${F.type === 'sell' ? 'Получаваш' : 'Общо платено'}: <b class="num">${fmtCcy(tot, cur)}</b>${cur !== baseCur() && fx ? ` ≈ <b class="num">${money(tot * fx)}</b> (курсът към датата на сделката се взима автоматично)` : ''}`;
}
async function saveInvTrade() {
  syncInvTrade();
  const a = invAsset(F.assetId), cur = a.currency || baseCur();
  const qty = parseNum(F.qty), price = parseNum(F.price), fee = parseNum(F.fee) || 0;
  if (!(qty > 0)) { toast('Въведи количество'); return; }
  if (!(price >= 0) || isNaN(price)) { toast('Въведи цена'); return; }
  if (!F.date) { toast('Въведи дата'); return; }
  if (F.type === 'sell') {
    const others = INV().trades.filter((t) => t.assetId === a.id && t.id !== F.id);
    const have = others.reduce((s, t) => s + (t.type === 'sell' ? -t.qty : t.qty), 0);
    if (qty > have + 1e-9) { toast(`Имаш само ${fmtQty(have)} бр.`); return; }
  }
  const old = F.id && INV().trades.find((x) => x.id === F.id);
  let fx = null;
  if (cur !== baseCur()) {
    if (old && old.date === F.date && old.fx) fx = old.fx;
    else { F.saving = true; renderInvTrade(); fx = (await Quotes.histFx(F.date, cur)) || Quotes.fx(cur); if (F?.form !== 'invTrade') return; F.saving = false; }
  }
  const rec = { assetId: a.id, type: F.type, date: F.date, qty, price, fee, fx, note: F.note.trim() };
  if (old) Object.assign(old, rec); else INV().trades.push({ id: uid(), ts: Date.now(), ...rec });
  save(); closeSheet(); render(); toast('Запазено ✓');
}

// ==================== ЛИЧЕН БАЛАНС ====================
// S.nw = { items: [{ id, group: 'personal'|'invest'|'liab', typeId, name, amount|null, link, note }], types: [{ id, group, name, icon }] }
const NW_GROUPS = { personal: 'Лични активи', invest: 'Инвестиционни активи', liab: 'Лични пасиви' };
const NW_TYPES = [
  ['home', 'personal', 'Жилище', '🏠'], ['car', 'personal', 'Автомобил', '🚗'], ['furniture', 'personal', 'Обзавеждане и техника', '🛋️'], ['house', 'personal', 'Вила / селска къща', '🏡'], ['land', 'personal', 'Парцел / земя', '🌾'], ['other-p', 'personal', 'Друго имущество', '📦'],
  ['deposit', 'invest', 'Банков депозит', '🏦'], ['stocks', 'invest', 'Акции', '📈'], ['etf', 'invest', 'ETF', '📊'], ['gold', 'invest', 'Инвестиционно злато', '🥇'], ['silver', 'invest', 'Инвестиционно сребро', '🥈'], ['btc', 'invest', 'Биткойн', '₿'], ['eth', 'invest', 'Етериум', '💠'], ['crypto', 'invest', 'Друга криптовалута', '🪙'], ['other-i', 'invest', 'Друга инвестиция', '💼'],
  ['mortgage', 'liab', 'Ипотечен кредит', '🏠'], ['consumer', 'liab', 'Потребителски кредит', '💳'], ['leasing', 'liab', 'Стоки на изплащане', '🛒'], ['friend', 'liab', 'Заем към приятел', '🤝'], ['card', 'liab', 'Кредитна карта', '💳'], ['other-l', 'liab', 'Друг пасив', '📄']
].map(([id, group, name, icon]) => ({ id, group, name, icon, builtin: true }));
const NW = () => S.nw || { items: [], types: [] }; // създава се (с началните редове) от initNetWorth()
const nwTypes = (group) => [...NW_TYPES, ...NW().types].filter((t) => !group || t.group === group);
const nwType = (id) => [...NW_TYPES, ...NW().types].find((t) => t.id === id);
function initNetWorth() {
  if (S.nw) return false;
  const it = (group, typeId, name) => ({ id: uid(), group, typeId, name, amount: null, link: '', note: '' });
  S.nw = { types: [], items: [
    it('personal', 'home', 'Апартамент, в който се живее'), it('personal', 'car', 'Автомобил 1'), it('personal', 'car', 'Автомобил 2'), it('personal', 'furniture', 'Обзавеждане и техника'), it('personal', 'house', 'Селска къща'), it('personal', 'land', 'Наследствен парцел'),
    it('invest', 'deposit', 'Банков депозит'), it('invest', 'stocks', 'Акции'), it('invest', 'etf', 'ETF 1'), it('invest', 'etf', 'ETF 2'), it('invest', 'gold', 'Инвестиционно злато'), it('invest', 'btc', 'Биткойн'), it('invest', 'eth', 'Етериум'),
    it('liab', 'mortgage', 'Ипотечен кредит'), it('liab', 'consumer', 'Потребителски кредит'), it('liab', 'leasing', 'Стоки на изплащане'), it('liab', 'friend', 'Заем към приятел')
  ] };
  return true;
}
// Връзки: стойността идва автоматично от модул Инвестиции или от фонд
function nwLinkOptions() {
  const o = [];
  const all = INV().assets.filter((a) => !a.archived);
  if (all.length) {
    o.push(['inv', 'Всички инвестиции', () => invTotals().value]);
    for (const k of Object.keys(INV_KINDS)) {
      if (k === 'metal') {
        for (const m of ['XAU', 'XAG']) if (all.some((a) => a.kind === 'metal' && coinType(a.coinTypeId)?.metal === m)) o.push(['inv:metal:' + m, 'Инвестиции: само ' + METALS[m].toLowerCase(), () => invTotals((a) => a.kind === 'metal' && coinType(a.coinTypeId)?.metal === m).value]);
      } else if (all.some((a) => a.kind === k)) o.push(['inv:kind:' + k, 'Инвестиции: само ' + INV_KINDS[k].label.toLowerCase(), () => invTotals((a) => a.kind === k).value]);
    }
    for (const a of all) o.push(['inv:asset:' + a.id, 'Позиция: ' + a.name + (a.symbol ? ' (' + a.symbol + ')' : ''), () => invTotals((x) => x.id === a.id).value]);
  }
  for (const f of orderedFunds()) o.push(['fund:' + f.id, 'Фонд: ' + fundName(f.id), () => fundStats(f).current]);
  return o;
}
function nwValue(it) {
  if (it.loan && it.group === 'liab') return loanStats(it.loan).balance;
  if (it.link && it.group !== 'liab') {
    const o = nwLinkOptions().find((x) => x[0] === it.link);
    return o ? round2(o[2]()) : 0;
  }
  return it.amount || 0;
}
// Автоматична връзка с модул Инвестиции: всеки ETF/акция/крипто е отделен ред, монетите — по метал.
// Попълва празните редове от същия вид; ред, изтрит от потребителя, не се добавя отново (NW().skip).
function syncNwInvest() {
  if (!S.nw) return false;
  const nw = S.nw; nw.skip = nw.skip || [];
  const want = [];
  const metals = new Set();
  for (const a of INV().assets) {
    if (a.archived || !(invPos(a).qty > 0)) continue;
    if (a.kind === 'metal') { const m = coinType(a.coinTypeId)?.metal; if (m) metals.add(m); continue; }
    const typeId = a.kind === 'etf' ? 'etf' : a.kind === 'stock' ? 'stocks' : a.kind === 'crypto' ? (a.cgId === 'bitcoin' ? 'btc' : a.cgId === 'ethereum' ? 'eth' : 'crypto') : 'other-i';
    want.push({ link: 'inv:asset:' + a.id, typeId, name: a.name + (a.symbol ? ` (${a.symbol.replace(/\..*$/, '')})` : ''), kind: a.kind });
  }
  for (const m of ['XAU', 'XAG']) if (metals.has(m)) want.push({ link: 'inv:metal:' + m, typeId: m === 'XAU' ? 'gold' : 'silver', name: m === 'XAU' ? 'Инвестиционно злато (монети)' : 'Инвестиционно сребро (монети)', kind: 'metal' });
  const items = nw.items;
  const linked = new Set(items.filter((i) => i.link).map((i) => i.link));
  // вече свързано на по-общо ниво („всички инвестиции“ или целия вид) → не добавяме отделни редове
  const covered = (w) => linked.has('inv') || linked.has(w.link) || linked.has('inv:kind:' + w.kind) || nw.skip.includes(w.link);
  let changed = false;
  for (const w of want) {
    if (covered(w)) continue;
    const empty = items.find((i) => i.group === 'invest' && i.typeId === w.typeId && !i.link && i.amount == null && !i.loan);
    if (empty) Object.assign(empty, { name: w.name, link: w.link, auto: true });
    else {
      const at = items.map((i) => i.group).lastIndexOf('invest');
      items.splice(at + 1, 0, { id: uid(), group: 'invest', typeId: w.typeId, name: w.name, amount: null, link: w.link, note: '', auto: true });
    }
    linked.add(w.link); changed = true;
  }
  // автоматичните редове на продадени/изтрити позиции отпадат
  const keys = new Set(want.map((w) => w.link));
  const before = items.length;
  nw.items = items.filter((i) => !(i.auto && i.link && !keys.has(i.link)));
  return changed || nw.items.length !== before;
}
const nwLinkLabel = (link) => nwLinkOptions().find((x) => x[0] === link)?.[1] || 'изтрита връзка';
function nwTotals() {
  const t = { personal: 0, invest: 0, liab: 0 };
  for (const it of NW().items) t[it.group] += nwValue(it);
  t.assets = round2(t.personal + t.invest); t.liab = round2(t.liab); t.net = round2(t.assets - t.liab);
  return t;
}
function viewNetWorth() {
  if (syncNwInvest()) save();
  const T = nwTotals();
  const pctOf = (v, tot) => (tot > 0 ? Math.round((v / tot) * 1000) / 10 : 0);
  const section = (g) => {
    const items = NW().items.filter((i) => i.group === g);
    const tot = g === 'liab' ? T.liab : T.assets;
    const sub = g === 'liab' ? T.liab : T[g];
    return `<div class="card"><div class="row between"><h2 style="margin:0">${NW_GROUPS[g]}</h2><button class="btn sm" data-action="nw-new" data-group="${g}">＋ Добави</button></div>
      <table class="nwt"><thead><tr><th></th><th class="num">Сума</th><th class="num">${g === 'liab' ? '% от пасивите' : '% от активите'}</th></tr></thead><tbody>
      ${items.map((it) => {
        const t = nwType(it.typeId), v = nwValue(it), linked = it.link && g !== 'liab', ls = it.loan && g === 'liab' ? loanStats(it.loan) : null;
        return `<tr data-action="nw-edit" data-id="${it.id}"><td><span class="nwn">${esc(t?.icon || '•')} ${esc(it.name)}</span>${ls ? `<span class="nws">🗓 ${ls.last ? `до ${ymTxt(ls.last.date)} · ${ls.left} вноски по ${money(ls.monthly)}${ls.ins ? ' с застр.' : ''}` : 'изплатен'}</span>` : linked ? `<span class="nws">🔗 ${esc(nwLinkLabel(it.link))}</span>` : it.note ? `<span class="nws">${esc(it.note)}</span>` : ''}</td>
          <td class="num">${!linked && !ls && it.amount == null ? '<span class="muted">—</span>' : money(v)}</td><td class="num muted">${v ? String(pctOf(v, tot)).replace('.', ',') + '%' : ''}</td></tr>`;
      }).join('') || `<tr><td colspan="3" class="muted small" style="cursor:default">Няма въведени.</td></tr>`}
      </tbody><tfoot><tr><td>Общо ${g === 'liab' ? 'пасиви' : NW_GROUPS[g].toLowerCase()}</td><td class="num">${money(sub)}</td><td class="num muted">${g === 'liab' ? '' : String(pctOf(sub, tot)).replace('.', ',') + '%'}</td></tr></tfoot></table></div>`;
  };
  return `${savTabs('networth')}<div class="header"><h1>Личен баланс</h1><span class="row" style="gap:6px"><button class="btn sm" data-action="inv-import">⤓ Импорт</button><input type="file" id="inv-import-file" accept=".json,application/json" hidden><button class="btn sm primary" data-action="nw-new" data-group="personal">＋ Добави</button></span></div>
    <div class="card"><div class="muted small">Нетна стойност</div><div class="big num ${T.net < 0 ? 'neg' : ''}">${money(T.net)}</div>
      <div class="small">Активи ${money(T.assets)} · Пасиви ${money(T.liab)}${T.assets > 0 ? ` · Пасиви/активи ${pctTxt(T.liab / T.assets, false)}` : ''}</div></div>
    <div class="grid-2 cards">${section('personal')}${section('invest')}</div>
    <div class="card"><div class="row between" style="margin-bottom:2px"><h2 style="margin:0">ОБЩО АКТИВИ</h2><span class="num" style="font-weight:700;font-size:18px">${money(T.assets)}</span></div></div>
    ${section('liab')}
    <div class="card"><h2>Обобщение — нетна стойност</h2>
      <div class="xrow"><span>Общо активи (+)</span><span class="num pos">${money(T.assets)}</span></div>
      <div class="xrow"><span>Общо пасиви (−)</span><span class="num neg">${money(-T.liab)}</span></div>
      <div class="xrow xtot" style="font-size:17px"><span>Нетна стойност</span><span class="num ${T.net < 0 ? 'neg' : ''}">${money(T.net)}</span></div></div>
    <p class="hint">Въведи сумите ръчно (пазарна стойност за имуществото, остатък за кредитите). Инвестиционните активи могат да се свържат с модул „Инвестиции“ или с фонд — тогава стойността им се обновява сама. Внимавай да не свържеш една и съща инвестиция два пъти.</p>`;
}
function openNw(id, preset = {}) {
  const it = id ? NW().items.find((x) => x.id === id) : null;
  const group = it?.group || preset.group || 'personal';
  F = { form: 'nwItem', id: it?.id || null, group, typeId: it?.typeId || nwTypes(group)[0].id, name: it?.name || '', amount: it?.amount != null ? fmtInput(it.amount) : '', link: it?.link || '', src: it?.loan ? 'loan' : it?.link ? 'link' : 'manual', note: it?.note || '', newType: '' };
  const L = it?.loan;
  // при редакция остатъкът се „пренася“ към последната платена вноска, за да може да се смени лихвата/вноската оттук нататък
  const paid = L ? loanSchedule(L).filter((x) => x.date <= today()).pop() : null;
  Object.assign(F, { lAmount: L ? fmtInput(L.amount) : '', lStart: L?.start || '', lEnd: L?.end || '', lRate: L ? numIn(L.rate) : '', lPayment: L ? fmtInput(L.payment) : '', lPayDay: L ? String(L.payDay) : '',
    lBalance: L ? fmtInput(paid ? paid.bal : L.balance) : '', lBalanceDate: L ? (paid ? paid.date : L.balanceDate) : today(), lAccrued: L && !paid && L.accrued ? fmtInput(L.accrued) : '', lIns: L?.insurance ? fmtInput(L.insurance) : '', lAuto: L ? L.autoBudget !== false : true });
  renderNw();
}
function syncNw() {
  if (!F || F.form !== 'nwItem') return;
  const v = (s, k) => { const el = $(s); if (el) F[k] = el.value; };
  v('#nw-type', 'typeId'); v('#nw-name', 'name'); v('#nw-amount', 'amount'); v('#nw-link', 'link'); v('#nw-note', 'note'); v('#nw-newtype', 'newType');
  for (const k of ['lAmount', 'lStart', 'lEnd', 'lRate', 'lPayment', 'lPayDay', 'lBalance', 'lBalanceDate', 'lAccrued', 'lIns']) v('#nw-' + k, k);
  const au = $('#nw-lAuto'); if (au) F.lAuto = au.checked;
}
function renderNw() {
  const g = F.group, links = g === 'liab' ? [] : nwLinkOptions();
  if (F.src === 'link' && !links.length) F.src = 'manual';
  const types = nwTypes(g);
  openSheet(`${sheetHead(F.id ? 'Редакция' : g === 'liab' ? 'Нов пасив' : 'Нов актив')}
    <div class="field"><span>Група</span>${seg('nw-group', g, [['personal', 'Личен актив'], ['invest', 'Инвестиционен'], ['liab', 'Пасив']])}</div>
    <label class="field"><span>Вид</span><select class="input" id="nw-type" data-change="nw-type">
      <optgroup label="${esc(NW_GROUPS[g])}">${types.map((t) => `<option value="${t.id}" ${t.id === F.typeId ? 'selected' : ''}>${esc(t.icon)} ${esc(t.name)}${t.builtin ? '' : ' (мой)'}</option>`).join('')}</optgroup>
      <option value="__new" ${F.typeId === '__new' ? 'selected' : ''}>＋ Нов вид…</option></select></label>
    ${F.typeId === '__new' ? `<label class="field"><span>Име на новия вид</span><input class="input" id="nw-newtype" value="${esc(F.newType)}" placeholder="${g === 'liab' ? 'напр. Лизинг, Студентски кредит' : 'напр. Гараж, Яхта, Картина'}"></label>` : ''}
    <label class="field"><span>Име</span><input class="input" id="nw-name" value="${esc(F.name)}" placeholder="${esc(F.typeId === '__new' ? 'по желание' : nwType(F.typeId)?.name || '')}"></label>
    ${links.length ? `<div class="field"><span>Стойност</span>${seg('nw-src', F.src, [['manual', 'Ръчно'], ['link', 'Автоматично']])}</div>` : ''}
    ${g === 'liab' ? `<div class="field"><span>Сума</span>${seg('nw-src', F.src, [['manual', 'Ръчно'], ['loan', 'Кредит с погасителен план']])}</div>` : ''}
    ${g === 'liab' && F.src === 'loan' ? `
      <div class="grid-2" style="gap:0 10px">
        <label class="field"><span>Остатък главница</span><input class="input num" id="nw-lBalance" inputmode="decimal" value="${esc(F.lBalance)}" placeholder="0,00"></label>
        <label class="field"><span>към дата</span><input class="input" id="nw-lBalanceDate" type="date" value="${esc(F.lBalanceDate)}"></label>
        <label class="field"><span>Месечна вноска</span><input class="input num" id="nw-lPayment" inputmode="decimal" value="${esc(F.lPayment)}" placeholder="0,00"></label>
        <label class="field"><span>Годишна лихва, %</span><input class="input num" id="nw-lRate" inputmode="decimal" value="${esc(F.lRate)}" placeholder="напр. 3,2"></label>
        <label class="field"><span>Изтеглена сума</span><input class="input num" id="nw-lAmount" inputmode="decimal" value="${esc(F.lAmount)}" placeholder="0,00"></label>
        <label class="field"><span>Ден на плащане</span><input class="input num" id="nw-lPayDay" inputmode="numeric" value="${esc(F.lPayDay)}" placeholder="от крайната дата"></label>
        <label class="field"><span>Начало</span><input class="input" id="nw-lStart" type="date" value="${esc(F.lStart)}"></label>
        <label class="field"><span>Край по договор</span><input class="input" id="nw-lEnd" type="date" value="${esc(F.lEnd)}"></label>
      </div>
      <label class="field"><span>Застраховка към кредита — месечно (по желание)</span><input class="input num" id="nw-lIns" inputmode="decimal" value="${esc(F.lIns)}" placeholder="0,00"></label>
      <label class="row" style="gap:8px;margin-top:12px;cursor:pointer"><input type="checkbox" id="nw-lAuto" ${F.lAuto !== false ? 'checked' : ''} style="width:18px;height:18px"><span class="small">Вноската и застраховката влизат в бюджета всеки месец (повтарящи се сметки)</span></label>
      <label class="field"><span>Начислена лихва към датата (по желание)</span><input class="input num" id="nw-lAccrued" inputmode="decimal" value="${esc(F.lAccrued)}" placeholder="0,00"></label>
      <p class="hint">Погасителният план се смята от остатъка, лихвата и вноската. След всяка вноска остатъкът в Личен баланс намалява сам. При смяна на лихвата въведи новата лихва и вноска.</p>`
    : F.src === 'link' ? `<label class="field"><span>Взима се от</span><select class="input" id="nw-link">${links.map(([k, l, fn]) => `<option value="${esc(k)}" ${k === F.link ? 'selected' : ''}>${esc(l)} — ${money(fn())}</option>`).join('')}</select></label>`
      : `<label class="field"><span>${g === 'liab' ? 'Остатък за плащане' : 'Пазарна стойност'}</span><input class="input num" id="nw-amount" inputmode="decimal" value="${esc(F.amount)}" placeholder="0,00"></label>`}
    <label class="field"><span>Бележка (по желание)</span><input class="input" id="nw-note" value="${esc(F.note)}" placeholder="${g === 'liab' ? 'напр. банка, лихва, краен срок' : 'напр. оценка от 2026 г.'}"></label>
    <div class="sheet-actions">${F.id ? '<button class="btn danger" data-action="nw-del">Изтрий</button>' : ''}<button class="btn primary" data-action="nw-save">Запази</button></div>`);
}
function saveNw() {
  syncNw();
  S.nw = NW();
  let typeId = F.typeId;
  if (typeId === '__new') {
    const n = F.newType.trim(); if (!n) { toast('Въведи име на новия вид'); return; }
    typeId = 'my-' + uid(); NW().types.push({ id: typeId, group: F.group, name: n, icon: F.group === 'liab' ? '📄' : '⭐' });
  }
  const t = nwType(typeId);
  const name = F.name.trim() || t.name;
  const rec = { group: F.group, typeId, name, note: F.note.trim(), link: '', amount: null };
  if (F.src === 'link' && F.group !== 'liab') { rec.link = F.link || nwLinkOptions()[0]?.[0] || ''; }
  else { const a = parseAmt(F.amount); if (F.amount.trim() && isNaN(a)) { toast('Невалидна сума'); return; } rec.amount = F.amount.trim() ? a : null; }
  if (F.group === 'liab' && F.src === 'loan') {
    const L = { amount: parseAmt(F.lAmount), start: F.lStart, end: F.lEnd, rate: parseNum(F.lRate), payment: parseAmt(F.lPayment), balance: parseAmt(F.lBalance), balanceDate: F.lBalanceDate || today(), accrued: parseAmt(F.lAccrued) || 0, insurance: parseAmt(F.lIns) || 0, autoBudget: F.lAuto !== false };
    if (!(L.balance > 0)) { toast('Въведи остатъка на главницата'); return; }
    if (!(L.payment > 0)) { toast('Въведи месечната вноска'); return; }
    if (isNaN(L.rate) || L.rate < 0) { toast('Въведи лихвения процент'); return; }
    L.payDay = Math.min(31, Math.max(1, parseInt(F.lPayDay, 10) || (L.end ? +L.end.slice(8, 10) : 1)));
    if (!(L.amount > 0)) L.amount = L.balance;
    if (L.balance * (L.rate / 1200) >= L.payment) { toast('Вноската не покрива дори лихвата — провери числата'); return; }
    rec.loan = L; rec.amount = null;
  } else rec.loan = null;
  const old = F.id ? NW().items.find((x) => x.id === F.id) : null;
  if (old?.auto && rec.link !== old.link) { S.nw.skip = [...(S.nw.skip || []), old.link]; rec.auto = false; } // сменена ръчно — не я връщаме
  if (old) Object.assign(old, rec); else NW().items.push({ id: uid(), ...rec });
  const n = F.group === 'liab' || F.id ? syncLoanRecurring(true) : 0;
  const moved = old ? moveLoanTx(old) : 0;
  save(); closeSheet(); render(); toast(n ? `Запазено ✓ · добавени ${n} плащания за този месец` : moved ? `Запазено ✓ · преместени ${moved} плащания за този месец` : 'Запазено ✓');
}

// ==================== КРЕДИТИ (погасителен план) ====================
// it.loan = { amount, start, end, rate (% год.), payment, payDay, balance (главница към balanceDate), balanceDate, accrued }
// Анюитетен план: лихва = остатък × год.% / 12, главница = вноска − лихва; последната вноска доплаща остатъка.
const payDate = (y, m, d) => { const last = new Date(y, m + 1, 0).getDate(); return `${y}-${String(m + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`; };
function loanSchedule(L) {
  const r = (L.rate || 0) / 1200;
  const bd = new Date(L.balanceDate + 'T00:00:00');
  let y = bd.getFullYear(), m = bd.getMonth();
  if (bd.getDate() >= Math.min(L.payDay, new Date(y, m + 1, 0).getDate())) { m++; if (m > 11) { m = 0; y++; } }
  let bal = round2(L.balance);
  const rows = [];
  while (bal > 0.004 && rows.length < 720) {
    const interest = round2(bal * r);
    let princ = round2(L.payment - interest);
    if (princ <= 0) break;
    if (princ > bal || bal - princ < L.payment * 0.05) princ = bal; // малък остатък от закръгляне влиза в последната вноска
    bal = round2(bal - princ);
    rows.push({ n: rows.length + 1, date: payDate(y, m, L.payDay), pay: round2(princ + interest), interest, princ, bal });
    m++; if (m > 11) { m = 0; y++; }
  }
  return rows;
}
function loanStats(L) {
  const rows = loanSchedule(L), t = today();
  const past = rows.filter((x) => x.date <= t), future = rows.filter((x) => x.date > t);
  const balance = past.length ? past[past.length - 1].bal : round2(L.balance);
  const last = rows[rows.length - 1];
  const paidPrinc = round2((L.amount || L.balance) - balance);
  let months = 0, yrs = 0;
  if (last) { const a = new Date(t), b = new Date(last.date); months = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + (b.getDate() >= a.getDate() ? 0 : -1); months = Math.max(0, months); yrs = Math.floor(months / 12); }
  const endMismatch = L.end && last && Math.abs((new Date(last.date) - new Date(L.end)) / 864e5) > 40;
  return { rows, future, balance, last, paidPrinc, pct: L.amount ? paidPrinc / L.amount : 0, futureInterest: round2(future.reduce((s, x) => s + x.interest, 0)), futureTotal: round2(future.reduce((s, x) => s + x.pay, 0)), ins: L.insurance || 0, futureIns: round2(future.length * (L.insurance || 0)), monthly: round2(L.payment + (L.insurance || 0)), next: future[0], left: future.length, yrs, mos: months - yrs * 12, endMismatch };
}
const ymTxt = (d) => { const x = new Date(d + 'T00:00:00'); return `${MONTHS[x.getMonth()]} ${x.getFullYear()}`; };
const leftTxt = (s) => [s.yrs ? `${s.yrs} г.` : '', s.mos ? `${s.mos} мес.` : ''].filter(Boolean).join(' и ') || 'под месец';
function viewLoan(id) {
  const it = NW().items.find((x) => x.id === id);
  if (!it?.loan) return empty('❔', 'Кредитът не е намерен. <a href="#/networth">Назад</a>');
  const L = it.loan, s = loanStats(L), t = nwType(it.typeId);
  const kpi = (l, v, cls = '') => `<div class="kpi"><div class="k">${l}</div><div class="v num ${cls}">${v}</div></div>`;
  const years = {};
  for (const r of s.rows) (years[r.date.slice(0, 4)] ||= []).push(r);
  const ty = today().slice(0, 4);
  return `<div class="header"><a href="#/networth" class="link-btn" style="text-decoration:none">‹ Личен баланс</a><button class="btn sm" data-action="nw-edit-form" data-id="${it.id}">Редактирай</button></div>
    <h1 style="margin:8px 0 0">${esc(t?.icon || '📄')} ${esc(it.name)}</h1>${it.note ? `<div class="small muted">${esc(it.note)}</div>` : ''}
    <div class="card"><div class="muted small">Остатък главница</div><div class="big num">${money(s.balance)}</div>
      <div class="bar"><span style="width:${Math.min(100, Math.max(0, s.pct * 100))}%"></span></div>
      <div class="small muted" style="margin-top:4px">Изплатени ${money(s.paidPrinc)} от ${money(L.amount)} (${Math.round(s.pct * 100)}%)</div>
      ${s.last ? `<div style="margin-top:10px;font-size:15px">Последна вноска: <b>${dmy(s.last.date)}</b> · остават <b>${leftTxt(s)}</b></div>` : ''}
      ${s.endMismatch ? `<div class="warnbox">⚠️ По тези данни кредитът свършва на ${dmy(s.last.date)}, а по договор — на ${dmy(L.end)}. Провери вноската, лихвата и остатъка.</div>` : ''}</div>
    <div class="card"><h2>Кредит</h2><div class="kpis">
      ${kpi('Месечна вноска', money(L.payment))}${s.ins ? kpi('Застраховка', money(s.ins) + ' / мес.') + kpi('Общо на месец', money(s.monthly)) : ''}${kpi('Лихва', String(L.rate).replace('.', ',') + '%')}${kpi('Оставащи вноски', s.left)}
      ${kpi('Следваща вноска', s.next ? dmy(s.next.date) : '—')}${kpi('Предстоящи лихви', money(s.futureInterest), 'neg')}${s.ins ? kpi('Застраховки до края', money(s.futureIns), 'neg') : ''}${kpi(s.ins ? 'Общо до края (с застр.)' : 'Общо до края', money(round2(s.futureTotal + s.futureIns)))}
      ${kpi('Изтеглен', money(L.amount))}${kpi('Начало', L.start ? dmy(L.start) : '—')}${kpi('Край по договор', L.end ? dmy(L.end) : '—')}</div>
      ${L.accrued ? `<p class="hint">Начислена лихва към ${dmy(L.balanceDate)}: ${money(L.accrued)} (влиза в следващата вноска).</p>` : ''}
      <p class="hint">Планът е изчислен от остатъка към ${dmy(L.balanceDate)}, лихвата и вноската. При промяна на лихвата въведи новата лихва и вноска от „Редактирай“ — оставащите вноски се преизчисляват. Сумите може да се различават с няколко цента от плана на банката.</p></div>
    <div class="card"><h2>Погасителен план</h2>
      ${Object.entries(years).map(([y, rs]) => `<details class="lyear" ${y === ty ? 'open' : ''}><summary><span>${y}</span><span class="small muted">${rs.length} вн. · главница ${money(round2(rs.reduce((a, r) => a + r.princ, 0)))} · лихва ${money(round2(rs.reduce((a, r) => a + r.interest, 0)))}</span></summary>
        <table class="lnt"><thead><tr><th>№</th><th>Дата</th><th class="num">Вноска</th><th class="num">Главница</th><th class="num">Лихва</th><th class="num">Остатък</th></tr></thead><tbody>
        ${rs.map((r) => `<tr class="${r.date <= today() ? 'paid' : ''}"><td>${r.n}</td><td>${dmy(r.date)}</td><td class="num">${money(r.pay)}</td><td class="num">${money(r.princ)}</td><td class="num">${money(r.interest)}</td><td class="num">${money(r.bal)}</td></tr>`).join('')}
        </tbody></table></details>`).join('')}
    </div>`;
}
// Импорт на кредити от файл: { app:'family-budget-loans', loans:[{ typeId, name, note, loan:{...} }] }
function importLoans(j) {
  S.nw = NW();
  const loans = (j.loans || []).filter((l) => l && l.loan && l.loan.balance > 0 && l.loan.payment > 0);
  if (!loans.length) { alert('Във файла няма кредити.'); return; }
  if (!confirm(`Ще въведа ${loans.length} кредит(а) в Личен баланс:\n${loans.map((l) => `• ${l.name}: остатък ${money(l.loan.balance)}, вноска ${money(l.loan.payment)}${l.loan.insurance ? ` + застраховка ${money(l.loan.insurance)}` : ''}`).join('\n')}\n\nАко кредитът вече е въведен, ще го обновя; ако има празен ред от същия вид, ще го попълня. Продължаваме?`)) return;
  for (const l of loans) {
    const ex = NW().items.find((x) => x.group === 'liab' && x.typeId === l.typeId && (x.loan ? x.name === l.name : x.amount == null));
    const rec = { group: 'liab', typeId: l.typeId || 'other-l', name: l.name, note: l.note || '', link: '', amount: null, loan: { ...l.loan } };
    if (ex) { if (ex.loan && ex.loan.autoBudget === false) rec.loan.autoBudget = false; Object.assign(ex, rec); } else NW().items.push({ id: uid(), ...rec });
  }
  const n = syncLoanRecurring(true);
  save(); location.hash = '#/networth'; render(); toast(`Кредитите са въведени ✓${n ? ` · ${n} плащания добавени в бюджета за месеца` : ''}`);
}

// Импорт на история от Excel (добавя, не заменя): { app:'family-budget-history', transactions:[{id,type,cat:'Деца›Алекс',amount,date,merchant,note}], fundOps:[{id,fund,type,amount,date,note}], balances:{'2026-05-01':{'Банка':1039}} }
function importHistory(j) {
  const fmtDate = (d) => d.split('-').reverse().join('.');
  const have = new Set([...S.transactions.map((t) => t.id), ...S.fundOps.map((o) => o.id)]);
  const txs = (j.transactions || []).filter((t) => t && t.id && !have.has(t.id) && t.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.date));
  const ops = (j.fundOps || []).filter((o) => o && o.id && !have.has(o.id) && o.amount > 0);
  if (!txs.length && !ops.length) { alert('Всичко от този файл вече е въведено.'); return; }
  const dates = [...txs, ...ops].map((x) => x.date).sort();
  const from = dates[0], to = dates[dates.length - 1];
  const already = S.transactions.filter((t) => t.date >= from && t.date <= to).length;
  const sum = (type) => round2(txs.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0));
  if (!confirm(`Импорт от Excel за ${fmtDate(from)} – ${fmtDate(to)}:\n• ${txs.filter((t) => t.type === 'expense').length} разхода за ${money(sum('expense'))}\n• ${txs.filter((t) => t.type === 'income').length} прихода за ${money(sum('income'))}\n• ${ops.length} движения по фондове\n${already ? `\n⚠ За тези месеци вече има ${already} записа — те остават, новите се добавят към тях.\n` : ''}\nНищо съществуващо не се заменя. Продължаваме?`)) return;
  const low = (s) => String(s || '').trim().toLowerCase();
  const catId = (type, path) => {
    if (type === 'expense' && /^кредити$/i.test(path)) return loanCategory();
    let parent = null;
    for (const name of String(path).split('›')) {
      let c = S.categories.find((x) => x.type === type && !x.archived && low(x.name) === low(name) && (x.parentId || null) === parent);
      if (!c) { c = { id: uid(), type, name: name.trim(), icon: parent ? '•' : '📦', color: '#475569', limit: null, expected: null, archived: false, parentId: parent }; S.categories.push(c); }
      parent = c.id;
    }
    return parent;
  };
  let ts = Date.now();
  for (const t of txs) S.transactions.push({ id: t.id, ts: ts++, type: t.type, amount: round2(t.amount), categoryId: catId(t.type, t.cat), splits: null, date: t.date, merchant: t.merchant || '', note: t.note || '' });
  // Фондове: старото начално салдо вече съдържа тези вноски — местим го по-рано и го намаляваме, за да не се броят два пъти
  const fundBy = (name) => S.funds.find((f) => !f.archived && low(f.name) === low(name)) || S.funds.find((f) => !f.archived && low(f.name).includes(low(name).split(' ')[0]));
  const notes = [];
  const byFund = {};
  for (const o of ops) {
    let f = fundBy(o.fund);
    if (!f) { f = { id: uid(), name: o.fund, kind: 'goal', icon: '💰', color: '#475569', target: null, targetMonths: null, archived: false, parentId: null }; S.funds.push(f); }
    S.fundOps.push({ id: o.id, ts: ts++, fundId: f.id, type: o.type === 'withdraw' ? 'withdraw' : 'deposit', amount: round2(o.amount), date: o.date, note: o.note || '' });
    (byFund[f.id] = byFund[f.id] || []).push(o);
  }
  for (const [fid, list] of Object.entries(byFund)) {
    const op = S.fundOps.filter((o) => o.fundId === fid && o.type === 'opening').sort(byDateAsc)[0];
    if (!op) continue;
    const before = list.filter((o) => o.date < op.date);
    if (!before.length) continue;
    const net = before.reduce((s, o) => s + (o.type === 'withdraw' ? -o.amount : o.amount), 0);
    const first = before.map((o) => o.date).sort()[0].slice(0, 8) + '01';
    const amt = round2(op.amount - net);
    notes.push(`${fund(fid)?.name}: начално салдо ${money(op.amount)} към ${fmtDate(op.date)} → ${money(Math.max(0, amt))} към ${fmtDate(first)}`);
    op.amount = Math.max(0, amt); op.date = first; op.note = 'Начално салдо (преизчислено при импорт от Excel)';
  }
  // Наличности по сметки в началото на месеца (само ако за месеца няма въведени)
  let nb = 0;
  for (const [ps, vals] of Object.entries(j.balances || {})) {
    for (const [name, v] of Object.entries(vals || {})) {
      if (v == null) continue;
      const a = S.accounts.find((x) => !x.archived && low(x.name) === low(name));
      if (!a) continue;
      S.balances[ps] = S.balances[ps] || {};
      if (S.balances[ps][a.id] == null) { S.balances[ps][a.id] = round2(v); nb++; }
    }
  }
  save(); render();
  alert(`Импортът е готов ✓\n${txs.length} записа, ${ops.length} движения по фондове${nb ? `, ${nb} начални наличности по сметки` : ''}.${notes.length ? '\n\n' + notes.join('\n') : ''}`);
}

// ---------- Рутер ----------
function route() {
  dropMemo();
  const h = location.hash || '#/';
  const [path, qs] = h.slice(1).split('?');
  const q = new URLSearchParams(qs || '');
  const seg1 = path.split('/').filter(Boolean);
  let html, tab = 'home';
  if (seg1[0] === 'entries') {
    tab = 'entries';
    if (q.has('cat')) { UI.cat = q.get('cat'); UI.filter = 'all'; history.replaceState(null, '', '#/entries'); }
    html = viewEntries();
  } else if (seg1[0] === 'reports') { tab = 'reports'; html = viewReports(); }
  else if (seg1[0] === 'table') { tab = 'table'; html = viewTable(); }
  else if (seg1[0] === 'subs') { tab = 'reports'; html = viewSubs(); }
  else if (seg1[0] === 'funds') { tab = 'funds'; html = viewFunds(); }
  else if (seg1[0] === 'fund') { tab = 'funds'; html = viewFund(seg1[1]); }
  else if (seg1[0] === 'invest') { tab = 'invest'; html = seg1[1] ? viewInvAsset(seg1[1]) : viewInvest(); }
  else if (seg1[0] === 'networth') { tab = 'networth'; html = viewNetWorth(); }
  else if (seg1[0] === 'loan') { tab = 'networth'; html = viewLoan(seg1[1]); }
  else if (seg1[0] === 'settings') {
    tab = 'settings';
    html = seg1[1] === 'categories' ? viewCategories() : seg1[1] === 'templates' ? viewTemplates() : seg1[1] === 'rules' ? viewRules() : seg1[1] === 'accounts' ? viewAccounts() : seg1[1] === 'recurring' ? viewRecurring() : seg1[1] === 'coins' ? viewCoinTypes() : viewSettings();
  } else html = viewHome();
  $('#view').innerHTML = html;
  if (path !== lastPath && animOn()) { const v = $('#view'); v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); clearTimeout(route.h); route.h = setTimeout(() => v.classList.remove('enter'), 900); }
  $('#view').classList.toggle('wide', tab === 'table');
  $$('#tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
  $$('#tabbar a[data-also]').forEach((a) => a.classList.toggle('active-m', a.dataset.also.split(' ').includes(tab))); // „Спестявания“ свети и за Инвестиции/Баланс
  return path;
}
let lastPath = null;
function render() {
  const y = window.scrollY;
  const p = route();
  if (p === lastPath) window.scrollTo(0, y); else window.scrollTo(0, 0);
  lastPath = p;
}
function refreshEntriesList() {
  dropMemo();
  const list = filteredRecords();
  $('#entries-list').innerHTML = entriesBody(list);
  $('#entries-totals').innerHTML = entriesTotals(list);
  const ch = $('#cat-chips'); if (ch) ch.innerHTML = catChips(entriesRange());
}

// ---------- Формуляри ----------
let F = null; // текущ формуляр

function catGrid(type, selected) {
  const list = topCats(type);
  const selTop = selected ? topId(selected) : '';
  const extra = selTop && !list.some((c) => c.id === selTop) && cat(selTop) ? [cat(selTop)] : [];
  const subs = selTop ? subsOf(selTop) : [];
  if (selected && selected !== selTop && !subs.some((c) => c.id === selected) && cat(selected)) subs.push(cat(selected));
  return `<div id="f-cats-wrap"><div class="cat-grid" id="f-cats">${[...list, ...extra].map((c) => `<button type="button" class="cat-opt ${c.id === selTop ? 'on' : ''}" data-action="pick-cat" data-id="${c.id}"><span class="e">${ico(c.icon, c.color)}</span><span class="n">${esc(c.name)}</span>${subsOf(c.id).length ? '<span class="small muted" style="line-height:1">▾</span>' : ''}</button>`).join('')}</div>
    ${subs.length ? `<div class="small muted" style="margin:10px 0 0 2px;font-weight:600">Подкатегория на „${esc(cat(selTop).name)}“</div><div class="chips">
      <button type="button" class="chip ${selected === selTop ? 'on' : ''}" data-action="pick-cat" data-id="${selTop}">Без подкатегория</button>
      ${subs.map((c) => `<button type="button" class="chip ${c.id === selected ? 'on' : ''}" data-action="pick-cat" data-id="${c.id}">${esc(c.icon)} ${esc(c.name)}</button>`).join('')}</div>` : ''}</div>`;
}
function refreshCatGrid() { const w = $('#f-cats-wrap'); if (w && F) w.outerHTML = catGrid(F.type, F.categoryId); }
function catSelect(type, selected, attrs = '') {
  return `<select class="input" ${attrs}><option value="">— категория —</option>${orderedCats(type).map((c) => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${c.parentId ? '   › ' : ''}${esc(c.icon)} ${esc(c.parentId ? c.name : c.name)}</option>`).join('')}</select>`;
}

function openEntry(id, preset = {}) {
  const t = id ? S.transactions.find((x) => x.id === id) : null;
  F = {
    form: 'entry', id: t?.id || null,
    type: t?.type || preset.type || 'expense',
    amount: t && t.amount ? fmtInput(t.amount) : '',
    categoryId: t?.categoryId || preset.categoryId || '',
    date: t?.date || preset.date || today(),
    merchant: t?.merchant || preset.merchant || '', note: t?.note || '',
    splits: t?.splits ? t.splits.map((s) => ({ categoryId: s.categoryId, amount: fmtInput(s.amount) })) : null,
    catManual: !!t || !!preset.categoryId
  };
  renderEntry();
  if (!t) setTimeout(() => $('#f-amount')?.focus(), 60);
}
function syncEntry() {
  if (!F || F.form !== 'entry') return;
  F.amount = $('#f-amount')?.value ?? F.amount;
  F.date = $('#f-date')?.value || F.date;
  F.merchant = $('#f-merchant')?.value ?? F.merchant;
  F.note = $('#f-note')?.value ?? F.note;
  if (F.splits) F.splits = $$('.split-row').map((r) => ({ categoryId: $('select', r).value, amount: $('input', r).value }));
}
function splitInfo() {
  const total = parseAmt(F.amount) || 0;
  const used = round2(F.splits.reduce((a, s) => a + (parseAmt(s.amount) || 0), 0));
  return { total, used, rest: round2(total - used) };
}
function renderSplitInfo() {
  const el = $('#split-info'); if (!el) return;
  const { total, used, rest } = splitInfo();
  el.innerHTML = `Разпределени <b class="num">${money(used)}</b> от <b class="num">${money(total)}</b>${Math.abs(rest) >= 0.005 ? ` · <span class="${rest < 0 ? 'neg' : ''}">остават ${money(rest)}</span> <button type="button" class="link-btn small" data-action="split-fill">попълни остатъка</button>` : ' ✓'}`;
}
function renderEntry() {
  const merchants = [...new Set(S.transactions.map((t) => t.merchant).filter(Boolean))].slice(0, 200);
  const tpls = !F.id ? S.templates.filter((t) => t.type === F.type) : [];
  openSheet(`${sheetHead(F.id ? 'Редакция на запис' : 'Нов запис')}
    ${!F.id ? seg('entry-type', F.type, [['expense', 'Разход'], ['income', 'Приход'], ['fund', 'Към фонд']]) : seg('entry-type', F.type, [['expense', 'Разход'], ['income', 'Приход']])}
    ${tpls.length ? `<div class="chips">${tpls.map((t) => `<button type="button" class="chip" data-action="use-tpl" data-id="${t.id}">⚡ ${esc(t.name)}</button>`).join('')}</div>` : ''}
    <label class="field"><span style="display:flex;justify-content:space-between;align-items:center"><span>Сума (${esc(S.settings.currency)})</span>${F.type === 'expense' ? `<button type="button" class="link-btn small" data-action="qr-scan">📷 ${F.qr ? 'Друга бележка' : 'Сканирай бележка'}</button>` : ''}</span><input id="f-amount" class="input amount-input num" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(F.amount)}"></label>
    ${F.qr ? `<div class="qr-info">🧾 Бон № ${esc(F.qr.no || '—')} · каса ${esc(F.qr.dev || '—')}${F.qr.time ? ` · ${esc(F.qr.time.slice(0, 5))} ч.` : ''}${F.qr.known ? ' · <b>магазинът е познат</b>' : ' · <span class="muted">напиши търговеца — ще го запомня за тази каса</span>'}</div>` : ''}
    ${F.splits ? `<div class="field"><span>Разделяне по категории</span>
        <div id="split-rows">${F.splits.map((s, i) => `<div class="split-row">${catSelect(F.type, s.categoryId, 'data-split-cat')}<input class="input num" inputmode="decimal" placeholder="0,00" value="${esc(s.amount)}" data-split-amt><button type="button" class="icon-btn" data-action="split-del" data-i="${i}" aria-label="Премахни">✕</button></div>`).join('')}</div>
        <div class="row between" style="margin-top:8px"><button type="button" class="link-btn" data-action="split-add">＋ Ред</button><button type="button" class="link-btn" data-action="split-off">Без разделяне</button></div>
        <div class="hint" id="split-info"></div></div>`
      : `<div class="field"><span style="display:flex;justify-content:space-between;align-items:center"><span>Категория</span><button type="button" class="link-btn small" data-action="split-on">Раздели по категории</button></span>${catGrid(F.type, F.categoryId)}</div>`}
    <div class="field"><span>Дата</span>
      <div class="row" style="gap:6px"><button type="button" class="chip ${F.date === today() ? 'on' : ''}" data-action="set-date" data-v="${today()}">Днес</button><button type="button" class="chip ${F.date === addDays(today(), -1) ? 'on' : ''}" data-action="set-date" data-v="${addDays(today(), -1)}">Вчера</button><input id="f-date" type="date" class="input grow" value="${esc(F.date)}"></div></div>
    <label class="field"><span>${F.type === 'income' ? 'Източник' : 'Търговец'} (по желание)</span><input id="f-merchant" class="input" list="merchant-list" autocomplete="off" value="${esc(F.merchant)}" placeholder="${F.type === 'income' ? 'напр. работодател' : 'напр. Lidl'}">
      <datalist id="merchant-list">${merchants.map((m) => `<option value="${esc(m)}">`).join('')}</datalist></label>
    <label class="field"><span>Бележка (по желание)</span><input id="f-note" class="input" value="${esc(F.note)}" placeholder="напр. седмично пазаруване"></label>
    <div class="sheet-actions">
      ${F.id ? `<button class="btn danger" data-action="del-entry">Изтрий</button>` : `<button class="btn" data-action="save-entry" data-more="1">Запази и още</button>`}
      <button class="btn primary" data-action="save-entry">Запази</button>
    </div>
    ${!F.id ? `<div style="text-align:center;margin-top:10px"><button class="link-btn small" data-action="entry-to-tpl">Запази като шаблон</button></div>` : ''}`);
  if (F.splits) renderSplitInfo();
}
function saveEntry(more) {
  syncEntry();
  // Празна сума е позволена: записът се пази като 0 и се показва „без сума“, за да се допълни по-късно.
  const blank = String(F.amount ?? '').trim() === '';
  const amount = blank ? 0 : parseAmt(F.amount);
  if (!blank && !(amount >= 0)) { toast('Невалидна сума'); shake($('#f-amount')); $('#f-amount')?.focus(); return; }
  if (F.splits && !(amount > 0)) { toast('При разделяне въведи обща сума'); shake($('#f-amount')); $('#f-amount')?.focus(); return; }
  let categoryId = F.categoryId, splits = null;
  if (F.splits) {
    const rows = F.splits.map((s) => ({ categoryId: s.categoryId, amount: parseAmt(s.amount) })).filter((s) => s.categoryId && s.amount > 0);
    if (!rows.length) { toast('Попълни поне един ред'); return; }
    const used = round2(rows.reduce((a, s) => a + s.amount, 0));
    if (Math.abs(used - amount) >= 0.005) { toast(`Разпределени са ${money(used)} от ${money(amount)}`); return; }
    // обедини еднакви категории
    const m = {}; rows.forEach((r) => (m[r.categoryId] = round2((m[r.categoryId] || 0) + r.amount)));
    const merged = Object.entries(m).map(([c, a]) => ({ categoryId: c, amount: a }));
    if (merged.length === 1) categoryId = merged[0].categoryId; else { splits = merged; categoryId = merged[0].categoryId; }
  } else if (!categoryId) { toast('Избери категория'); shake($('#f-cats')); return; }
  const rec = { type: F.type, amount, categoryId, splits, date: F.date || today(), merchant: F.merchant.trim(), note: F.note.trim() };
  if (F.qr) rec.qr = F.qr.key;
  // Предстояща сметка без сума: щом сумата се въвежда преди срока, питаме дали вече е платена (тогава е разход от днес)
  const old = F.id && S.transactions.find((x) => x.id === F.id);
  if (old?.recurringId && !old.amount && amount > 0 && rec.date > today() && confirm(`Платена ли е вече?\n\nOK — отчита се като разход днес.\nОтказ — остава предстояща за ${dmy(rec.date)}.`)) rec.date = today();
  const goals = goalsReached();
  let newId = null;
  if (F.id) {
    const t = Object.assign(S.transactions.find((x) => x.id === F.id), rec);
    // разход, платен с теглене от фонд: тегленето следва сумата и датата
    const op = t.fromOp && S.fundOps.find((o) => o.id === t.fromOp);
    if (op) { if (rec.type === 'expense' && amount > 0) { op.amount = amount; op.date = rec.date; } else { delete op.txId; delete t.fromOp; } }
  } else { newId = uid(); S.transactions.push({ id: newId, ts: Date.now(), ...rec }); flash(newId); }
  if (rec.merchant && !splits) S.rules[rec.merchant.toLowerCase()] = categoryId;
  if (F.qr?.dev && rec.merchant) (S.qrShops = S.qrShops || {})[F.qr.dev] = rec.merchant; // следващия път касата се познава
  save();
  const type = F.type, date = rec.date, wasEdit = !!F.id;
  const undo = newId ? () => { S.transactions = S.transactions.filter((t) => t.id !== newId); save(); render(); toast('Записът е премахнат'); } : null;
  const msg = `✓ Записано${amount ? ': ' + money(amount) : ''}`;
  if (more) {
    toast(msg, undo);
    F = { form: 'entry', id: null, type, amount: '', categoryId: '', date, merchant: '', note: '', splits: null, catManual: false, qr: null };
    renderEntry(); render();
    setTimeout(() => $('#f-amount')?.focus(), 60);
  } else { closeSheet(); render(); toast(wasEdit ? 'Промените са запазени' : msg, undo); }
  celebrateGoals(goals);
}
// Новият/върнатият ред светва за момент в списъка
function flash(id) { UI.flashId = id; clearTimeout(flash.h); flash.h = setTimeout(() => (UI.flashId = null), 1200); }
// Изтриване с „Отмени“ (плъзгане наляво или бутона „Изтрий“)
// Теглене от фонд и свързаният с него разход се трият и връщат заедно.
function deleteRecord(kind, id) {
  const listOf = (k) => (k === 'fund' ? S.fundOps : S.transactions);
  const take = (k, rid) => { const a = listOf(k), i = a.findIndex((x) => x.id === rid); return i < 0 ? null : { k, i, rec: a.splice(i, 1)[0] }; };
  const main = take(kind, id);
  if (!main) return;
  const pairId = kind === 'fund' ? main.rec.txId : main.rec.fromOp;
  const pair = pairId ? take(kind === 'fund' ? 'tx' : 'fund', pairId) : null;
  save(); render();
  toast(pair ? 'Тегленето и разходът са изтрити' : kind === 'fund' ? 'Движението е изтрито' : 'Записът е изтрит', () => {
    for (const x of [main, pair].filter(Boolean)) { const a = listOf(x.k); if (!a.some((y) => y.id === x.rec.id)) a.splice(Math.min(x.i, a.length), 0, x.rec); }
    flash(main.rec.id); save(); render(); toast('Върнат ✓');
  });
}

// --- Касова бележка: QR код ---
// Българските фискални бонове (Наредба Н-18) имат QR код с текст от вида
//   „<№ на ФП/касата>*<№ на бона>*<дата>*<час>*<сума>“, напр. 50163508*0003464*2026-12-05*12:34:56*23.45
// Разчитаме полетата гъвкаво — по вид, а не по позиция.
function parseReceiptQR(text) {
  const parts = String(text || '').trim().split('*').map((s) => s.trim());
  if (parts.length < 3) return null;
  let date = null, time = null, amount = null, iDate = -1;
  parts.forEach((p, i) => {
    let m;
    if (!date && (m = p.match(/^(\d{4})-(\d{2})-(\d{2})$/))) { date = `${m[1]}-${m[2]}-${m[3]}`; iDate = i; }
    else if (!date && (m = p.match(/^(\d{2})[.\/](\d{2})[.\/](\d{4})$/))) { date = `${m[3]}-${m[2]}-${m[1]}`; iDate = i; }
    else if (!time && /^\d{1,2}:\d{2}(:\d{2})?$/.test(p)) time = p;
  });
  for (let i = parts.length - 1; i > iDate; i--) { // сумата е след датата (последното число с десетични)
    if (/^-?\d+([.,]\d{1,2})?$/.test(parts[i]) && !/^\d{1,2}:\d{2}/.test(parts[i])) { amount = parseFloat(parts[i].replace(',', '.')); break; }
  }
  if (!date || !(amount > 0)) return null;
  const ids = parts.slice(0, iDate).filter((p) => /^\d+$/.test(p));
  const dev = ids[0] || '', no = ids[1] || '';
  return { dev, no, date, time, amount: round2(amount), key: `${dev}*${no}*${date}`, raw: text };
}
function applyReceipt(q) {
  syncEntry();
  const dup = S.transactions.find((t) => t.qr === q.key && t.id !== F.id);
  if (dup && !confirm(`Тази бележка вече е въведена (${fmtInput(dup.amount)} € на ${dup.date.split('-').reverse().join('.')}${dup.merchant ? ', ' + dup.merchant : ''}). Да я въведа ли пак?`)) return;
  const shop = S.qrShops?.[q.dev] || '';
  F.amount = fmtInput(q.amount); F.date = q.date;
  F.qr = { ...q, known: !!shop };
  if (shop && !F.merchant) F.merchant = shop;
  if (F.merchant && !F.catManual && !F.splits) { const cid = S.rules[F.merchant.toLowerCase()]; if (cid && cat(cid)) F.categoryId = cid; }
  renderEntry();
  toast(`Бележка: ${money(q.amount)} от ${q.date.split('-').reverse().join('.')}`);
  if (!F.merchant) setTimeout(() => $('#f-merchant')?.focus(), 80);
}
const QR = {
  stream: null, raf: 0, busy: false, detector: null,
  async lib() {
    if (window.jsQR) return window.jsQR;
    await new Promise((ok, bad) => { const s = document.createElement('script'); s.src = 'jsQR.js'; s.onload = ok; s.onerror = () => bad(new Error('jsQR не се зареди')); document.head.appendChild(s); });
    return window.jsQR;
  },
  async decode(src, w, h) { // src: video или изображение
    if (this.detector) { try { const r = await this.detector.detect(src); if (r[0]?.rawValue) return r[0].rawValue; } catch { this.detector = null; } }
    const c = this.canvas || (this.canvas = document.createElement('canvas'));
    const k = Math.min(1, 900 / Math.max(w, h));
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(src, 0, 0, c.width, c.height);
    const img = g.getImageData(0, 0, c.width, c.height);
    const jsQR = await this.lib();
    return jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' })?.data || null;
  },
  async open(quick = false) {
    this.quick = quick;
    if ('BarcodeDetector' in window) { try { if ((await BarcodeDetector.getSupportedFormats()).includes('qr_code')) this.detector = new BarcodeDetector({ formats: ['qr_code'] }); } catch { this.detector = null; } }
    const el = document.createElement('div');
    el.id = 'qr-ov';
    el.innerHTML = `<video playsinline muted></video><div class="qr-frame"></div>
      <div class="qr-top">Насочи камерата към QR кода на бележката</div>
      <div class="qr-bottom"><label class="btn">🖼 От снимка<input type="file" accept="image/*" id="qr-file" hidden></label><button class="btn" data-action="qr-close">Затвори</button></div>
      <div class="qr-msg" id="qr-msg"></div>`;
    document.body.appendChild(el);
    $('#qr-file').addEventListener('change', (e) => this.fromFile(e.target.files[0]));
    try { await this.lib(); } catch { /* без jsQR: само BarcodeDetector */ }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      const v = $('#qr-ov video'); v.srcObject = this.stream; await v.play();
      const tick = async () => {
        if (!this.stream) return;
        if (!this.busy && v.readyState >= 2 && v.videoWidth) {
          this.busy = true;
          let txt = null;
          try { txt = await this.decode(v, v.videoWidth, v.videoHeight); } catch { /* следващ кадър */ }
          this.busy = false;
          if (txt && this.found(txt)) return;
        }
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    } catch (e) {
      $('#qr-msg').textContent = 'Няма достъп до камерата. Разреши я в настройките на браузъра или избери „От снимка“.';
    }
  },
  async fromFile(file) {
    if (!file) return;
    const msg = $('#qr-msg'); if (msg) msg.textContent = 'Търся QR кода…';
    try {
      const bmp = await createImageBitmap(file);
      let txt = await this.decode(bmp, bmp.width, bmp.height);
      if (!txt && Math.max(bmp.width, bmp.height) > 900) { // малък код на голяма снимка — пробвай средата
        const c = document.createElement('canvas'), s = Math.min(bmp.width, bmp.height) * 0.6;
        c.width = c.height = Math.round(s); c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, s, s);
        txt = await this.decode(c, c.width, c.height);
      }
      if (txt) this.found(txt); else if (msg) msg.textContent = 'Не намерих QR код. Снимай по-отблизо и на светло.';
    } catch { if (msg) msg.textContent = 'Снимката не може да се прочете.'; }
  },
  // true = бележката е разчетена и скенерът е затворен; false = друг QR код, продължаваме да търсим
  found(txt) {
    const q = parseReceiptQR(txt);
    if (!q) { const m = $('#qr-msg'); if (m) m.textContent = `Това не е QR код от касова бележка: „${txt.slice(0, 60)}“`; return false; }
    navigator.vibrate?.(60);
    this.close();
    if (this.quick || !F || F.form !== 'entry') { openEntry(null, { type: 'expense' }); F.catManual = false; }
    applyReceipt(q);
    return true;
  },
  close() {
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null;
    $('#qr-ov')?.remove();
  }
};

// --- Операции с фондове ---
function openOp(id, preset = {}) {
  const o = id ? S.fundOps.find((x) => x.id === id) : null;
  const activeFunds = S.funds.filter((f) => !f.archived);
  F = { form: 'op', id: o?.id || null, fundId: o?.fundId || preset.fundId || activeFunds[0]?.id || '', type: o?.type || preset.type || 'deposit', amount: o ? fmtInput(o.amount) : '', date: o?.date || today(), note: o?.note || '', fromEntry: !!preset.fromEntry, txId: o?.txId || null, wcat: (o?.txId && S.transactions.find((t) => t.id === o.txId)?.categoryId) || '' };
  if (!S.funds.length) { toast('Първо създай фонд'); F = null; location.hash = '#/funds'; return; }
  renderOp();
  if (!o) setTimeout(() => $('#f-amount')?.focus(), 60);
}
function syncOp() {
  if (!F || F.form !== 'op') return;
  F.amount = $('#f-amount')?.value ?? F.amount; F.date = $('#f-date')?.value || F.date; F.note = $('#f-note')?.value ?? F.note; F.fundId = $('#f-fund')?.value || F.fundId; F.wcat = $('#f-wcat')?.value ?? F.wcat;
}
// Теглене от аварийния фонд (и подфондовете му) изисква да се избере за какъв разход са парите.
// Старите тегления без свързан разход остават както са.
function fundNeedsPurpose(fid) {
  const f = fund(fid), r = f?.parentId ? fund(f.parentId) : f;
  return !!r && (r.kind === 'emergency' || r.name.trim().toLowerCase() === 'касичка');
}
const withdrawPurpose = () => F.type === 'withdraw' && fundNeedsPurpose(F.fundId) && (!F.id || !!F.txId);
function renderOp() {
  const f = fund(F.fundId);
  const isInv = f?.kind === 'investment';
  if (F.type === 'value' && !isInv) F.type = 'deposit';
  const opts = [['deposit', 'Вноска'], ['withdraw', 'Теглене']]; if (isInv) opts.push(['value', 'Стойност']); opts.push(['opening', 'Нач. салдо']);
  const funds = orderedFunds(true).filter((x) => !x.archived || x.id === F.fundId);
  openSheet(`${sheetHead(F.id ? 'Редакция на движение' : 'Движение във фонд')}
    ${F.fromEntry ? seg('entry-type', 'fund', [['expense', 'Разход'], ['income', 'Приход'], ['fund', 'Към фонд']]) + '<div style="height:10px"></div>' : ''}
    <label class="field" style="margin-top:0"><span>Фонд</span><select id="f-fund" class="input" data-change="op-fund">${funds.map((x) => `<option value="${x.id}" ${x.id === F.fundId ? 'selected' : ''}>${x.parentId ? '   › ' : ''}${esc(x.icon)} ${esc(x.name)}</option>`).join('')}</select></label>
    <div class="field">${seg('op-type', F.type, opts)}</div>
    <p class="hint">${F.type === 'deposit' ? 'Парите излизат от бюджета и отиват във фонда. Не се броят за разход.' : F.type === 'withdraw' ? 'Парите се връщат от фонда в бюджета.' : F.type === 'opening' ? 'Сумата, която вече е била във фонда, преди да започнеш да го водиш тук. Замества предишното начално салдо (не се добавя към него). Не засяга бюджета.' : 'Въведи текущата пазарна стойност на целия фонд. Не засяга бюджета.'}</p>
    <label class="field"><span>${F.type === 'value' ? 'Текуща стойност' : F.type === 'opening' ? 'Начално салдо' : 'Сума'} (${esc(S.settings.currency)})</span><input id="f-amount" class="input amount-input num" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(F.amount)}"></label>
    ${withdrawPurpose() ? `<label class="field"><span>За какво ще се използват парите? (задължително)</span>${catSelect('expense', F.wcat, 'id="f-wcat"').replace(/<option value="([^"]+)"[^>]*>[^<]*<\/option>/g, (o, id) => (cat(id)?.fundId ? '' : o))}</label>
      <p class="hint">Сумата влиза в бюджета и веднага отива за този разход: разходите растат, спестеното намалява, а свободният остатък не се променя.</p>` : ''}
    <label class="field"><span>Дата</span><input id="f-date" type="date" class="input" value="${esc(F.date)}"></label>
    <label class="field"><span>Бележка (по желание)</span><input id="f-note" class="input" value="${esc(F.note)}" placeholder="${F.type === 'withdraw' ? 'напр. ремонт на колата' : ''}"></label>
    <div class="sheet-actions">${F.id ? `<button class="btn danger" data-action="del-op">Изтрий</button>` : ''}<button class="btn primary" data-action="save-op">Запази</button></div>`);
}
function saveOp() {
  syncOp();
  const amount = parseAmt(F.amount);
  if (!(amount > 0) && !(F.type === 'value' && amount === 0)) { toast('Въведи сума'); shake($('#f-amount')); return; }
  if (!F.fundId) { toast('Избери фонд'); return; }
  const wantTx = withdrawPurpose();
  if (wantTx && !F.wcat) { toast('Избери за какво ще се използват парите'); shake($('#f-wcat')); $('#f-wcat')?.focus(); return; }
  const goals = goalsReached();
  const rec = { fundId: F.fundId, type: F.type, amount, date: F.date || today(), note: F.note.trim() };
  // Началното салдо е едно за фонд: новото замества старото (не се добавя към него)
  if (rec.type === 'opening') {
    const old = S.fundOps.filter((o) => o.fundId === rec.fundId && o.type === 'opening' && o.id !== F.id);
    if (old.length) S.fundOps = S.fundOps.filter((o) => !old.includes(o));
  }
  let op;
  if (F.id) op = Object.assign(S.fundOps.find((o) => o.id === F.id), rec);
  else { op = { id: uid(), ts: Date.now(), ...rec }; S.fundOps.push(op); flash(op.id); }
  // Свързан разход: същата сума и дата, в избраната категория
  const linked = op.txId && S.transactions.find((t) => t.id === op.txId);
  if (wantTx) {
    const tx = { type: 'expense', amount, categoryId: F.wcat, splits: null, date: rec.date, note: rec.note || `от ${fundName(rec.fundId)}`, fromOp: op.id };
    if (linked) Object.assign(linked, tx);
    else { const id = uid(); S.transactions.push({ id, ts: Date.now(), merchant: '', ...tx }); op.txId = id; }
  } else if (linked) { S.transactions = S.transactions.filter((t) => t !== linked); delete op.txId; }
  else delete op.txId;
  const msg = wantTx ? `✓ ${money(amount)} от фонда → ${catName(F.wcat)}` : 'Записано ✓';
  save(); closeSheet(); render(); toast(msg);
  celebrateGoals(goals);
}

// --- Категории ---
function openCat(id, preset = {}) {
  const c = id ? cat(id) : null;
  const parent = preset.parentId && cat(preset.parentId);
  F = { form: 'cat', id: c?.id || null, type: c?.type || parent?.type || UI.catTab, parentId: c?.parentId || preset.parentId || '', name: c?.name || '', icon: c?.icon || (UI.catTab === 'income' ? '💰' : '📦'), color: c?.color || COLORS[S.categories.length % COLORS.length], limit: fmtInput(c?.limit ?? ''), expected: fmtInput(c?.expected ?? ''), archived: !!c?.archived, fundId: c?.fundId || '' };
  renderCat();
}
function syncCat() { if (!F || F.form !== 'cat') return; F.name = $('#f-name')?.value ?? F.name; F.parentId = $('#f-parent') ? $('#f-parent').value : F.parentId; F.limit = $('#f-limit')?.value ?? F.limit; F.expected = $('#f-expected')?.value ?? F.expected; F.fundId = $('#f-fundlink') ? $('#f-fundlink').value : F.fundId; }
function renderCat() {
  const used = F.id ? S.transactions.filter((t) => parts(t).some((p) => p.categoryId === F.id)).length : 0;
  const others = orderedCats(F.type).filter((c) => c.id !== F.id && c.parentId !== F.id);
  const hasSubs = F.id && subsOf(F.id, true).length > 0;
  const parents = topCats(F.type).filter((c) => c.id !== F.id);
  openSheet(`${sheetHead(F.id ? 'Категория' : F.parentId ? 'Нова подкатегория' : 'Нова категория')}
    <div class="row" style="gap:12px;margin-top:6px">${badge(F.icon, F.color)}<input id="f-name" class="input grow" placeholder="Име на категорията" value="${esc(F.name)}"></div>
    ${hasSubs ? `<p class="hint">Основна категория с ${subsOf(F.id, true).length} подкатегории.</p><div class="row wrap" style="gap:6px;margin-top:6px">${subsOf(F.id, true).map((s) => `<button type="button" class="chip" data-action="edit-cat" data-id="${s.id}">${esc(s.icon)} ${esc(s.name)}${s.archived ? ' (архив)' : ''}</button>`).join('')}</div>`
      : `<label class="field"><span>Подкатегория на</span><select id="f-parent" class="input"><option value="">— основна категория —</option>${parents.map((p) => `<option value="${p.id}" ${p.id === F.parentId ? 'selected' : ''}>${esc(p.icon)} ${esc(p.name)}</option>`).join('')}</select></label>`}
    ${F.id && !F.parentId ? `<button type="button" class="link-btn" data-action="new-subcat" data-id="${F.id}" style="margin-top:8px">＋ Добави подкатегория</button>` : ''}
    <div class="field"><span>Иконка</span><div class="emoji-grid">${EMOJIS.map((e) => `<button type="button" class="${e === F.icon ? 'on' : ''}" data-action="pick-emoji" data-v="${e}">${e}</button>`).join('')}</div></div>
    <div class="field"><span>Цвят</span><div class="color-row">${COLORS.map((c) => `<button type="button" class="${c === F.color ? 'on' : ''}" style="background:${c}" data-action="pick-color" data-v="${c}" aria-label="${c}"></button>`).join('')}</div></div>
    ${F.type === 'expense'
      ? `<label class="field"><span>Месечен лимит (по желание)</span><input id="f-limit" class="input num" inputmode="decimal" placeholder="без лимит" value="${esc(F.limit)}"></label>
        <label class="field"><span>Парите отиват във фонд (по желание)</span><select id="f-fundlink" class="input"><option value="">— не —</option>${orderedFunds(true).filter((f) => !f.archived || f.id === F.fundId).map((f) => `<option value="${f.id}" ${f.id === F.fundId ? 'selected' : ''}>${esc(f.icon)} ${esc(fundName(f.id))}</option>`).join('')}</select></label>
        <p class="hint">Например „Касичка“: записът е разход (излиза от бюджета), но сумата се добавя и към фонда.</p>`
      : `<label class="field"><span>Очаквана месечна сума (по желание)</span><input id="f-expected" class="input num" inputmode="decimal" placeholder="напр. заплата" value="${esc(F.expected)}"></label>`}
    <div class="sheet-actions"><button class="btn primary" data-action="save-cat">Запази</button></div>
    ${F.id ? `<div class="card" style="margin-top:18px"><h2>Архивиране и изтриване</h2>
      <p class="small muted" style="margin-top:0">Категорията има ${used} записа.</p>
      <button class="btn block" data-action="${F.archived ? 'unarchive-cat' : 'archive-cat'}" data-id="${F.id}">${F.archived ? 'Върни от архива' : 'Архивирай (скрий, запази записите)'}</button>
      ${used ? `<label class="field"><span>Премести записите в (и изтрий / слей)</span><select id="f-move" class="input"><option value="">— избери категория —</option>${others.map((c) => `<option value="${c.id}">${esc(c.icon)} ${esc(catName(c.id))}</option>`).join('')}</select></label>` : ''}
      <button class="btn danger block" data-action="del-cat" style="margin-top:8px">${used ? 'Премести записите и изтрий' : 'Изтрий категорията'}</button></div>` : ''}`);
}
function saveCat() {
  syncCat();
  const name = F.name.trim();
  if (!name) { toast('Въведи име'); return; }
  const limit = parseAmt(F.limit), expected = parseAmt(F.expected);
  const rec = { name, icon: F.icon, color: F.color, limit: limit > 0 ? limit : null, expected: expected > 0 ? expected : null, parentId: F.parentId || null, fundId: F.type === 'expense' && F.fundId ? F.fundId : null };
  if (F.id) Object.assign(cat(F.id), rec);
  else {
    const c = { id: uid(), type: F.type, archived: false, ...rec };
    // вмъкни след последната категория от същия тип / същата основна
    let idx = -1; S.categories.forEach((x, i) => { if (x.type === F.type && (!rec.parentId || x.id === rec.parentId || x.parentId === rec.parentId)) idx = i; });
    S.categories.splice(idx + 1, 0, c);
  }
  save(); closeSheet(); render(); toast('Запазено ✓');
}
function deleteCat() {
  const id = F.id;
  if (subsOf(id, true).length) { toast('Първо изтрий или премести подкатегориите ѝ'); return; }
  const used = S.transactions.filter((t) => parts(t).some((p) => p.categoryId === id));
  let target = null;
  if (used.length) {
    target = $('#f-move')?.value;
    if (!target) { toast('Избери къде да се преместят записите'); return; }
    if (!confirm(`${used.length} записа ще се преместят в „${cat(target).name}“, а категорията ще се изтрие. Продължаваме?`)) return;
    for (const t of used) {
      if (t.splits) {
        t.splits.forEach((s) => { if (s.categoryId === id) s.categoryId = target; });
        const m = {}; t.splits.forEach((s) => (m[s.categoryId] = round2((m[s.categoryId] || 0) + s.amount)));
        t.splits = Object.entries(m).map(([c, a]) => ({ categoryId: c, amount: a }));
        if (t.splits.length === 1) t.splits = null;
        t.categoryId = t.splits ? t.splits[0].categoryId : target;
      } else t.categoryId = target;
    }
  } else if (!confirm('Да изтрия ли категорията?')) return;
  S.categories = S.categories.filter((c) => c.id !== id);
  for (const k of Object.keys(S.rules)) if (S.rules[k] === id) { if (target) S.rules[k] = target; else delete S.rules[k]; }
  if (target) (S.recurring || []).forEach((b) => { if (b.categoryId === id) b.categoryId = target; }); // и повтарящите се сметки
  if (target) S.templates.forEach((t) => { if (t.categoryId === id) t.categoryId = target; });
  else S.templates = S.templates.filter((t) => t.categoryId !== id);
  save(); closeSheet(); render(); toast('Категорията е изтрита');
}

// --- Фондове ---
function openFund(id, preset = {}) {
  const f = id ? fund(id) : null;
  const parent = preset.parentId && fund(preset.parentId);
  F = { form: 'fund', id: f?.id || null, parentId: f?.parentId || preset.parentId || '', name: f?.name || '', kind: f?.kind || parent?.kind || 'goal', icon: f?.icon || '🎯', color: f?.color || '#1d4ed8', target: fmtInput(f?.target ?? ''), targetMonths: f?.targetMonths ?? (f ? '' : 6), archived: !!f?.archived, inv: f?.inv || '' };
  renderFund();
}
function syncFund() { if (!F || F.form !== 'fund') return; F.name = $('#f-name')?.value ?? F.name; F.target = $('#f-target')?.value ?? F.target; F.targetMonths = $('#f-months')?.value ?? F.targetMonths; F.kind = $('#f-kind')?.value || F.kind; F.inv = $('#f-inv')?.value ?? F.inv; F.parentId = $('#f-fparent') ? $('#f-fparent').value : F.parentId; }
function renderFund() {
  const n = F.id ? S.fundOps.filter((o) => o.fundId === F.id).length : 0;
  const hasSubs = F.id && subFundsOf(F.id, true).length > 0;
  const parents = topFunds().filter((x) => x.id !== F.id);
  openSheet(`${sheetHead(F.id ? 'Фонд' : F.parentId ? 'Нов подфонд' : 'Нов фонд')}
    <div class="row" style="gap:12px;margin-top:6px">${badge(F.icon, F.color)}<input id="f-name" class="input grow" placeholder="напр. Почивка 2027" value="${esc(F.name)}"></div>
    ${hasSubs ? `<p class="hint">Основен фонд с ${subFundsOf(F.id, true).length} подфонда. Стойността му е сборът от тях.</p>`
      : `<label class="field"><span>Подфонд на</span><select id="f-fparent" class="input"><option value="">— основен фонд —</option>${parents.map((p) => `<option value="${p.id}" ${p.id === F.parentId ? 'selected' : ''}>${esc(p.icon)} ${esc(p.name)}</option>`).join('')}</select></label>`}
    <label class="field"><span>Вид</span><select id="f-kind" class="input" data-change="fund-kind">${Object.entries(KIND_LABEL).map(([k, l]) => `<option value="${k}" ${k === F.kind ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${F.kind === 'emergency' ? `<label class="field"><span>Цел в месеци разходи</span><input id="f-months" class="input num" inputmode="numeric" value="${esc(F.targetMonths)}" placeholder="напр. 6"></label><p class="hint">Целта се смята като брой месеци × средните ти месечни разходи. Или задай фиксирана сума по-долу.</p>` : ''}
    ${F.kind === 'investment' && !hasSubs ? `<label class="field"><span>Стойност на фонда</span><select id="f-inv" class="input"><option value="">въвеждам я ръчно</option>${Object.entries(FUND_INV).map(([k, [l]]) => `<option value="${k}" ${k === F.inv ? 'selected' : ''}>от Инвестиции: ${l}</option>`).join('')}</select></label><p class="hint">„От Инвестиции“ събира позициите ти по текущите цени и се обновява сама.</p>` : ''}
    <label class="field"><span>Целева сума (по желание)</span><input id="f-target" class="input num" inputmode="decimal" value="${esc(F.target)}" placeholder="без цел"></label>
    <div class="field"><span>Иконка</span><div class="emoji-grid">${EMOJIS.map((e) => `<button type="button" class="${e === F.icon ? 'on' : ''}" data-action="pick-emoji" data-v="${e}">${e}</button>`).join('')}</div></div>
    <div class="field"><span>Цвят</span><div class="color-row">${COLORS.concat('#1d4ed8').map((c) => `<button type="button" class="${c === F.color ? 'on' : ''}" style="background:${c}" data-action="pick-color" data-v="${c}" aria-label="${c}"></button>`).join('')}</div></div>
    <div class="sheet-actions"><button class="btn primary" data-action="save-fund">Запази</button></div>
    ${F.id ? `<div class="card" style="margin-top:18px"><h2>Архивиране и изтриване</h2>
      <button class="btn block" data-action="archive-fund">${F.archived ? 'Върни от архива' : 'Архивирай фонда'}</button>
      <button class="btn danger block" data-action="del-fund" style="margin-top:8px">Изтрий фонда${n ? ` и ${n} движения` : ''}</button></div>` : ''}`);
}
function saveFund() {
  syncFund();
  const name = F.name.trim(); if (!name) { toast('Въведи име'); return; }
  const target = parseAmt(F.target), months = parseInt(F.targetMonths, 10);
  const rec = { name, kind: F.kind, icon: F.icon, color: F.color, target: target > 0 ? target : null, targetMonths: F.kind === 'emergency' && months > 0 ? months : null, parentId: F.parentId || null, inv: F.kind === 'investment' && F.inv ? F.inv : null };
  if (F.id) Object.assign(fund(F.id), rec); else S.funds.push({ id: uid(), archived: false, ...rec });
  save(); closeSheet(); render(); toast('Запазено ✓');
}

// --- Шаблони ---
function openTpl(id, from) {
  const t = id ? S.templates.find((x) => x.id === id) : null;
  F = { form: 'tpl', id: t?.id || null, name: t?.name || from?.name || '', type: t?.type || from?.type || 'expense', amount: fmtInput(t?.amount ?? from?.amount ?? ''), categoryId: t?.categoryId || from?.categoryId || '', merchant: t?.merchant || from?.merchant || '' };
  renderTpl();
}
function syncTpl() { if (!F || F.form !== 'tpl') return; F.name = $('#f-name')?.value ?? F.name; F.amount = $('#f-amount')?.value ?? F.amount; F.merchant = $('#f-merchant')?.value ?? F.merchant; }
function renderTpl() {
  openSheet(`${sheetHead(F.id ? 'Шаблон' : 'Нов шаблон')}
    ${seg('tpl-type', F.type, [['expense', 'Разход'], ['income', 'Приход']])}
    <label class="field"><span>Име на шаблона</span><input id="f-name" class="input" value="${esc(F.name)}" placeholder="напр. Кафе"></label>
    <label class="field"><span>Сума (празно = въвеждаш всеки път)</span><input id="f-amount" class="input num" inputmode="decimal" value="${esc(F.amount)}" placeholder="0,00"></label>
    <div class="field"><span>Категория</span>${catGrid(F.type, F.categoryId)}</div>
    <label class="field"><span>Търговец (по желание)</span><input id="f-merchant" class="input" value="${esc(F.merchant)}"></label>
    <div class="sheet-actions">${F.id ? `<button class="btn danger" data-action="del-tpl">Изтрий</button>` : ''}<button class="btn primary" data-action="save-tpl">Запази</button></div>`);
}
function saveTpl() {
  syncTpl();
  if (!F.name.trim()) { toast('Въведи име'); return; }
  if (!F.categoryId) { toast('Избери категория'); return; }
  const a = parseAmt(F.amount);
  const rec = { name: F.name.trim(), type: F.type, amount: a > 0 ? a : null, categoryId: F.categoryId, merchant: F.merchant.trim() };
  if (F.id) Object.assign(S.templates.find((t) => t.id === F.id), rec); else S.templates.push({ id: uid(), ...rec });
  save(); closeSheet(); render(); toast('Шаблонът е запазен ✓');
}

// ---------- Проверка на данните ----------
// Търси несъответствия (изгубени връзки, липсващи категории/фондове, грешни суми и дати). Всяка находка носи поправка.
function scanData() {
  const out = [], add = (group, text, fix) => out.push({ group, text, fix });
  const okDate = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(parseD(d));
  const okAmt = (a) => typeof a === 'number' && isFinite(a) && a >= 0;
  const catIds = new Set(S.categories.map((c) => c.id)), fundIds = new Set(S.funds.map((f) => f.id));
  const txById = new Map(), opById = new Map();
  const other = (type) => () => {
    let c = S.categories.find((x) => x.type === type && !x.parentId && !x.archived && x.name === 'Други');
    if (!c) { c = { id: uid(), type, name: 'Други', icon: type === 'income' ? '💰' : '📦', color: '#475569', limit: null, expected: null, archived: false, parentId: null }; S.categories.push(c); }
    return c.id;
  };
  let lostFund = null;
  const lostFundId = () => { if (!lostFund) { lostFund = { id: uid(), name: 'Възстановени движения', kind: 'investment', icon: '🗂️', color: '#475569', target: null, targetMonths: null, archived: false }; S.funds.push(lostFund); } return lostFund.id; };
  const txLabel = (t) => `${okDate(t.date) ? dmy(t.date) : '?'} · ${esc(t.merchant || t.note || (catIds.has(t.categoryId) ? catName(t.categoryId) : 'запис'))} · ${okAmt(t.amount) ? money(t.amount) : '?'}`;
  const opLabel = (o) => `${okDate(o.date) ? dmy(o.date) : '?'} · ${o.type === 'deposit' ? 'вноска' : o.type === 'withdraw' ? 'теглене' : 'движение'} ${okAmt(o.amount) ? money(o.amount) : '?'}`;

  for (const t of S.transactions) {
    if (txById.has(t.id)) {
      const first = txById.get(t.id), same = JSON.stringify({ ...first, ts: 0 }) === JSON.stringify({ ...t, ts: 0 });
      add('Записи', `${same ? 'Двоен (еднакъв) запис' : 'Два записа с еднакъв номер'}: ${txLabel(t)}`, same ? () => { S.transactions = S.transactions.filter((x) => x !== t); } : () => { t.id = uid(); delete t.fromOp; });
      continue;
    }
    txById.set(t.id, t);
    if (!okDate(t.date)) add('Записи', `Невалидна дата: ${txLabel(t)}`, () => { t.date = ymd(new Date(t.ts || Date.now())); });
    if (!okAmt(t.amount)) add('Записи', `Невалидна сума: ${txLabel(t)}`, () => { t.amount = Math.abs(Number(t.amount)) || 0; });
    if (t.type !== 'income' && t.type !== 'expense') add('Записи', `Непознат вид (нито приход, нито разход): ${txLabel(t)}`, () => { t.type = 'expense'; });
    const ty = t.type === 'income' ? 'income' : 'expense';
    if (t.splits && t.splits.length) {
      if (t.splits.some((p) => !catIds.has(p.categoryId))) add('Записи', `Разделен запис с изтрита категория: ${txLabel(t)}`, () => { const id = other(ty)(); t.splits.forEach((p) => { if (!cat(p.categoryId)) p.categoryId = id; }); });
      const sum = round2(t.splits.reduce((a, p) => a + (Number(p.amount) || 0), 0));
      if (okAmt(t.amount) && Math.abs(sum - t.amount) > 0.01) add('Записи', `Частите на разделен запис (${money(sum)}) не дават общата сума: ${txLabel(t)}`, () => { t.amount = sum; });
    } else if (!catIds.has(t.categoryId)) add('Записи', `Запис с изтрита категория: ${txLabel(t)} → ще отиде в „Други“`, () => { t.categoryId = other(ty)(); });
  }
  for (const o of S.fundOps) {
    if (opById.has(o.id)) { add('Фондове', `Две движения с еднакъв номер: ${opLabel(o)}`, () => { o.id = uid(); delete o.txId; }); continue; }
    opById.set(o.id, o);
    if (!fundIds.has(o.fundId)) add('Фондове', `Движение към изтрит фонд: ${opLabel(o)} → ще отиде във „Възстановени движения“`, () => { o.fundId = lostFundId(); });
    if (!okDate(o.date)) add('Фондове', `Невалидна дата: ${opLabel(o)}`, () => { o.date = ymd(new Date(o.ts || Date.now())); });
    if (!okAmt(o.amount)) add('Фондове', `Невалидна сума: ${opLabel(o)}`, () => { o.amount = Math.abs(Number(o.amount)) || 0; });
  }
  // Връзки теглене ↔ разход (теглене от авариен фонд / касичка за избрана категория)
  for (const o of S.fundOps) {
    if (!o.txId) continue;
    const t = txById.get(o.txId);
    if (!t) { add('Връзки', `Теглене, чийто свързан разход липсва: ${opLabel(o)}`, () => { delete o.txId; }); continue; }
    if (t.fromOp !== o.id) add('Връзки', `Разходът не сочи обратно към тегленето: ${txLabel(t)}`, () => { t.fromOp = o.id; });
    if (okAmt(t.amount) && okAmt(o.amount) && Math.abs(t.amount - o.amount) > 0.005) add('Връзки', `Тегленето (${money(o.amount)}) и разходът (${money(t.amount)}) са с различни суми`, () => { t.amount = o.amount; });
  }
  for (const t of S.transactions) if (t.fromOp && !opById.has(t.fromOp)) add('Връзки', `Разход, свързан с изтрито теглене: ${txLabel(t)}`, () => { delete t.fromOp; });
  // Категории, фондове и настройки
  for (const c of S.categories) {
    if (c.parentId && !catIds.has(c.parentId)) add('Категории', `Подкатегория „${esc(c.name)}“ без основна категория → става основна`, () => { c.parentId = null; });
    if (c.fundId && !fundIds.has(c.fundId)) add('Категории', `Категория „${esc(c.name)}“ е свързана с изтрит фонд`, () => { delete c.fundId; });
  }
  for (const f of S.funds) if (f.parentId && !fundIds.has(f.parentId)) add('Фондове', `Подфонд „${esc(f.name)}“ без основен фонд → става основен`, () => { f.parentId = null; });
  for (const b of S.recurring || []) if (!catIds.has(b.categoryId)) add('Повтарящи се сметки', `„${esc(b.name)}“ е с изтрита категория → „Други“`, () => { b.categoryId = other('expense')(); });
  for (const tp of S.templates || []) if (!catIds.has(tp.categoryId)) add('Шаблони', `„${esc(tp.name)}“ е с изтрита категория → „Други“`, () => { tp.categoryId = other(tp.type === 'income' ? 'income' : 'expense')(); });
  for (const [m, id] of Object.entries(S.rules || {})) if (!catIds.has(id)) add('Търговци', `Правилото за „${esc(m)}“ сочи изтрита категория → премахва се`, () => { delete S.rules[m]; });
  const accIds = new Set((S.accounts || []).map((a) => a.id));
  for (const [k, vals] of Object.entries(S.balances || {})) for (const id of Object.keys(vals || {})) if (!accIds.has(id)) add('Наличности', `Наличност за изтрита сметка (${dmy(k)}) → премахва се`, () => { delete S.balances[k][id]; });
  return out;
}
function openDataCheck() {
  const list = scanData();
  F = { form: 'datacheck', n: list.length };
  const groups = {};
  for (const x of list) (groups[x.group] = groups[x.group] || []).push(x);
  openSheet(`${sheetHead('Проверка на данните')}
    ${list.length ? `<p class="small" style="margin-top:0">Намерени <b>${list.length}</b> ${list.length === 1 ? 'несъответствие' : 'несъответствия'}. Поправката може да се отмени веднага след това.</p>
      ${Object.entries(groups).map(([g, xs]) => `<div class="small muted" style="margin:12px 0 4px;font-weight:600">${esc(g)} (${xs.length})</div><ul class="check-list">${xs.slice(0, 30).map((x) => `<li>${x.text}</li>`).join('')}${xs.length > 30 ? `<li class="muted">…и още ${xs.length - 30}</li>` : ''}</ul>`).join('')}
      <div class="sheet-actions"><button class="btn" data-action="close-sheet">Затвори</button><button class="btn primary" data-action="data-fix">Поправи всичко</button></div>`
    : `<div class="empty"><span class="e">✅</span>Всичко е наред.<br><span class="small muted">Проверени ${S.transactions.length} записа, ${S.fundOps.length} движения по фондове, ${S.categories.length} категории.</span></div>`}`);
}
function fixData() {
  const snap = JSON.stringify(S);
  const list = scanData();
  for (const x of list) { try { x.fix(); } catch (e) { console.warn('Поправка', e); } }
  save(); closeSheet(); render();
  const left = scanData().length;
  toast(`Поправени ${list.length - left} несъответствия${left ? `, остават ${left}` : ' ✓'}`, () => { S = normalizeData(JSON.parse(snap)); save(); render(); toast('Поправката е отменена'); });
}

// ---------- Резервни копия ----------
async function shareOrDownload(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return true;
}
// Резервните копия са криптирани (AES-GCM). При вход с парола — със същите потребител и парола;
// без вход — с отделна парола за копието, която се въвежда при запазване.
async function encryptBackup(key, salt, iter, withUser) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const payload = JSON.stringify({ app: 'family-budget', exportedAt: new Date().toISOString(), data: S });
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(payload));
  return { app: 'family-budget', enc: 1, backup: 1, user: withUser ? 1 : 0, exportedAt: new Date().toISOString(), kdf: { salt: Lock.b64(salt), iter }, iv: Lock.b64(iv), ct: Lock.b64(ct) };
}
async function writeBackup(rec) {
  const ok = await shareOrDownload(new Blob([JSON.stringify(rec)], { type: 'application/json' }), `budjet-${today()}.json`);
  if (ok) { S.settings.lastBackup = Date.now(); save(); render(); toast('Криптираното резервно копие е готово 🔒'); }
}
async function backup() {
  if (!window.crypto?.subtle) { toast('Криптирането не е достъпно — отвори приложението през https адреса му'); return; }
  if (Lock.key) { await writeBackup(await encryptBackup(Lock.key, Lock.salt, Lock.iter, true)); return; }
  F = { form: 'bkpass' };
  openSheet(`${sheetHead('Парола за резервното копие')}
    <p class="small muted" style="margin-top:0">Копието се криптира. Без тази парола файлът не може да бъде отворен — от никого.</p>
    <label class="field"><span>Парола (поне 6 знака)</span><input class="input" id="bk-p1" type="password" autocomplete="new-password"></label>
    <label class="field"><span>Повтори паролата</span><input class="input" id="bk-p2" type="password" autocomplete="new-password"></label>
    <div class="warnbox">Запомни паролата! Ако я забравиш, копието не може да бъде възстановено.</div>
    <p class="lock-err" id="bk-err"></p>
    <button class="btn primary block" data-action="bk-save" style="margin-top:8px">🔒 Запази копието</button>`);
  setTimeout(() => $('#bk-p1')?.focus(), 50);
}
async function saveBackupPass() {
  const p1 = $('#bk-p1').value, p2 = $('#bk-p2').value, err = (t) => { $('#bk-err').textContent = t; };
  if (p1.length < 6) return err('Паролата трябва да е поне 6 знака.');
  if (p1 !== p2) return err('Двете пароли не съвпадат.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await Lock.derive('', p1, salt, Lock.iter);
  const rec = await encryptBackup(key, salt, Lock.iter, false);
  closeSheet();
  await writeBackup(rec);
}
// Отключване на криптирано копие: първо с текущия вход (ако е същият), иначе пита за паролата.
async function openEncryptedBackup(j) {
  if (Lock.key) { try { return await Lock.decrypt(j, Lock.key); } catch { /* друга парола */ } }
  F = { form: 'bkopen', rec: j };
  openSheet(`${sheetHead('Криптирано резервно копие')}
    <p class="small muted" style="margin-top:0">${j.user ? 'Копието е защитено с потребителя и паролата за вход, с които е направено.' : 'Въведи паролата, с която е запазено копието.'}</p>
    ${j.user ? `<label class="field"><span>Потребител</span><input class="input" id="bo-user" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></label>` : ''}
    <label class="field"><span>Парола</span><input class="input" id="bo-pass" type="password" autocomplete="current-password"></label>
    <p class="lock-err" id="bo-err"></p>
    <button class="btn primary block" data-action="bk-open" style="margin-top:8px">Отключи</button>`);
  setTimeout(() => $(j.user ? '#bo-user' : '#bo-pass')?.focus(), 50);
  return null;
}
async function unlockBackup() {
  const j = F?.rec; if (!j) return;
  const btn = $('[data-action="bk-open"]'); btn.disabled = true; btn.textContent = 'Проверка…';
  const r = await Lock.check(j, j.user ? $('#bo-user').value : '', $('#bo-pass').value);
  if (!r) { btn.disabled = false; btn.textContent = 'Отключи'; $('#bo-err').textContent = 'Грешна парола.'; $('#bo-pass').value = ''; return; }
  closeSheet();
  restoreJson(r.data);
}
function restoreFile(file) {
  const rd = new FileReader();
  rd.onload = async () => {
    let j;
    try { j = JSON.parse(rd.result); } catch { alert('Неуспешно възстановяване: файлът не е валиден JSON'); return; }
    if (j && j.enc && j.ct) {
      if (!window.crypto?.subtle) { alert('Криптирането не е достъпно — отвори приложението през https адреса му.'); return; }
      const d = await openEncryptedBackup(j);
      if (d) restoreJson(d);
      return;
    }
    restoreJson(j);
  };
  rd.readAsText(file);
}
function restoreJson(j) {
  {
    try {
      if (j.app === 'family-budget-investments') { importInvestments(j); return; }
      if (j.app === 'family-budget-loans') { importLoans(j); return; }
      if (j.app === 'family-budget-history') { importHistory(j); return; }
      const d = j.data || j;
      if (!Array.isArray(d.categories) || !Array.isArray(d.transactions) || !d.settings) throw new Error('Файлът не е резервно копие на приложението');
      if (!confirm(`Копието съдържа ${d.transactions.length} записа. Текущите данни ще бъдат заменени. Продължаваме?`)) return;
      const base = defaultData();
      S = { ...base, ...d, settings: { ...base.settings, ...d.settings }, funds: d.funds || [], fundOps: d.fundOps || [], templates: d.templates || [], rules: d.rules || {} };
      initRecurring(); migrateKasichka(); initNetWorth(); migrateFundInv(); save(); ensureRecurring(); applyTheme(); render(); toast('Данните са възстановени ✓');
    } catch (e) { alert('Неуспешно възстановяване: ' + e.message); }
  }
}
// Добавя инвестиции от файл (не заменя нищо). Формат: { app:'family-budget-investments', assets:[{ref, kind, symbol|cgId|coinTypeId, name, currency}], trades:[{ref, type, date, qty, price, fee, note}] }
async function importInvestments(j) {
  const inv = INV();
  const same = (a, b) => a.kind === b.kind && (a.symbol || '') === (b.symbol || '') && (a.cgId || '') === (b.cgId || '') && (a.coinTypeId || '') === (b.coinTypeId || '');
  const assets = (j.assets || []).filter((a) => a && a.ref && INV_KINDS[a.kind]);
  const trades = (j.trades || []).filter((t) => t && assets.some((a) => a.ref === t.ref) && t.qty > 0 && t.price >= 0 && /^\d{4}-\d\d-\d\d$/.test(t.date || ''));
  const map = {}, fresh = [];
  for (const a of assets) {
    if (a.kind === 'metal' && !coinType(a.coinTypeId)) { alert(`Непознат вид монета: ${a.coinTypeId}`); return; }
    const ex = inv.assets.find((x) => same(x, a));
    map[a.ref] = ex ? ex.id : (fresh.push(a), uid());
  }
  const dup = (t) => inv.trades.some((x) => x.assetId === map[t.ref] && x.type === (t.type || 'buy') && x.date === t.date && Math.abs(x.qty - t.qty) < 1e-9 && Math.abs(x.price - t.price) < 1e-9);
  const add = trades.filter((t) => !dup(t));
  const lines = assets.map((a) => `• ${a.name || a.symbol}: ${add.filter((t) => t.ref === a.ref).length} сделки`).join('\n');
  if (!add.length) { alert('Всички сделки от файла вече са въведени.'); return; }
  if (!confirm(`Ще добавя ${add.length} сделки в Инвестиции:\n${lines}${trades.length > add.length ? `\n(${trades.length - add.length} вече са въведени и ги пропускам)` : ''}\n\nСъществуващите данни остават. Продължаваме?`)) return;
  for (const a of fresh) inv.assets.push({ id: map[a.ref], kind: a.kind, symbol: a.symbol || '', cgId: a.cgId || '', coinTypeId: a.coinTypeId || '', name: a.name || a.symbol || '', currency: a.currency || baseCur(), manualPrice: null, note: a.note || '' });
  for (const t of add) {
    const a = invAsset(map[t.ref]), cur = a.currency || baseCur();
    const fx = cur !== baseCur() ? ((await Quotes.histFx(t.date, cur)) || Quotes.fx(cur)) : null;
    inv.trades.push({ id: uid(), ts: Date.now(), assetId: a.id, type: t.type || 'buy', date: t.date, qty: +t.qty, price: +t.price, fee: +t.fee || 0, fx, note: t.note || '' });
  }
  save(); location.hash = '#/invest'; render(); toast(`Добавени ${add.length} сделки ✓`); Quotes.refresh(true);
}
function exportCsv() {
  const q = (v) => { const s = String(v ?? ''); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const num = (n) => String(n).replace('.', ',');
  const lines = [['Дата', 'Вид', 'Категория / фонд', 'Сума', 'Търговец', 'Бележка'].join(';')];
  for (const t of [...S.transactions].sort(byDateAsc)) for (const p of parts(t)) {
    lines.push([t.date, t.type === 'income' ? 'Приход' : 'Разход', q(catName(p.categoryId)), num(p.amount), q(t.merchant), q(t.note)].join(';'));
  }
  for (const o of [...S.fundOps].sort(byDateAsc)) {
    lines.push([o.date, o.type === 'deposit' ? 'Вноска във фонд' : o.type === 'withdraw' ? 'Теглене от фонд' : o.type === 'opening' ? 'Начално салдо на фонд' : 'Стойност на фонд', q(fund(o.fundId)?.name), num(o.amount), '', q(o.note)].join(';'));
  }
  shareOrDownload(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' }), `budjet-${today()}.csv`);
}

function applyTheme() {
  let t = S.settings.theme;
  if (t === 'schedule') t = scheduleDark() ? 'dark' : 'light';
  const g = S.settings.look === 'graphite', root = document.documentElement;
  if (g) t = 'dark'; // Графит е само тъмен
  root.classList.toggle('graphite', g);
  try { if (g) localStorage.setItem('budget-look', 'graphite'); else localStorage.removeItem('budget-look'); } catch {} // за екрана с паролата, преди данните да са отключени
  $('meta[name="theme-color"]')?.setAttribute('content', g ? '#12151c' : '#0f766e');
  if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t;
  applyAnim();
}

// ---------- Събития ----------
// Светлината върху бутоните в „Графит“ следва курсора; празният touchstart кара iPhone да показва натискането.
document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !document.documentElement.classList.contains('graphite')) return;
  const b = e.target.closest?.('button, .tabbar a'); if (!b) return;
  const r = b.getBoundingClientRect();
  b.style.setProperty('--mx', `${Math.round(e.clientX - r.left)}px`);
  b.style.setProperty('--my', `${Math.round(e.clientY - r.top)}px`);
}, { passive: true });
document.addEventListener('touchstart', () => {}, { passive: true });
document.addEventListener('click', (e) => {
  if (e.target.classList?.contains('sheet-backdrop')) { closeSheet(); return; }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action, d = el.dataset;
  switch (a) {
    case 'close-sheet': closeSheet(); break;
    case 'goto': location.hash = d.href; break;
    case 'period': UI.offset = d.d === '0' ? 0 : UI.offset + Number(d.d); render(); break;
    case 'home-mode': S.settings.homeMode = d.v; save(); render(); break;
    case 'report-mode': S.settings.reportMode = d.v; save(); render(); break;
    case 'cat-list': openCatList(d.id, Number(d.off), !!d.own); break;
    case 'report-type': UI.reportType = d.v; render(); break;
    case 'report-months': UI.reportMonths = Number(d.v); render(); break;
    case 'filter': UI.filter = d.v; UI.cat = ''; render(); break;
    case 'cat-chip':
      UI.cat = UI.cat === d.id ? '' : d.id;
      refreshEntriesList(); break;
    case 'ent-filters': UI.showF = !UI.showF; render(); break;
    case 'ent-scope': UI.scope = d.v; if (d.v === 'period') UI.showF = UI.showF && activeFilters() > 0; render(); break;
    case 'ent-clear': Object.assign(UI, { scope: 'period', from: '', to: '', minA: '', maxA: '' }); render(); break;
    case 'review-open': UI.offset = -1; S.settings.reviewSeen = periodRange(-1).start; save(); location.hash = '#/reports'; break;
    case 'review-hide': S.settings.reviewSeen = periodRange(-1).start; save(); render(); break;
    case 'recon-open': openRecon(); break;
    case 'recon-save': saveRecon(); break;
    case 'recon-later': S.settings.reconSnooze = addDays(today(), 1); save(); render(); toast('Ще ти напомня утре'); break;
    case 'recon-weekly': S.settings.reconWeekly = d.v === 'on'; save(); render(); break;
    case 'recon-diff': reconAddDiff(); break;
    case 'stmt-import': { const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.txt,.tsv,.xlsx,text/csv'; i.onchange = () => i.files[0] && readStatement(i.files[0]); i.click(); } break;
    case 'stmt-acc': syncStmt(); F.stmt.map[d.k] = d.v; renderStmt(); break;
    case 'stmt-toggle': syncStmt(); { const row = F.stmt.rows[+d.i]; row.on = !row.on; } renderStmt(); break;
    case 'stmt-all': syncStmt(); F.stmt.rows.forEach((r) => { if (!r.dup) r.on = d.v === '1'; }); renderStmt(); break;
    case 'stmt-save': saveStmt(); break;
    case 'cat-tab': UI.catTab = d.v; render(); break;
    case 'theme': S.settings.theme = d.v; applyTheme(); save(); render(); break;
    case 'home-style': S.settings.homeStyle = d.v; save(); render(); break;
    case 'look': { // Графит включва и началния екран със скала; при връщане се възстановява предишният
      const st = S.settings; if ((st.look || 'standard') === d.v) break;
      st.look = d.v;
      if (d.v === 'graphite') { st.homePrev = st.homeStyle || 'classic'; st.homeStyle = 'gauge'; }
      else if (st.homeStyle === 'gauge') st.homeStyle = st.homePrev && st.homePrev !== 'gauge' ? st.homePrev : 'classic';
      applyTheme(); save(); render(); break;
    }
    case 'icon-style': S.settings.iconStyle = d.v; save(); render(); break;
    case 'anim': S.settings.anim = d.v === 'on'; applyAnim(); save(); render(); break;
    case 'ent-view-set': S.settings.entView = d.v; save(); render(); break;
    case 'ent-view': S.settings.entView = S.settings.entView === 'cal' ? 'list' : 'cal'; save(); render(); break;
    case 'cal-day': UI.calDay = d.v; refreshEntriesList(); break;
    case 'cal-add': openEntry(null, { date: d.v }); break;
    case 'quick-fund': openOp(null, { fundId: d.id, type: 'deposit' }); break;
    case 'quick-add': openEntry(null, { type: 'expense', categoryId: d.cat, merchant: d.m }); break;

    case 'new-entry': openEntry(null); break;
    case 'qr-scan': QR.open(); break;
    case 'qr-quick': QR.open(true); break; // от началния екран: формата се отваря чак след разчитане
    case 'qr-close': QR.close(); break;
    case 'table-add': case 'table-add-income': {
      const r = periodRange(UI.offset);
      const date = inR(today(), r) ? today() : r.start;
      openEntry(null, a === 'table-add' ? { type: 'expense', categoryId: d.cat, date } : { type: 'income', date });
      break;
    }
    case 'open-table': UI.tableBack = location.hash || '#/'; location.hash = '#/table'; break;
    case 'edit-entry': openEntry(d.id); break;
    case 'entry-type':
      if (F?.form === 'entry') syncEntry();
      if (d.v === 'fund') { const amt = F?.amount; openOp(null, { fromEntry: true }); if (F && amt) { F.amount = amt; renderOp(); } break; }
      if (F?.form === 'op') { syncOp(); const amt = F.amount; openEntry(null, { type: d.v }); F.amount = F.amount || amt; renderEntry(); break; }
      if (F.type !== d.v) { F.type = d.v; F.categoryId = ''; F.splits = null; F.catManual = false; }
      renderEntry(); break;
    case 'pick-cat':
      F.categoryId = d.id; F.catManual = true; refreshCatGrid(); break;
    case 'set-date': $('#f-date').value = d.v; dwUpd($('#f-date')); F.date = d.v; $$('[data-action="set-date"]').forEach((b) => b.classList.toggle('on', b === el)); break;
    case 'split-on': syncEntry(); F.splits = [{ categoryId: F.categoryId, amount: F.amount }, { categoryId: '', amount: '' }]; renderEntry(); break;
    case 'split-off': syncEntry(); F.categoryId = F.splits.find((s) => s.categoryId)?.categoryId || ''; F.splits = null; renderEntry(); break;
    case 'split-add': syncEntry(); F.splits.push({ categoryId: '', amount: '' }); renderEntry(); break;
    case 'split-del': syncEntry(); F.splits.splice(Number(d.i), 1); if (!F.splits.length) F.splits = null; renderEntry(); break;
    case 'split-fill': {
      syncEntry();
      const { rest } = splitInfo();
      const idx = F.splits.findIndex((s) => !parseAmt(s.amount));
      if (idx >= 0) F.splits[idx].amount = fmtInput(rest); else F.splits.push({ categoryId: '', amount: fmtInput(rest) });
      renderEntry(); break;
    }
    case 'use-tpl': {
      const t = S.templates.find((x) => x.id === d.id); if (!t) break;
      syncEntry();
      if (t.amount) F.amount = fmtInput(t.amount);
      F.categoryId = t.categoryId; F.merchant = t.merchant || F.merchant; F.catManual = true; F.splits = null;
      renderEntry();
      if (t.amount) saveEntry(false); else $('#f-amount')?.focus();
      break;
    }
    case 'entry-to-tpl': {
      syncEntry();
      const from = { type: F.type, amount: parseAmt(F.amount) || null, categoryId: F.categoryId, merchant: F.merchant, name: F.merchant || cat(F.categoryId)?.name || '' };
      openTpl(null, from); break;
    }
    case 'save-entry': saveEntry(!!d.more); break;
    case 'del-entry':
      { const id = F.id; closeSheet(); deleteRecord('tx', id); }
      break;

    case 'new-op': openOp(null, { fundId: d.fund, type: d.type }); break;
    case 'edit-op': openOp(d.id); break;
    case 'op-type': syncOp(); F.type = d.v; renderOp(); break;
    case 'save-op': saveOp(); break;
    case 'del-op':
      { const id = F.id; closeSheet(); deleteRecord('fund', id); }
      break;

    case 'new-cat': openCat(null); break;
    case 'edit-cat': openCat(d.id); break;
    case 'new-subcat': openCat(null, { parentId: d.id }); break;
    case 'pick-emoji':
      if (F.form === 'cat') syncCat(); else syncFund();
      F.icon = d.v; F.form === 'cat' ? renderCat() : renderFund(); break;
    case 'pick-color':
      if (F.form === 'cat') syncCat(); else syncFund();
      F.color = d.v; F.form === 'cat' ? renderCat() : renderFund(); break;
    case 'save-cat': saveCat(); break;
    case 'del-cat': deleteCat(); break;
    case 'archive-cat': cat(d.id).archived = true; save(); closeSheet(); render(); toast('Архивирана'); break;
    case 'unarchive-cat': cat(d.id).archived = false; save(); if (F?.form === 'cat') closeSheet(); render(); toast('Върната'); break;
    case 'move-cat': {
      const c = cat(d.id), same = S.categories.filter((x) => x.type === c.type && x.archived === c.archived && (x.parentId || null) === (c.parentId || null));
      const i = same.indexOf(c), j = i + Number(d.d); if (j < 0 || j >= same.length) break;
      const ai = S.categories.indexOf(same[i]), bi = S.categories.indexOf(same[j]);
      [S.categories[ai], S.categories[bi]] = [S.categories[bi], S.categories[ai]];
      save(); render(); break;
    }

    case 'new-fund': openFund(null); break;
    case 'edit-fund': openFund(d.id); break;
    case 'new-subfund': openFund(null, { parentId: d.id }); break;
    case 'save-fund': saveFund(); break;
    case 'archive-fund': { const f = fund(F.id); f.archived = !f.archived; save(); closeSheet(); render(); toast(f.archived ? 'Архивиран' : 'Върнат'); break; }
    case 'del-fund': {
      const id = F.id, n = S.fundOps.filter((o) => o.fundId === id).length;
      if (subFundsOf(id, true).length) { toast('Първо изтрий или премести подфондовете'); break; }
      if (!confirm(n ? `Фондът и ${n} движения ще бъдат изтрити безвъзвратно. Вместо това можеш да го архивираш. Да изтрия ли?` : 'Да изтрия ли фонда?')) break;
      S.funds = S.funds.filter((f) => f.id !== id); S.fundOps = S.fundOps.filter((o) => o.fundId !== id);
      save(); closeSheet(); location.hash = '#/funds'; render(); toast('Фондът е изтрит'); break;
    }

    case 'new-coin': openCoin(null, { fundId: d.fund }); break;
    case 'edit-coin': openCoin(d.id); break;
    case 'save-coin': saveCoin(); break;
    case 'del-coin':
      if (confirm('Да изтрия ли тези монети от фонда?')) { S.coins = S.coins.filter((x) => x.id !== F.id); save(); closeSheet(); render(); }
      break;
    case 'new-coin-type': syncCoin(); openCoinType(null, { id: F.id, fundId: F.fundId }); break;
    case 'new-coin-type-settings': openCoinType(null); break;
    case 'edit-coin-type': openCoinType(d.id); break;
    case 'coin-metal': syncCoinType(); F.metal = d.v; renderCoinType(); break;
    case 'save-coin-type': saveCoinType(); break;
    case 'del-coin-type':
      if (confirm('Да изтрия ли този вид монета?')) { S.coinTypes = S.coinTypes.filter((x) => x.id !== F.id); save(); closeSheet(); render(); }
      break;
    case 'metal-refresh': Metal.refresh(true); render(); break;

    case 'inv-new': openInvAsset(null); break;
    case 'inv-edit': openInvAsset(d.id); break;
    case 'inv-kind': syncInvAsset(); F.kind = d.v; F.results = null; renderInvAsset(); break;
    case 'inv-search': invSearch(); break;
    case 'inv-pick': syncInvAsset(); F.symbol = d.sym; F.name = d.name || ''; F.results = null; renderInvAsset(); break;
    case 'inv-new-coin-type': syncInvAsset(); openCoinType(null, { inv: { ...F } }); break;
    case 'inv-save': saveInvAsset(); break;
    case 'inv-del': {
      const n = INV().trades.filter((t) => t.assetId === F.id).length;
      if (!confirm(n ? `Позицията и ${n} сделки ще бъдат изтрити безвъзвратно. Да продължа ли?` : 'Да изтрия ли позицията?')) break;
      S.inv.assets = S.inv.assets.filter((a) => a.id !== F.id); S.inv.trades = S.inv.trades.filter((t) => t.assetId !== F.id);
      save(); closeSheet(); location.hash = '#/invest'; render(); toast('Изтрита'); break;
    }
    case 'inv-trade': openInvTrade(null, { assetId: d.id, type: d.type }); break;
    case 'inv-edit-trade': openInvTrade(d.id); break;
    case 'inv-ttype': syncInvTrade(); F.type = d.v; renderInvTrade(); break;
    case 'inv-save-trade': saveInvTrade(); break;
    case 'inv-del-trade':
      if (confirm('Да изтрия ли сделката?')) { S.inv.trades = S.inv.trades.filter((t) => t.id !== F.id); save(); closeSheet(); render(); }
      break;
    case 'inv-refresh': Quotes.refresh(true); break;
    case 'inv-import': $('#inv-import-file').click(); break;
    case 'nw-new': openNw(null, { group: d.group }); break;
    case 'nw-edit': if (NW().items.find((x) => x.id === d.id)?.loan) location.hash = '#/loan/' + d.id; else openNw(d.id); break;
    case 'nw-edit-form': openNw(d.id); break;
    case 'nw-group': syncNw(); if (F.group !== d.v) { F.group = d.v; F.typeId = nwTypes(d.v)[0].id; if (d.v !== 'liab' && F.src === 'loan') F.src = 'manual'; } renderNw(); break;
    case 'nw-src': syncNw(); F.src = d.v; if (d.v === 'link' && !F.link) F.link = nwLinkOptions()[0]?.[0] || ''; renderNw(); break;
    case 'nw-save': saveNw(); break;
    case 'nw-del':
      if (confirm('Да изтрия ли този ред?')) { const del = S.nw.items.find((x) => x.id === F.id); if (del?.auto && del.link) S.nw.skip = [...(S.nw.skip || []), del.link]; S.nw.items =S.nw.items.filter((x) => x.id !== F.id); syncLoanRecurring(false); save(); closeSheet(); if (location.hash.startsWith('#/loan/')) location.hash = '#/networth'; render(); }
      break;
    case 'new-rec': openRec(null); break;
    case 'edit-rec': openRec(d.id); break;
    case 'save-rec': saveRec(); break;
    case 'del-rec':
      if (confirm('Да изтрия ли повтарящата се сметка? Вече създадените записи остават.')) {
        const b = S.recurring.find((x) => x.id === F.id);
        const L = b?.loanId && NW().items.find((x) => x.id === b.loanId)?.loan;
        if (L) { L.autoBudget = false; S.recurring = S.recurring.filter((x) => x.loanId !== b.loanId); } // кредитът спира да влиза в бюджета (вноска и застраховка)
        else S.recurring = S.recurring.filter((x) => x.id !== F.id);
        save(); closeSheet(); render();
      }
      break;
    case 'new-tpl': openTpl(null); break;
    case 'edit-tpl': openTpl(d.id); break;
    case 'tpl-type': syncTpl(); if (F.type !== d.v) { F.type = d.v; F.categoryId = ''; } renderTpl(); break;
    case 'save-tpl': saveTpl(); break;
    case 'del-tpl': if (confirm('Да изтрия ли шаблона?')) { S.templates = S.templates.filter((t) => t.id !== F.id); save(); closeSheet(); render(); } break;

    case 'add-rule': {
      const name = $('#rule-name').value.trim().toLowerCase(); if (!name) break;
      S.rules[name] = S.rules[name] || catsOf('expense')[0]?.id; save(); render(); break;
    }
    case 'del-rule': delete S.rules[d.key]; save(); render(); break;

    case 'edit-balances': openBalances(); break;
    case 'save-balances': saveBalances(); break;
    case 'del-balances':
      if (confirm('Да изтрия ли въведените наличности за този месец?')) { delete S.balances[F.key]; save(); closeSheet(); render(); }
      break;
    case 'add-account': addAccount(true); break;
    case 'add-account-settings': addAccount(false); break;
    case 'rename-account': {
      const a = account(d.id); const n = (prompt('Ново име:', a.name) || '').trim();
      if (n) { a.name = n; save(); render(); }
      break;
    }
    case 'archive-account': { const a = account(d.id); a.archived = !a.archived; save(); render(); break; }
    case 'del-account': {
      const a = account(d.id);
      const n = Object.values(S.balances || {}).filter((b) => b[a.id] != null).length;
      if (!confirm(n ? `„${a.name}“ е въведена в ${n} месеца. Тези стойности ще бъдат изтрити. Вместо това можеш да я архивираш. Да я изтрия ли?` : `Да изтрия ли „${a.name}“?`)) break;
      S.accounts = S.accounts.filter((x) => x.id !== a.id);
      for (const b of Object.values(S.balances || {})) delete b[a.id];
      save(); render(); break;
    }
    case 'auth-on': F = { form: 'auth', mode: 'on' }; renderAuth(); break;
    case 'auth-change': F = { form: 'auth', mode: 'change' }; renderAuth(); break;
    case 'auth-off': F = { form: 'auth', mode: 'off' }; renderAuth(); break;
    case 'auth-save': saveAuth(); break;
    case 'lock-now': lockNow(); break;
    case 'sync-connect': F = { form: 'sync' }; renderSync(); break;
    case 'sync-save': saveSync(); break;
    case 'sync-now': Sync.pull(true); break;
    case 'sync-off':
      if (confirm('Да прекъсна ли синхронизацията на това устройство? Данните тук остават, а файлът в GitHub не се изтрива.')) { Sync.disconnect().then(() => { render(); toast('Синхронизацията е прекъсната'); }); }
      break;
    case 'backup': backup(); break;
    case 'bk-save': saveBackupPass(); break;
    case 'bk-open': unlockBackup(); break;
    case 'data-check': openDataCheck(); break;
    case 'year-open': openYear(d.v); break;
    case 'exp-new': openExp(null); break;
    case 'exp-edit': openExp(d.id); break;
    case 'exp-save': saveExp(); break;
    case 'exp-del': if (confirm('Да изтрия ли очаквания приход?')) dropExp(F.id); break;
    case 'exp-got': openExpGot(d.id); break;
    case 'exp-got-save': saveExpGot(); break;
    case 'exp-snooze': { const x = EXP().find((e) => e.id === d.id); if (x) { x.snooze = addDays(today(), 14); save(); render(); toast('Ще ти напомня пак след 2 седмици'); } break; }
    case 'exp-drop': dropExp(d.id); break;
    case 'exp-cats': UI.catTab = 'income'; location.hash = '#/settings/categories'; break;
    case 'fh-toggle': {
      const o = (UI.fhOpen = UI.fhOpen || {}), k = d.f + '|' + d.ym;
      if (d.ym === today().slice(0, 7)) o.cur = o.cur === k ? null : k;
      else if (o.fid === d.f && o.ym === d.ym) { o.fid = null; o.ym = null; }
      else { o.fid = d.f; o.ym = d.ym; }
      render(); break;
    }
    case 'subs-open': location.hash = '#/subs'; break;
    case 'subs-later': S.settings.subsSeen = [...new Set([...(S.settings.subsSeen || []), ...newSubs().map((x) => x.key)])]; save(); render(); break;
    case 'subs-add': addSub(d.k); break;
    case 'subs-ignore': S.settings.subsIgnored = [...new Set([...(S.settings.subsIgnored || []), d.k])]; save(); render(); toast('Скрит'); break;
    case 'subs-unhide': S.settings.subsIgnored = []; save(); render(); break;
    case 'data-fix': fixData(); break;
    case 'go-search': UI.scope = 'all'; UI.showF = false; location.hash = '#/entries'; setTimeout(() => $('#search')?.focus(), 80); break;
    case 'restore': $('#restore-file').click(); break;
    case 'export-csv': exportCsv(); break;
    case 'wipe':
      if (confirm('Всички записи, категории и фондове ще бъдат изтрити безвъзвратно от това устройство. Направи резервно копие преди това. Да продължа ли?') && confirm('Сигурен/сигурна ли си? Това не може да се отмени.')) {
        // Изтриването е само на това устройство: първо прекъсваме синхронизацията, за да не се изтрият данните и в GitHub.
        Sync.disconnect().then(() => { S = defaultData(); save(); applyTheme(); location.hash = '#/'; render(); toast('Данните са изтрити от това устройство'); });
      }
      break;
  }
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'search') { UI.search = t.value; refreshEntriesList(); return; }
  if (t.id === 'ef-min' || t.id === 'ef-max') { UI[t.id === 'ef-min' ? 'minA' : 'maxA'] = t.value; refreshEntriesList(); const b = $('[data-action="ent-filters"]'); if (b) { const n = activeFilters(); b.textContent = 'Филтри' + (n ? ` (${n})` : ''); b.classList.toggle('primary', !!n); } return; }
  if (t.id === 'ef-from' || t.id === 'ef-to') { UI[t.id === 'ef-from' ? 'from' : 'to'] = t.value; render(); return; }
  if (t.id === 'rc-actual' || t.dataset.rc != null) { updateRecon(); return; }
  if (t.id === 'c-count') { updateCoinPreview(); return; }
  if (t.id === 'it-qty' || t.id === 'it-price' || t.id === 'it-fee') { updateTradePreview(); return; }
  if (!F) return;
  if (F.form === 'bal') { updateBalTotal(); return; }
  if (F.form === 'entry') {
    if (t.id === 'f-merchant' && !F.catManual && !F.splits) {
      const cid = S.rules[t.value.trim().toLowerCase()];
      const c = cid && cat(cid);
      if (c && c.type === F.type && !c.archived && F.categoryId !== cid) { F.categoryId = cid; refreshCatGrid(); }
    }
    if (t.id === 'f-amount' || t.matches('[data-split-amt]')) { if (F.splits) { syncEntry(); renderSplitInfo(); } }
    if (t.id === 'f-date') $$('[data-action="set-date"]').forEach((b) => b.classList.toggle('on', b.dataset.v === t.value));
  }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'set-startday') { S.settings.monthStartDay = Number(t.value); UI.offset = 0; save(); render(); return; }
  if (t.id === 'c-type') { updateCoinPreview(); return; }
  if (t.id === 'set-lockmin') { S.settings.lockMin = Number(t.value); save(); toast('Запазено'); return; }
  if (t.id === 'set-currency') { S.settings.currency = t.value; save(); render(); return; }
  if (t.id === 'set-dark-from' || t.id === 'set-dark-to') { if (t.value) { S.settings[t.id === 'set-dark-from' ? 'darkFrom' : 'darkTo'] = t.value; save(); applyTheme(); } return; }
  if ((t.id === 'restore-file' || t.id === 'inv-import-file') && t.files[0]) { restoreFile(t.files[0]); t.value = ''; return; }
  if (t.dataset.change === 'rule-cat') { S.rules[t.dataset.key] = t.value; save(); toast('Запазено'); return; }
  if (t.dataset.change === 'op-fund') { syncOp(); renderOp(); return; }
  if (t.dataset.change === 'fund-kind') { syncFund(); renderFund(); return; }
  if (t.dataset.change === 'inv-cg') { syncInvAsset(); renderInvAsset(); return; }
  if (t.dataset.change === 'nw-type') { syncNw(); renderNw(); return; }
  if (t.dataset.change === 'trend-cat') { UI.trendCat = t.value; render(); return; }
  if (t.dataset.change === 'stmt-col') { syncStmt(); F.stmt.cols[t.dataset.k] = t.value === '' ? -1 : +t.value; stmtParseRows(); renderStmt(); return; }
  if (t.dataset.change === 'stmt-cat') { const row = F.stmt.rows[+t.dataset.i]; row.categoryId = t.value; row.changed = true; t.classList.remove('guess'); if (!row.on) { row.on = true; renderStmt(); } return; }
  if (t.matches('[data-split-cat]')) { syncEntry(); }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#sheet-root').innerHTML) closeSheet();
  if (e.key === 'Enter' && F && e.target.tagName === 'INPUT' && e.target.type !== 'search') {
    e.preventDefault();
    if (F.form === 'entry') saveEntry(false); else if (F.form === 'bal') saveBalances(); else if (F.form === 'recon') saveRecon(); else if (F.form === 'op') saveOp(); else if (F.form === 'cat') saveCat(); else if (F.form === 'fund') saveFund(); else if (F.form === 'tpl') saveTpl(); else if (F.form === 'auth') saveAuth(); else if (F.form === 'sync') saveSync(); else if (F.form === 'rec') saveRec(); else if (F.form === 'coin') saveCoin(); else if (F.form === 'coinType') saveCoinType();
    else if (F.form === 'invAsset') { if (e.target.id === 'ia-symbol') invSearch(); else saveInvAsset(); }
    else if (F.form === 'invTrade') saveInvTrade(); else if (F.form === 'nwItem') saveNw();
  }
  if (e.key === 'Enter' && e.target.id === 'rule-name') $('[data-action="add-rule"]').click();
});

// ---------- Плъзгане на ред наляво = изтриване (с „Отмени“) ----------
const Swipe = { el: null, x0: 0, y0: 0, dx: 0, on: false, block: false };
document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const el = e.target.closest('#view .item[data-action="edit-entry"], #view .item[data-action="edit-op"]');
  if (!el) return;
  Object.assign(Swipe, { el, x0: e.clientX, y0: e.clientY, dx: 0, on: false });
});
document.addEventListener('pointermove', (e) => {
  const s = Swipe; if (!s.el) return;
  const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
  if (!s.on) {
    if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { s.el = null; return; } // превъртане
    if (dx < -12 && Math.abs(dx) > Math.abs(dy) * 1.3) { s.on = true; s.el.classList.add('swiping'); try { s.el.setPointerCapture(e.pointerId); } catch { /* */ } }
    else return;
  }
  s.dx = Math.min(0, dx);
  s.el.style.transform = `translateX(${s.dx}px)`;
  s.el.classList.toggle('swipe-arm', s.dx < -Math.min(110, s.el.offsetWidth * 0.33));
});
function swipeEnd() {
  const s = Swipe, el = s.el; s.el = null;
  if (!el || !s.on) return;
  s.block = true; setTimeout(() => (s.block = false), 50); // да не се отвори записът след плъзгането
  el.classList.remove('swiping');
  if (el.classList.contains('swipe-arm')) {
    const kind = el.dataset.action === 'edit-op' ? 'fund' : 'tx', id = el.dataset.id;
    if (!animOn()) { deleteRecord(kind, id); return; }
    el.style.transform = 'translateX(-110%)'; el.classList.add('gone');
    setTimeout(() => deleteRecord(kind, id), 230);
  } else { el.style.transform = ''; el.classList.remove('swipe-arm'); }
}
document.addEventListener('pointerup', swipeEnd);
document.addEventListener('pointercancel', swipeEnd);
document.addEventListener('click', (e) => { if (Swipe.block) { e.stopPropagation(); e.preventDefault(); } }, true);

// ---------- Тъмна тема по график ----------
const hm = (s) => { const [h, m] = String(s || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
function scheduleDark() {
  const n = new Date(), now = n.getHours() * 60 + n.getMinutes();
  const a = hm(S.settings.darkFrom || '20:00'), b = hm(S.settings.darkTo || '07:00');
  return a <= b ? now >= a && now < b : now >= a || now < b;
}
setInterval(() => { if (S?.settings?.theme === 'schedule') applyTheme(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S?.settings?.theme === 'schedule') applyTheme(); });

window.addEventListener('hashchange', () => {
  closeSheet(); render();
  if (UI.afterNav) { const f = UI.afterNav; UI.afterNav = null; f(); }
});

// ---------- Екран за вход и автоматично заключване ----------
function showLogin(rec) {
  document.body.classList.add('locked');
  const box = document.createElement('div');
  box.id = 'lock';
  box.innerHTML = `<div class="lock-card card">
      <img src="icons/icon-180.png" alt="" class="lock-logo">
      <h1>Семеен бюджет</h1>
      <form id="login-form" autocomplete="on">
        <label class="field"><span>Потребител</span><input class="input" id="l-user" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></label>
        <label class="field"><span>Парола</span><input class="input" id="l-pass" name="password" type="password" autocomplete="current-password" required></label>
        <p class="lock-err" id="l-err" role="alert"></p>
        <button class="btn primary block" type="submit" id="l-go">Вход</button>
      </form>
      <button class="link-btn small" type="button" id="l-forgot" style="margin-top:14px">Забравена парола?</button>
    </div>`;
  document.body.appendChild(box);
  setTimeout(() => $('#l-user')?.focus(), 50);
  return new Promise((resolve) => {
    $('#login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#l-go'); btn.disabled = true; btn.textContent = 'Проверка…'; $('#l-err').textContent = '';
      const r = await Lock.check(rec, $('#l-user').value, $('#l-pass').value);
      if (!r) {
        await new Promise((ok) => setTimeout(ok, 600));
        btn.disabled = false; btn.textContent = 'Вход';
        $('#l-err').textContent = 'Грешен потребител или парола.'; $('#l-pass').value = ''; $('#l-pass').focus();
        return;
      }
      Lock.key = r.key; Lock.salt = Lock.unb64(rec.kdf.salt); Lock.iter = rec.kdf.iter;
      box.remove(); document.body.classList.remove('locked');
      resolve(r.data);
    });
    $('#l-forgot').addEventListener('click', async () => {
      alert('Паролата не може да бъде възстановена: данните на това устройство са криптирани с нея.\n\nАко имаш резервно копие (JSON файл), можеш да изтриеш данните тук и да го възстановиш от Настройки → „Възстанови от копие“.');
      if (confirm('Да изтрия ли ВСИЧКИ данни на това устройство и да започна отначало?') && confirm('Сигурен/сигурна ли си? Това не може да се отмени.')) {
        await Store.set('data', null); location.reload();
      }
    });
  });
}
async function lockNow() {
  if (!Lock.key) return;
  await flushSave();
  location.reload();
}
// Нов ден, докато приложението е стояло отворено: предстоящите за днес сметки стават разход
let shownDay = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && shownDay !== today()) { shownDay = today(); dropMemo(); render(); } });
document.addEventListener('visibilitychange', () => {
  if (!Lock.key) return;
  if (document.visibilityState === 'hidden') { Lock.hiddenAt = Date.now(); flushSave(); if (Sync.dirty) Sync.push(); return; }
  const min = S?.settings?.lockMin ?? 5;
  if (Lock.hiddenAt && Date.now() - Lock.hiddenAt >= min * 60000) lockNow();
  else { Sync.daily().then((ran) => (ran ? null : Sync.pull())).then(ensureRecurring); Metal.refresh(); Quotes.refresh(); }
});
window.addEventListener('online', () => { if (Sync.dirty) Sync.push(); });
setInterval(() => { if (document.visibilityState === 'visible') Sync.pull(); }, 120000);

function renderSync() {
  openSheet(`${sheetHead('Синхронизация с GitHub')}
    <p class="small" style="margin-top:0">Данните се пазят в скрит файл (Gist) в твоя GitHub акаунт, <b>криптирани с паролата ти</b>. Така телефонът и компютърът виждат едни и същи данни.</p>
    <ol class="small" style="padding-left:18px;line-height:1.5">
      <li>Отвори <a href="https://github.com/settings/tokens/new?scopes=gist&description=Semeen%20budjet" target="_blank" rel="noopener">github.com → нов токен</a> (влез в GitHub, ако те пита).</li>
      <li>Expiration: избери <b>No expiration</b> (или дата, след която ще правиш нов).</li>
      <li>Отметката <b>gist</b> вече е сложена — не слагай други. Натисни <b>Generate token</b>.</li>
      <li>Копирай токена (започва с <code>ghp_</code>) и го постави тук.</li>
    </ol>
    <label class="field"><span>GitHub токен</span><input class="input" id="s-token" type="password" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="ghp_…"></label>
    <p class="hint">Използвай същия токен на телефона и на компютъра. Пази го като парола.</p>
    <label class="field"><span>Потребител (за входа в приложението)</span><input class="input" id="s-user" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
    <label class="field"><span>Парола (за входа в приложението)</span><input class="input" id="s-pass" type="password" autocomplete="current-password"></label>
    <p class="hint">На всички устройства използвай едни и същи потребител и парола.</p>
    <p class="lock-err" id="s-err"></p>
    <button class="btn primary block" data-action="sync-save">Свържи</button>`);
  setTimeout(() => $('#s-token')?.focus(), 50);
}
async function saveSync() {
  const err = (t) => { $('#s-err').textContent = t; btn.disabled = false; btn.textContent = 'Свържи'; };
  const btn = $('[data-action="sync-save"]');
  const token = $('#s-token').value.trim(), user = $('#s-user').value.trim(), pass = $('#s-pass').value;
  if (!token) return err('Постави токена от GitHub.');
  if (!user || !pass) return err('Въведи потребител и парола.');
  btn.disabled = true; btn.textContent = 'Свързване…';
  await flushSave();
  const local = await Store.get('data');
  if (!local?.enc || !(await Lock.check(local, user, pass))) return err('Грешен потребител или парола.');
  const oldToken = Sync.token; Sync.token = token;
  try {
    const gistId = await Sync.findGist();
    if (gistId) {
      const rec = await Sync.readGist(gistId);
      const r = await Lock.check(rec, user, pass);
      if (!r) { Sync.token = oldToken; return err('Данните в GitHub са записани с друг потребител или парола.'); }
      const n = r.data.transactions?.length || 0, m = S.transactions.length;
      const when = rec.ts ? new Date(rec.ts).toLocaleString('bg-BG') : '?';
      if (confirm(`В GitHub има данни: ${n} записа (последна промяна ${when}).\n\nOK — зареди ги на това устройство (данните тук — ${m} записа — ще бъдат заменени)\nОтказ — други варианти`)) {
        Lock.key = r.key; Lock.salt = Lock.unb64(rec.kdf.salt); Lock.iter = rec.kdf.iter;
        S = normalizeData(r.data);
        Sync.cfg = { gistId, baseTs: rec.ts || 0 };
        await flushSave();
        await Sync.setBase(S);
      } else if (confirm(`Да запиша ли данните от ТОВА устройство (${m} записа) в GitHub? Данните там (${n} записа) ще бъдат заменени.`)) {
        Sync.cfg = { gistId, baseTs: rec.ts || 0 };
        S.updatedAt = Math.max(Date.now(), (rec.ts || 0) + 1);
        await flushSave();
      } else { Sync.token = oldToken; return err('Отказано — нищо не е променено.'); }
    } else {
      S.updatedAt = Math.max(Date.now(), S.updatedAt || 0);
      await flushSave();
      const rec = await Sync.record();
      const g = await Sync.api('/gists', { method: 'POST', body: JSON.stringify({ description: 'Семеен бюджет — криптирани данни', public: false, files: { [GIST_FILE]: { content: JSON.stringify(rec) } } }) });
      Sync.cfg = { gistId: g.id, baseTs: rec.ts };
      await Sync.setBase(S);
    }
    await Sync.saveCfg();
    Sync.setStatus('');
    if (Sync.dirty) await Sync.push();
    closeSheet(); applyTheme(); render(); toast('Синхронизацията е включена ✓');
  } catch (e) { Sync.token = oldToken; err(e.message); }
}
window.addEventListener('pagehide', () => { if (saveTimer) flushSave(); });

function renderAuth() {
  const m = F.mode;
  const title = m === 'on' ? 'Вход с парола' : m === 'change' ? 'Смяна на паролата' : 'Изключване на входа';
  const inp = (id, label, type, ac) => `<label class="field"><span>${label}</span><input class="input" id="${id}" type="${type}" autocomplete="${ac}" ${type === 'text' ? 'autocapitalize="none" autocorrect="off" spellcheck="false"' : ''}></label>`;
  openSheet(`${sheetHead(title)}
    ${m === 'on' ? `<p class="small muted" style="margin-top:0">Приложението ще иска потребител и парола при всяко отваряне. Данните на устройството се криптират с паролата.</p>` : ''}
    ${inp('a-user', 'Потребител', 'text', 'username')}
    ${m === 'on' ? '' : inp('a-old', 'Текуща парола', 'password', 'current-password')}
    ${m === 'off' ? '' : inp('a-pass', m === 'on' ? 'Парола (поне 6 знака)' : 'Нова парола (поне 6 знака)', 'password', 'new-password') + inp('a-pass2', 'Повтори паролата', 'password', 'new-password')}
    ${m === 'off' ? '' : `<div class="warnbox">Запомни паролата! Ако я забравиш, данните на устройството не могат да бъдат отключени. Остават само резервните копия.</div>`}
    <p class="lock-err" id="a-err"></p>
    <button class="btn ${m === 'off' ? 'danger' : 'primary'} block" data-action="auth-save" style="margin-top:8px">${m === 'on' ? 'Включи' : m === 'change' ? 'Смени паролата' : 'Изключи входа'}</button>`);
  setTimeout(() => $('#a-user')?.focus(), 50);
}
async function saveAuth() {
  const m = F.mode, err = (t) => { $('#a-err').textContent = t; };
  const user = $('#a-user').value.trim();
  if (!user) return err('Въведи потребител.');
  if (m !== 'on') {
    await flushSave();
    const rec = await Store.get('data');
    if (!rec?.enc || !(await Lock.check(rec, user, $('#a-old').value))) return err('Грешен потребител или текуща парола.');
  }
  if (m === 'off') {
    if (Sync.cfg && !confirm('Синхронизацията с GitHub изисква парола и ще бъде прекъсната на това устройство. Продължаваме ли?')) return;
    await Sync.disconnect();
    Lock.key = null; Lock.salt = null;
    await flushSave(); closeSheet(); render(); toast('Входът с парола е изключен');
    return;
  }
  const p1 = $('#a-pass').value, p2 = $('#a-pass2').value;
  if (p1.length < 6) return err('Паролата трябва да е поне 6 знака.');
  if (p1 !== p2) return err('Двете пароли не съвпадат.');
  const btn = $('[data-action="auth-save"]'); btn.disabled = true;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  Lock.key = await Lock.derive(user, p1, salt, Lock.iter); Lock.salt = salt;
  if (S.settings.lockMin == null) S.settings.lockMin = 5;
  if (Sync.cfg) { await Sync.saveCfg(); await Sync.setBase(Sync.base); save(); } // качва данните, криптирани с новата парола
  await flushSave();
  closeSheet(); render(); toast(m === 'on' ? 'Входът с парола е включен ✓' : 'Паролата е сменена ✓');
}

// ---------- Старт ----------
(async function init() {
  try { if (localStorage.getItem('budget-look') === 'graphite') { document.documentElement.classList.add('graphite'); document.documentElement.dataset.theme = 'dark'; } } catch {}
  try { await Store.open(); } catch (e) { console.warn('IndexedDB недостъпна, ползвам localStorage', e); Store.db = null; }
  let data = null;
  try { data = await Store.get('data'); } catch {}
  if (data && data.enc) {
    if (!window.crypto?.subtle) { document.body.innerHTML = '<p style="padding:24px">Отвори приложението през https адреса му.</p>'; return; }
    data = await showLogin(data);
  }
  if (data && data.version) {
    const base = defaultData();
    S = { ...base, ...data, settings: { ...base.settings, ...data.settings } };
  } else { S = defaultData(); save(); }
  applyTheme();
  render();
  await Sync.load();
  if (!(await Sync.daily())) await Sync.pull();
  const mig1 = initRecurring(), mig2 = migrateKasichka(), mig3 = initNetWorth(), mig4 = migrateFundInv();
  if (mig1 || mig2 || mig3 || mig4) { save(); render(); }
  ensureRecurring();
  await Metal.load();
  await Quotes.load();
  render();
  Metal.refresh();
  Quotes.refresh();
  setInterval(() => { if (document.visibilityState === 'visible') { Metal.refresh(); Quotes.refresh(); } }, 5 * 60000);
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
