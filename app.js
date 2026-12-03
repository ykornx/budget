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
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const parseAmt = (v) => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? round2(n) : NaN; };
const fmtInput = (n) => (n == null || n === '' ? '' : String(n).replace('.', ','));

const MONTHS = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
const MONTHS_S = ['яну', 'фев', 'мар', 'апр', 'май', 'юни', 'юли', 'авг', 'сеп', 'окт', 'ное', 'дек'];
const WEEKDAYS = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'];
const COLORS = ['#0f766e', '#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#ca8a04', '#65a30d', '#0891b2', '#475569', '#9333ea', '#0d9488'];
const EMOJIS = ['🛒', '💡', '🏠', '⛽', '🚗', '🚌', '💊', '🩺', '🧸', '👶', '🎓', '👕', '👟', '🎬', '🎮', '🍽️', '☕', '🍺', '🎁', '✈️', '🏖️', '🐶', '💇', '🏋️', '📱', '💻', '📚', '🔧', '🧹', '🧾', '📦', '💳', '💼', '🎉', '🧑‍💻', '🔑', '📈', '↩️', '💰', '🏦', '🛟', '🎯', '🌱', '❤️', '⭐', '🏥', '🚿', '🔥'];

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
    balances: {} // { 'начало на периода (YYYY-MM-DD)': { accountId: сума } }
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
  if (S) S.updatedAt = Math.max(Date.now(), (S.updatedAt || 0) + 1);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 150);
  Sync.schedule();
}
function normalizeData(d) {
  const base = defaultData();
  return { ...base, ...d, settings: { ...base.settings, ...d.settings }, funds: d.funds || [], fundOps: d.fundOps || [], templates: d.templates || [], rules: d.rules || {} };
}

// ---------- Синхронизация през GitHub Gist (само криптирани данни) ----------
const GIST_FILE = 'budget-data.json';
const Sync = {
  cfg: null, token: null, busy: false, again: false, status: '', lastOk: 0, timer: null,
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
    await Store.set('sync', { gistId: this.cfg.gistId, baseTs: this.cfg.baseTs || 0, tok: await Lock.encryptRaw(this.token) });
  },
  async load() {
    const c = await Store.get('sync').catch(() => null);
    if (!c || !Lock.key) return;
    try { this.token = await Lock.decryptRaw(c.tok); this.cfg = { gistId: c.gistId, baseTs: c.baseTs || 0 }; }
    catch { this.cfg = null; this.token = null; }
  },
  async disconnect() { this.cfg = null; this.token = null; this.status = ''; clearTimeout(this.timer); await Store.set('sync', null); },
  schedule() {
    if (!this.on) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.push(), 2500);
  },
  setStatus(s) { this.status = s; if (s === '') this.lastOk = Date.now(); if (location.hash.startsWith('#/settings') && !F) render(); },
  async pull(manual) {
    if (!this.on) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    try {
      const rec = await this.readGist(this.cfg.gistId);
      if ((rec.ts || 0) > (this.cfg.baseTs || 0)) {
        let data;
        try { data = await Lock.decrypt(rec, Lock.key); }
        catch { throw new Error('Данните в GitHub са с друга парола. Прекъсни и свържи синхронизацията отново.'); }
        if (this.dirty && !confirm('Данните са променяни и на друго устройство.\n\nOK — вземи данните от GitHub (промените на това устройство ще се загубят)\nОтказ — запази данните от това устройство и ги качи в GitHub')) {
          this.cfg.baseTs = rec.ts;
          S.updatedAt = Math.max(Date.now(), rec.ts + 1);
        } else {
          closeSheet();
          S = normalizeData(data); this.cfg.baseTs = rec.ts;
          await flushSave(); applyTheme(); render();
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
        const rec = await this.record();
        await this.api('/gists/' + this.cfg.gistId, { method: 'PATCH', body: JSON.stringify({ files: { [GIST_FILE]: { content: JSON.stringify(rec) } } }) });
        this.cfg.baseTs = rec.ts;
        await this.saveCfg();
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
const cat = (id) => S.categories.find((c) => c.id === id);
const fund = (id) => S.funds.find((f) => f.id === id);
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

function summary(r) {
  let income = 0, expense = 0, deposits = 0, withdrawals = 0;
  const byCat = {}, byTop = {}, byFund = {};
  for (const t of S.transactions) {
    if (!inR(t.date, r)) continue;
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
  return { income, expense, deposits: round2(deposits), withdrawals: round2(withdrawals), savings, free: round2(income - expense - savings), byCat, byTop, byFund };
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
// Готов списък: [id, име, метал, тегло в грамове, проба]
const COIN_CATALOG = [
  ['ag-maple', 'Maple Leaf 1 oz (Канада)', 'XAG', 31.11, 0.9999],
  ['ag-britannia', 'Britannia 1 oz (Великобритания)', 'XAG', 31.21, 0.999],
  ['ag-phil', 'Philharmoniker 1 oz (Австрия)', 'XAG', 31.103, 0.999],
  ['ag-eagle', 'American Eagle 1 oz (САЩ)', 'XAG', 31.103, 0.999],
  ['ag-kruger', 'Krugerrand 1 oz (ЮАР)', 'XAG', 31.103, 0.999],
  ['ag-kangaroo', 'Kangaroo 1 oz (Австралия)', 'XAG', 31.135, 0.9999],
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
].map(([id, name, metal, weight, fineness]) => ({ id, name, metal, weight, fineness, builtin: true }));
const coinTypes = () => [...COIN_CATALOG, ...(S.coinTypes || [])];
const coinType = (id) => coinTypes().find((c) => c.id === id);
const fineGrams = (t) => (t ? t.weight * t.fineness : 0);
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
    if (this.busy || !(S.coins || []).length) return;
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
    v += (fineGrams(t) / OZ) * p * h.count;
  }
  return round2(v);
}

// Всички движения на фонда (без подфондовете): операциите му + разходите в категории, свързани с него (напр. „Касичка“).
function fundEvents(f) {
  const ev = S.fundOps.filter((o) => o.fundId === f.id).map((o) => ({ ...o }));
  for (const t of S.transactions) {
    if (t.type !== 'expense') continue;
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
function addRecurringTx(b, r) {
  const id = `rec-${b.id}-${r.start}`;
  if (S.transactions.some((t) => t.id === id)) return false;
  S.transactions.push({ id, ts: Date.now(), type: 'expense', amount: b.amount || 0, categoryId: b.categoryId, splits: null, date: r.start, merchant: b.name, note: '', recurringId: b.id });
  return true;
}

function viewRecurring() {
  const list = S.recurring || [];
  return `<div class="header"><a href="#/settings" class="link-btn" style="text-decoration:none">‹ Настройки</a></div><h1>Повтарящи се сметки</h1>
    <p class="muted small">В началото на всеки месец тези сметки се добавят сами в Записи и в Таблицата — без сума (или с фиксираната сума). Когато платиш, отвори записа и въведи сумата.</p>
    ${list.length ? `<div class="card" style="padding:4px 14px"><ul class="list">${list.map((b) => { const c = cat(b.categoryId) || { icon: '❔', color: '#475569' }; return `<li class="item" data-action="edit-rec" data-id="${b.id}">${badge(c.icon, c.color)}<div class="grow"><div class="t">${esc(b.name)}</div><div class="s">${esc(catName(b.categoryId))}</div></div>${b.amount ? `<span class="num">${money(b.amount)}</span>` : '<span class="nosum">без сума</span>'}</li>`; }).join('')}</ul></div>` : empty('🔁', 'Няма повтарящи се сметки.')}
    <button class="btn primary block" data-action="new-rec" style="margin-top:12px">＋ Нова повтаряща се сметка</button>
    ${S.recurringLast ? `<p class="hint">Последно добавени за месеца, започващ на ${esc(S.recurringLast.split('-').reverse().join('.'))}.</p>` : ''}`;
}
function openRec(id) {
  const b = id ? (S.recurring || []).find((x) => x.id === id) : null;
  const bills = S.categories.find((c) => c.type === 'expense' && !c.parentId && c.name === 'Сметки');
  F = { form: 'rec', id: b?.id || null };
  openSheet(`${sheetHead(b ? 'Повтаряща се сметка' : 'Нова повтаряща се сметка')}
    <label class="field"><span>Име (напр. ток, интернет)</span><input class="input" id="r-name" value="${esc(b?.name || '')}" autocomplete="off"></label>
    <label class="field"><span>Категория</span>${catSelect('expense', b?.categoryId || bills?.id || '', 'id="r-cat"')}</label>
    <label class="field"><span>Фиксирана сума (по желание)</span><input class="input num" id="r-amount" inputmode="decimal" placeholder="празно = без сума" value="${esc(b?.amount ? fmtInput(b.amount) : '')}"></label>
    <p class="hint">Остави сумата празна за сметки, които са различни всеки месец (ток, вода). Промяната важи за следващите месеци.</p>
    <div class="sheet-actions">${b ? '<button class="btn danger" data-action="del-rec">Изтрий</button>' : ''}<button class="btn primary" data-action="save-rec">Запази</button></div>`);
  if (!b) setTimeout(() => $('#r-name')?.focus(), 60);
}
function saveRec() {
  const name = $('#r-name').value.trim(), categoryId = $('#r-cat').value, raw = $('#r-amount').value.trim();
  const amount = raw ? parseAmt(raw) : null;
  if (!name) { toast('Въведи име'); return; }
  if (!categoryId) { toast('Избери категория'); return; }
  if (raw && !(amount > 0)) { toast('Невалидна сума'); return; }
  S.recurring = S.recurring || [];
  if (F.id) Object.assign(S.recurring.find((x) => x.id === F.id), { name, categoryId, amount });
  else {
    const b = { id: uid(), name, categoryId, amount };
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
  const end = round2(total + s.free);
  return `<div class="card"><div class="row between"><h2 style="margin:0">Наличност в началото</h2><button class="btn sm" data-action="edit-balances">Промени</button></div>
    <div style="margin-top:8px">${accs.map((a) => `<div class="row between small" style="padding:4px 0"><span>${esc(a.icon)} ${esc(a.name)}</span><span class="num">${b[a.id] != null ? money(b[a.id]) : '—'}</span></div>`).join('')}
      <div class="row between" style="padding:6px 0 0;border-top:1px solid var(--border);margin-top:4px;font-weight:700"><span>Общо</span><span class="num">${money(total)}</span></div></div>
    <div class="small muted" style="margin-top:8px">Очаквано в края: ${money(total)} ${s.free < 0 ? '−' : '+'} ${money(Math.abs(s.free))} свободен остатък = <b class="num" style="color:var(--text)">${money(end)}</b></div></div>`;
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

// ---------- Състояние на изгледа ----------
const UI = { offset: 0, offsetBase: 0, filter: 'all', cat: '', search: '', catTab: 'expense', reportType: 'expense', reportMonths: 6 };

// ---------- Общи UI ----------
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
}
function openSheet(html) {
  $('#sheet-root').innerHTML = `<div class="sheet-backdrop"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  document.body.style.overflow = 'hidden';
}
function closeSheet() { $('#sheet-root').innerHTML = ''; document.body.style.overflow = ''; F = null; }
const sheetHead = (title) => `<div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-action="close-sheet" aria-label="Затвори">✕</button></div>`;
const badge = (icon, color) => `<span class="badge" style="background:${esc(color)}22">${esc(icon)}</span>`;
const periodBar = (r) => `<div class="period"><button class="icon-btn" data-action="period" data-d="-1" aria-label="Предишен">‹</button>
  <div class="label">${esc(r.label)}${r.offset === 0 ? '<span class="sub">текущ период</span>' : `<span class="sub"><button class="link-btn small" data-action="period" data-d="0">към текущия</button></span>`}</div>
  <button class="icon-btn" data-action="period" data-d="1" aria-label="Следващ">›</button></div>`;
const seg = (action, value, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-action="${action}" data-v="${v}" class="${v === value ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
const empty = (icon, text) => `<div class="empty"><span class="e">${icon}</span>${text}</div>`;
function barClass(p) { return p > 1 ? 'over' : p >= 0.75 ? 'warn' : ''; }

// ---------- Записи (общ списък) ----------
function records(r) {
  const out = [];
  for (const t of S.transactions) if (!r || inR(t.date, r)) out.push({ kind: 'tx', ...t });
  for (const o of S.fundOps) if (o.type !== 'value' && o.type !== 'opening' && (!r || inR(o.date, r))) out.push({ kind: 'fund', ...o });
  return out.sort(byDateDesc);
}
function recordRow(x) {
  if (x.kind === 'fund') {
    const f = fund(x.fundId) || { name: '?', icon: '🏦', color: '#1d4ed8' };
    const dep = x.type === 'deposit';
    return `<li class="item" data-action="edit-op" data-id="${x.id}">${badge(f.icon, f.color)}
      <div class="grow"><div class="t">${dep ? 'Вноска' : 'Теглене'}: ${esc(fundName(x.fundId))}</div><div class="s">${esc(x.note || (dep ? 'Към фонд' : 'Обратно в бюджета'))}</div></div>
      <div class="num sav">${dep ? '−' : '+'}${money(x.amount)}</div></li>`;
  }
  const ps = parts(x);
  const c = cat(ps[0].categoryId) || { name: '?', icon: '❔', color: '#475569' };
  const split = ps.length > 1;
  const names = ps.map((p) => catName(p.categoryId)).join(', ');
  const title = x.merchant || (split ? 'Разделен запис' : catName(ps[0].categoryId));
  const sub = [split ? names : x.merchant ? catName(ps[0].categoryId) : '', x.note].filter(Boolean).join(' · ');
  return `<li class="item" data-action="edit-entry" data-id="${x.id}">${split ? badge('🧾', '#475569') : badge(c.icon, c.color)}
    <div class="grow"><div class="t">${esc(title)}</div>${sub ? `<div class="s">${esc(sub)}</div>` : ''}</div>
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
  const flush = () => { if (cur) html += `<div class="day-head"><span>${dayLabel(cur)}</span><span class="num">${money(net, true)}</span></div><div class="card" style="margin-top:0;padding:4px 14px"><ul class="list">${buf.join('')}</ul></div>`; };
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

  // Лимити
  const spentOf = (c) => round2((c.parentId ? s.byCat[c.id] : s.byTop[c.id]) || 0);
  const limited = orderedCats('expense').filter((c) => c.limit > 0);
  const limitsHtml = limited.length
    ? limited.map((c) => {
        const spent = spentOf(c), p = spent / c.limit;
        return `<div class="limit-row" data-action="goto" data-href="#/entries?cat=${c.id}" style="cursor:pointer">
          <div class="row between"><span>${esc(c.icon)} ${esc(catName(c.id))}</span><span class="num small ${p > 1 ? 'neg' : ''}">${money(spent)} / ${money(c.limit)}</span></div>
          <div class="bar ${barClass(p)}"><span style="width:${Math.min(100, p * 100)}%"></span></div>
          ${p > 1 ? `<div class="small neg">Превишен с ${money(spent - c.limit)}</div>` : ''}</div>`;
      }).join('')
    : `<p class="muted small" style="margin:0">Няма зададени лимити. <a href="#/settings/categories">Задай лимит</a> на категория, за да следиш харченето.</p>`;

  // Очаквани приходи
  const expected = orderedCats('income').filter((c) => c.expected > 0);
  const expHtml = expected.length ? `<div class="card"><h2>Очаквани приходи</h2>${expected.map((c) => {
    const got = spentOf(c), p = got / c.expected;
    const st = p >= 1 ? '✅ получен' : got > 0 ? 'частично' : 'още не е постъпил';
    return `<div class="limit-row"><div class="row between"><span>${esc(c.icon)} ${esc(c.name)} <span class="small muted">· ${st}</span></span><span class="num small">${money(got)} / ${money(c.expected)}</span></div>
      <div class="bar"><span style="width:${Math.min(100, p * 100)}%"></span></div></div>`;
  }).join('')}</div>` : '';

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

  return `<div class="header"><h1>Бюджет</h1><span class="row" style="gap:6px"><button class="btn sm" data-action="open-table">▦ Таблица</button><a href="#/settings" class="icon-btn only-mobile" aria-label="Настройки" style="text-decoration:none">⚙️</a></span></div>
    ${periodBar(r)}
    ${needBackup ? `<div class="warnbox">${lb ? 'Последното резервно копие е отпреди повече от 30 дни.' : 'Още нямаш резервно копие на данните.'} <button class="link-btn" data-action="backup">Направи сега</button></div>` : ''}
    <div class="card">
      <div class="row between"><span class="muted small">Свободен остатък</span><span class="row small muted" style="gap:6px">Спестявания ${seg('home-mode', mode, [['separate', 'Отделно'], ['included', 'Включени']])}</span></div>
      <div class="big num ${s.free < 0 ? 'neg' : ''}">${money(s.free)}</div>
      <div class="kpis">
        <div class="kpi"><div class="k">Приходи</div><div class="v num pos">${money(s.income)}</div></div>
        <div class="kpi"><div class="k">${mode === 'included' ? 'Разходи + спест.' : 'Разходи'}</div><div class="v num neg">${money(shownExp)}</div>
          ${delta !== null ? `<div class="delta ${delta > 0 ? 'neg' : 'pos'}">${delta > 0 ? '▲' : '▼'} ${Math.abs(delta)}% спрямо предходния</div>` : ''}</div>
        <div class="kpi"><div class="k">Спестени</div><div class="v num sav">${money(s.savings)}</div>
          ${s.income > 0 ? `<div class="delta muted">${Math.round((s.savings / s.income) * 100)}% от приходите</div>` : ''}</div>
      </div>
    </div>
    ${balancesCard(r, s)}
    <div class="grid-2">
      <div class="card"><h2>Лимити</h2>${limitsHtml}</div>
      ${fundsHtml || ''}
    </div>
    ${expHtml}
    <div class="card"><div class="row between"><h2 style="margin:0">Последни записи</h2><a href="#/entries" class="small">Всички ›</a></div>
      ${recent.length ? `<ul class="list">${recent.map(recordRow).join('')}</ul>` : empty('✍️', hasData ? 'Няма записи за този период.' : 'Добави първия си запис с бутона „+“.')}
    </div>`;
}

function filteredRecords() {
  const r = periodRange(UI.offset);
  const q = UI.search.trim().toLowerCase();
  return records(r).filter((x) => {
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
function entriesTotals(list) {
  let inc = 0, exp = 0, sav = 0;
  for (const x of list) {
    if (x.kind === 'fund') sav += x.type === 'deposit' ? x.amount : -x.amount;
    else if (x.type === 'income') inc += x.amount; else exp += x.amount;
  }
  return `<div class="row wrap small muted" style="gap:14px;margin-top:10px"><span>${list.length} записа</span><span class="pos">+${money(inc)}</span><span class="neg">−${money(exp)}</span>${sav ? `<span class="sav">спест. ${money(sav)}</span>` : ''}</div>`;
}
function catChips(r) {
  const s = summary(r);
  const chip = (id, icon, name, amount) => `<button type="button" class="chip cat-chip ${UI.cat === id ? 'on' : ''}" data-action="cat-chip" data-id="${id}">${esc(icon)} ${esc(name)}${amount ? ` <span class="num muted">${money(amount)}</span>` : ''}</button>`;
  const catsFor = (type) => orderedCats(type, true)
    .map((c) => ({ c, amt: round2((c.parentId ? s.byCat[c.id] : s.byTop[c.id]) || 0) }))
    .filter(({ c, amt }) => !c.archived || amt)
    .map(({ c, amt }) => chip(c.id, c.icon, c.parentId ? `› ${c.name}` : c.name, amt));
  const fundsFor = () => orderedFunds(true)
    .map((f) => ({ f, amt: f.parentId ? round2(s.byFund[f.id] || 0) : fundFlow(s, f) }))
    .filter(({ f, amt }) => !f.archived || amt)
    .map(({ f, amt }) => chip(f.id, f.icon, f.parentId ? `› ${f.name}` : f.name, amt));
  const groups = UI.filter === 'expense' ? [['', catsFor('expense')]]
    : UI.filter === 'income' ? [['', catsFor('income')]]
    : UI.filter === 'savings' ? [['', fundsFor()]]
    : [['Разходи', catsFor('expense')], ['Приходи', catsFor('income')], ['Фондове', fundsFor()]];
  const all = `<button type="button" class="chip cat-chip ${UI.cat ? '' : 'on'}" data-action="cat-chip" data-id="">Всички категории</button>`;
  return `<div class="chips" style="margin-top:10px">${all}</div>` +
    groups.filter(([, chips]) => chips.length).map(([label, chips]) => `${label ? `<div class="small muted" style="margin:10px 0 0 2px;font-weight:600">${label}</div>` : ''}<div class="chips">${chips.join('')}</div>`).join('');
}
function viewEntries() {
  const r = periodRange(UI.offset);
  const list = filteredRecords();
  return `<div class="header"><h1>Записи</h1><button class="btn sm" data-action="open-table">▦ Таблица</button></div>${periodBar(r)}
    <div class="card">
      <input class="input" id="search" type="search" placeholder="Търси по търговец, бележка, сума…" value="${esc(UI.search)}" autocomplete="off">
      <div style="margin-top:10px">${seg('filter', UI.filter, [['all', 'Всички'], ['expense', 'Разходи'], ['income', 'Приходи'], ['savings', 'Фондове']])}</div>
      <div id="cat-chips">${catChips(r)}</div>
      <div id="entries-totals">${entriesTotals(list)}</div>
    </div>
    <div id="entries-list">${groupedList(list)}</div>`;
}

// ---------- Таблица на месеца (като в Excel) ----------
function viewTable() {
  const r = periodRange(UI.offset);
  const s = summary(r);
  const back = UI.tableBack || '#/';
  // Колони: всяка основна категория (за записите директно в нея) и всяка подкатегория отделно
  const cells = {}; // categoryId -> [{tx, amount, split}]
  for (const t of S.transactions) {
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
  const colTotal = (id) => round2((cells[id] || []).reduce((a, x) => a + x.amount, 0));

  const head = shown.map(({ c, parent }) => `<th style="--cc:${esc(c.color)}"><div class="xh">${parent ? `<span class="xp">${esc(parent.name)} ›</span>` : ''}<span>${esc(c.icon)} ${esc(c.name)}</span></div></th>`).join('');
  let body = '';
  for (let i = 0; i < rows; i++) {
    body += '<tr>' + shown.map(({ c }) => {
      const x = (cells[c.id] || [])[i];
      if (x) {
        const label = x.t.merchant || x.t.note || '';
        return `<td class="xc" data-action="edit-entry" data-id="${x.t.id}" title="${esc(dayLabel(x.t.date))}${label ? ' · ' + esc(label) : ''}"><span class="xd">${x.split ? '🧾 ' : ''}${esc(label)}</span>${x.amount ? `<span class="num">${money(x.amount)}</span>` : '<span class="nosum">—</span>'}</td>`;
      }
      if (i === (cells[c.id] || []).length) return `<td class="xc xadd" data-action="table-add" data-cat="${c.id}" aria-label="Нов разход в ${esc(catName(c.id))}">＋</td>`;
      return '<td class="xc xe"></td>';
    }).join('') + '</tr>';
  }
  const foot = shown.map(({ c }) => `<td class="num">${colTotal(c.id) ? money(colTotal(c.id)) : '—'}</td>`).join('');

  // Странични блокове
  const inc = S.transactions.filter((t) => t.type === 'income' && inR(t.date, r)).sort(byDateAsc);
  const ops = S.fundOps.filter((o) => (o.type === 'deposit' || o.type === 'withdraw') && inR(o.date, r)).sort(byDateAsc);
  const b = balancesFor(r);
  const bt = balTotal(b);
  const line = (l, v, attrs = '', cls = '') => `<div class="xrow ${cls}" ${attrs}><span>${l}</span><span class="num">${v}</span></div>`;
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
        <div class="card"><div class="row between"><h2 style="margin:0">Приходи</h2><button class="btn sm" data-action="table-add-income">＋</button></div>
          <div class="xlist">${incHtml || '<p class="small muted">Няма приходи.</p>'}</div>
          ${line('Общо', money(s.income), '', 'xtot pos')}</div>
        <div class="card"><div class="row between"><h2 style="margin:0">Към фондове</h2><button class="btn sm" data-action="new-op" data-type="deposit">＋</button></div>
          <div class="xlist">${fundsTable || '<p class="small muted">Няма фондове.</p>'}</div>
          <p class="hint" style="margin-bottom:0">Добавка = вноските през месеца (вкл. разходите в „Касичка“) минус тегленията. Наличността е към края на месеца.</p></div>
        <div class="card"><div class="row between"><h2 style="margin:0">Наличност в началото</h2><button class="btn sm" data-action="edit-balances">${b ? 'Промени' : 'Въведи'}</button></div>
          <div class="xlist">${b ? accs.map((a) => line(`${esc(a.icon)} ${esc(a.name)}`, b[a.id] != null ? money(b[a.id]) : '—')).join('') : '<p class="small muted">Не са въведени.</p>'}</div>
          ${b ? line('Общо', money(bt), '', 'xtot') : ''}</div>
        <div class="card"><h2>Обобщение</h2>
          ${line('Приходи', money(s.income), '', 'pos')}
          ${line('Разходи', '−' + money(s.expense), '', 'neg')}
          ${line('Към фондове (нето)', (s.savings < 0 ? '+' : '−') + money(Math.abs(s.savings)), '', 'sav')}
          ${line('Свободен остатък', money(s.free), '', 'xtot ' + (s.free < 0 ? 'neg' : ''))}
          ${b ? line('Очаквано в края', money(round2(bt + s.free)), '', 'xtot') : ''}</div>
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
function barsSvg(groups, series) {
  const W = 640, H = 240, padL = 8, padB = 34, padT = 10;
  const max = Math.max(1, ...groups.flatMap((g) => series.map((s) => g[s.key] || 0)));
  const gw = (W - padL * 2) / groups.length;
  const bw = Math.min(30, (gw - 12) / series.length);
  let out = '';
  for (let i = 0; i <= 3; i++) { const y = padT + ((H - padB - padT) * i) / 3; out += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="var(--border)" stroke-width="1"/>`; }
  groups.forEach((g, gi) => {
    const x0 = padL + gi * gw + (gw - bw * series.length - 2 * (series.length - 1)) / 2;
    series.forEach((s, si) => {
      const v = Math.max(0, g[s.key] || 0);
      const h = ((H - padB - padT) * v) / max;
      out += `<rect x="${x0 + si * (bw + 2)}" y="${H - padB - h}" width="${bw}" height="${Math.max(h, v > 0 ? 1 : 0)}" rx="3" fill="${s.color}"><title>${esc(g.label)} · ${s.label}: ${money(v)}</title></rect>`;
    });
    out += `<text x="${padL + gi * gw + gw / 2}" y="${H - 6}" text-anchor="middle">${esc(g.label)}</text>`;
  });
  const legend = series.map((s) => `<span class="row small" style="gap:5px"><span class="dot" style="background:${s.color}"></span>${s.label}</span>`).join('');
  return `<svg class="bars-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Сравнение по периоди">${out}</svg><div class="row wrap" style="gap:14px;margin-top:6px">${legend}</div>
    <div class="small muted" style="margin-top:4px">Максимум: ${money(max)}</div>`;
}
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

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
    let slices = topCats(type, true).map((c) => ({ id: c.id, label: c.name, icon: c.icon, color: c.color, value: round2(s.byTop[c.id] || 0), href: `#/entries?cat=${c.id}` })).filter((x) => x.value > 0);
    if (mode === 'included' && type === 'expense') {
      for (const f of topFunds(true)) { const v = fundFlow(s, f); if (v > 0) slices.push({ id: f.id, label: f.name, icon: f.icon, color: f.color, value: v, href: `#/fund/${f.id}`, fund: true }); }
    }
    slices.sort((a, b) => b.value - a.value);
    const total = slices.reduce((a, x) => a + x.value, 0);
    const donut = slices.length
      ? `<div class="chart-wrap">${donutSvg(slices, type === 'income' ? 'Приходи' : mode === 'included' ? 'Разх.+спест.' : 'Разходи', money(total))}
          <div class="legend">${slices.map((x) => `<div class="li" data-action="goto" data-href="${x.href}"><span class="dot" style="background:${esc(x.color)}"></span><span class="grow">${esc(x.icon)} ${esc(x.label)}${x.fund ? ' <span class="small sav">(фонд)</span>' : ''}</span><span class="num">${money(x.value)}</span><span class="num small muted" style="width:40px;text-align:right">${Math.round((x.value / total) * 100)}%</span></div>`).join('')}</div></div>`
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
        ${barsSvg(hist, series)}
      </div>
      <div class="card">
        <h2>Разходи по категории</h2>
        ${rows.length ? `<table class="simple"><thead><tr><th>Категория</th><th class="num">Този период</th><th class="num">Средно (${N} м.)</th><th class="num">Лимит</th></tr></thead><tbody>
          ${rows.map((x) => `<tr data-action="goto" data-href="#/entries?cat=${x.c.id}" style="cursor:pointer"><td${x.c.parentId ? ' style="padding-left:22px" class="small"' : ''}>${x.c.parentId ? '↳ ' : ''}${esc(x.c.icon)} ${esc(x.c.name)}</td><td class="num ${x.c.limit && x.cur > x.c.limit ? 'neg' : ''}">${money(x.cur)}</td><td class="num muted">${money(x.avg)}</td><td class="num muted">${x.c.limit ? money(x.c.limit) : '—'}</td></tr>`).join('')}
          </tbody></table>` : empty('📋', 'Още няма разходи.')}
      </div>`;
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
        ${funds.length ? `<table class="simple"><thead><tr><th>Фонд</th><th class="num">Този период</th><th class="num">Вложено</th><th class="num">Стойност</th></tr></thead><tbody>
        ${funds.map((f) => { const st = fundStats(f); return `<tr data-action="goto" data-href="#/fund/${f.id}" style="cursor:pointer"><td${f.parentId ? ' style="padding-left:22px" class="small"' : ''}>${f.parentId ? '↳ ' : ''}${esc(f.icon)} ${esc(f.name)}${f.archived ? ' <span class="small muted">(архив)</span>' : ''}</td><td class="num">${money(f.parentId ? s.byFund[f.id] || 0 : fundFlow(s, f), true)}</td><td class="num muted">${money(st.contributed)}</td><td class="num">${money(st.current)}${st.gain ? `<div class="small ${st.gain > 0 ? 'pos' : 'neg'}">${money(st.gain, true)}</div>` : ''}</td></tr>`; }).join('')}
        <tr><td><b>Общо</b></td><td></td><td></td><td class="num"><b>${money(totalNow)}</b></td></tr></tbody></table>` : empty('🏦', 'Няма фондове.')}
      </div>
      <div class="card"><div class="row between wrap" style="margin-bottom:10px"><h2 style="margin:0">Вноски по периоди</h2>${seg('report-months', String(N), [['6', '6 мес.'], ['12', '12 мес.']])}</div>
        ${barsSvg(hist, fundSeries)}</div>`;
  }
  return `<h1>Отчети</h1>${periodBar(r)}
    <div style="margin-top:12px"><div class="small muted" style="margin:0 0 4px 2px">Спестявания в отчета</div>${seg('report-mode', mode, [['separate', 'Отделно'], ['included', 'Включени'], ['only', 'Само тях']])}</div>
    ${body}`;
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
  return `<div class="header"><h1>Фондове</h1><button class="btn sm" data-action="new-fund">＋ Нов фонд</button></div>
    <div class="card"><div class="muted small">Моите финанси — общо във фондовете</div><div class="big num">${money(total)}</div>
      ${total !== contributed ? `<div class="small">Вложено ${money(contributed)} · <span class="${total - contributed >= 0 ? 'pos' : 'neg'}">${money(total - contributed, true)}</span></div>` : ''}
      ${stats.length ? `<div style="margin-top:10px">${stats.map(({ f, st }) => `<div class="row between small" style="padding:3px 0"><span>${esc(f.icon)} ${esc(f.name)}</span><span class="num">${money(st.current)}${total > 0 ? ` <span class="muted">· ${Math.round((st.current / total) * 100)}%</span>` : ''}</span></div>`).join('')}</div>` : ''}
    </div>
    <div class="grid-2">${stats.map(card).join('')}</div>
    ${!active.length ? empty('🏦', 'Нямаш активни фондове. Създай авариен фонд или фонд за цел.') : ''}
    ${archived.length ? `<h3>Архивирани</h3><div class="card" style="padding:4px 14px"><ul class="list">${archived.map((f) => `<li class="item" data-action="goto" data-href="#/fund/${f.id}">${badge(f.icon, f.color)}<div class="grow t">${esc(fundName(f.id))}</div><span class="num">${money(fundStats(f).current)}</span></li>`).join('')}</ul></div>` : ''}
    <p class="hint">Вноските във фонд намаляват свободния остатък, но не се броят за разход. „Стойност“ при инвестициите е текущата им пазарна стойност, която въвеждаш ръчно.</p>`;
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
        return `<li class="item" data-action="edit-coin" data-id="${h.id}"><div class="grow"><div class="t">${esc(t?.name || 'Изтрит вид')} × ${esc(String(h.count).replace('.', ','))}</div><div class="s">${t ? METALS[t.metal] + ' · ' + grams(fine) + ' г чист метал' : ''}${h.date ? ' · от ' + esc(h.date.split('-').reverse().join('.')) : ''}${h.note ? ' · ' + esc(h.note) : ''}</div></div><div class="num">${p ? money((fine / OZ) * p) : '—'}</div></li>`;
      }).join('')}</ul>
      <div class="row between" style="font-weight:700;margin-top:8px"><span>Общо по цената на метала</span><span class="num">${total !== null ? money(total) : '—'}</span></div>
      <p class="hint" style="margin-bottom:0">Стойността е по борсовата цена на метала (без надценката или отстъпката на търговеца) и се обновява на няколко минути.</p>`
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
  el.innerHTML = `${esc(t.name)}: ${grams(t.weight)} г, проба ${String(t.fineness).replace('.', ',')} → <b>${grams(fine)} г</b> чист метал${p ? ` ≈ <b class="num">${money((fine / OZ) * p)}</b>` : ''}`;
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
  if (back) openCoin(back.id, { fundId: back.fundId, typeId: id });
  else { closeSheet(); render(); }
  toast('Запазено ✓');
}
function viewCoinTypes() {
  const mine = S.coinTypes || [];
  const row = (t) => `<li class="item" ${t.builtin ? 'style="cursor:default"' : `data-action="edit-coin-type" data-id="${t.id}"`}><div class="grow"><div class="t">${esc(t.name)}</div><div class="s">${METALS[t.metal]} · ${grams(t.weight)} г · проба ${String(t.fineness).replace('.', ',')} → ${grams(fineGrams(t))} г чист</div></div></li>`;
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
      ${f.kind === 'investment' ? `<div class="small">Вложено ${money(st.contributed)} · <span class="${st.gain >= 0 ? 'pos' : 'neg'}">${money(st.gain, true)}</span></div>` : ''}
      ${p !== null ? `<div class="bar sav"><span style="width:${Math.min(100, p * 100)}%"></span></div><div class="small muted" style="margin-top:4px">${Math.round(p * 100)}% от целта ${money(st.target)}${f.kind === 'emergency' && f.targetMonths && !f.target ? ` (${f.targetMonths} × средни месечни разходи)` : ''}</div>` : ''}
      <div class="row wrap" style="margin-top:12px;gap:6px"><button class="btn sm" data-action="new-op" data-fund="${f.id}" data-type="deposit">＋ Вноска</button><button class="btn sm" data-action="new-op" data-fund="${f.id}" data-type="withdraw">− Теглене</button>${f.kind === 'investment' ? `<button class="btn sm" data-action="new-op" data-fund="${f.id}" data-type="value">Обнови стойност</button>` : ''}</div>
    </div>
    ${coinsCard(f)}
    ${subs.length ? `<div class="card"><div class="row between"><h2 style="margin:0">Подфондове</h2><button class="btn sm" data-action="new-subfund" data-id="${f.id}">＋ Подфонд</button></div><ul class="list">${subs.map((c) => { const cs = fundStats(c); return `<li class="item" data-action="goto" data-href="#/fund/${c.id}">${badge(c.icon, c.color)}<div class="grow"><div class="t">${esc(c.name)}${c.archived ? ' <span class="small muted">(архив)</span>' : ''}</div><div class="s">Вложено ${money(cs.contributed)}${cs.hasValue ? ` · <span class="${cs.gain >= 0 ? 'pos' : 'neg'}">${money(cs.gain, true)}</span>` : ''}</div></div><span class="num">${money(cs.current)}</span></li>`; }).join('')}</ul></div>`
      : !parent ? `<div style="margin-top:10px"><button class="link-btn" data-action="new-subfund" data-id="${f.id}">＋ Добави подфонд</button></div>` : ''}
    <div class="card"><h2>История</h2>${ops.length ? `<ul class="list">${ops.map((o) => {
      const [l, cls, sg] = OPL[o.type];
      const d = parseD(o.date);
      return `<li class="item" data-action="${o.tx ? 'edit-entry' : 'edit-op'}" data-id="${o.id}"><div class="grow"><div class="t">${l}${o.tx ? ' (от бюджета)' : ''}${o.fundId !== f.id ? ` · ${esc(fund(o.fundId)?.name || '?')}` : ''}</div><div class="s">${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}${o.note ? ' · ' + esc(o.note) : ''}</div></div><div class="num ${cls}">${sg}${money(o.amount)}</div></li>`;
    }).join('')}</ul>` : empty('🕘', 'Още няма движения.')}</div>`;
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
      <li class="item" data-action="goto" data-href="#/settings/recurring">${badge('🔁', '#dc2626')}<div class="grow"><div class="t">Повтарящи се сметки</div><div class="s">${(S.recurring || []).length} сметки, добавят се всеки месец</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/settings/coins">${badge('🪙', '#ca8a04')}<div class="grow"><div class="t">Видове монети</div><div class="s">Сребро и злато · ${COIN_CATALOG.length} готови + ${(S.coinTypes || []).length} твои</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/settings/templates">${badge('⚡', '#ca8a04')}<div class="grow"><div class="t">Шаблони за бързо въвеждане</div><div class="s">${S.templates.length} шаблона</div></div><span class="chev">›</span></li>
      <li class="item" data-action="goto" data-href="#/settings/rules">${badge('🏪', '#7c3aed')}<div class="grow"><div class="t">Търговци и категории</div><div class="s">${Object.keys(S.rules).length} правила, учат се от твоя избор</div></div><span class="chev">›</span></li>
    </ul></div>
    <div class="card"><h2>Общи</h2>
      <label class="field"><span>Начало на бюджетния месец</span>
        <select class="input" id="set-startday">${days.map((d) => `<option value="${d}" ${d === st.monthStartDay ? 'selected' : ''}>${d === 1 ? '1-во число (календарен месец)' : d + '-о число'}</option>`).join('')}</select></label>
      <p class="hint">Например 25-о, ако мислиш бюджета „от заплата до заплата“.</p>
      <label class="field"><span>Валута</span>
        <select class="input" id="set-currency">${['EUR', 'BGN', 'USD', 'GBP'].map((c) => `<option ${c === st.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <div class="field"><span>Тема</span>${seg('theme', st.theme, [['auto', 'Автоматично'], ['light', 'Светла'], ['dark', 'Тъмна']])}</div>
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
      : Sync.on ? `<p class="small muted" style="margin-top:0">✅ Свързано с GitHub. ${Sync.lastOk ? `Последна синхронизация: ${new Date(Sync.lastOk).toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' })}.` : ''}${Sync.dirty ? ' Има промени за качване…' : ''}</p>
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
      </div>
      <input type="file" id="restore-file" accept=".json,application/json" hidden>
      <p class="hint">Пази резервните копия в Files / iCloud Drive или на компютъра. Със същия файл можеш да пренесеш данните на друго устройство.${Lock.key ? ' Резервното копие не е защитено с паролата — пази го на сигурно място.' : ''}</p>
      <button class="btn danger" data-action="wipe" style="margin-top:8px;padding-left:0">Изтрий всички данни</button>
    </div>
    <p class="hint" style="text-align:center">Семеен бюджет · версия 1.1</p>`;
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

// ---------- Рутер ----------
function route() {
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
  else if (seg1[0] === 'funds') { tab = 'funds'; html = viewFunds(); }
  else if (seg1[0] === 'fund') { tab = 'funds'; html = viewFund(seg1[1]); }
  else if (seg1[0] === 'settings') {
    tab = 'settings';
    html = seg1[1] === 'categories' ? viewCategories() : seg1[1] === 'templates' ? viewTemplates() : seg1[1] === 'rules' ? viewRules() : seg1[1] === 'accounts' ? viewAccounts() : seg1[1] === 'recurring' ? viewRecurring() : seg1[1] === 'coins' ? viewCoinTypes() : viewSettings();
  } else html = viewHome();
  $('#view').innerHTML = html;
  $('#view').classList.toggle('wide', tab === 'table');
  $$('#tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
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
  const list = filteredRecords();
  $('#entries-list').innerHTML = groupedList(list);
  $('#entries-totals').innerHTML = entriesTotals(list);
}

// ---------- Формуляри ----------
let F = null; // текущ формуляр

function catGrid(type, selected) {
  const list = topCats(type);
  const selTop = selected ? topId(selected) : '';
  const extra = selTop && !list.some((c) => c.id === selTop) && cat(selTop) ? [cat(selTop)] : [];
  const subs = selTop ? subsOf(selTop) : [];
  if (selected && selected !== selTop && !subs.some((c) => c.id === selected) && cat(selected)) subs.push(cat(selected));
  return `<div id="f-cats-wrap"><div class="cat-grid" id="f-cats">${[...list, ...extra].map((c) => `<button type="button" class="cat-opt ${c.id === selTop ? 'on' : ''}" data-action="pick-cat" data-id="${c.id}"><span class="e">${esc(c.icon)}</span><span class="n">${esc(c.name)}</span>${subsOf(c.id).length ? '<span class="small muted" style="line-height:1">▾</span>' : ''}</button>`).join('')}</div>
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
    merchant: t?.merchant || '', note: t?.note || '',
    splits: t?.splits ? t.splits.map((s) => ({ categoryId: s.categoryId, amount: fmtInput(s.amount) })) : null,
    catManual: !!t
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
    <label class="field"><span>Сума (${esc(S.settings.currency)})</span><input id="f-amount" class="input amount-input num" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(F.amount)}"></label>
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
  if (!blank && !(amount >= 0)) { toast('Невалидна сума'); $('#f-amount')?.focus(); return; }
  if (F.splits && !(amount > 0)) { toast('При разделяне въведи обща сума'); $('#f-amount')?.focus(); return; }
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
  } else if (!categoryId) { toast('Избери категория'); return; }
  const rec = { type: F.type, amount, categoryId, splits, date: F.date || today(), merchant: F.merchant.trim(), note: F.note.trim() };
  if (F.id) Object.assign(S.transactions.find((t) => t.id === F.id), rec);
  else S.transactions.push({ id: uid(), ts: Date.now(), ...rec });
  if (rec.merchant && !splits) S.rules[rec.merchant.toLowerCase()] = categoryId;
  save();
  const type = F.type, date = rec.date, wasEdit = !!F.id;
  if (more) {
    toast('Записано ✓');
    F = { form: 'entry', id: null, type, amount: '', categoryId: '', date, merchant: '', note: '', splits: null, catManual: false };
    renderEntry(); render();
    setTimeout(() => $('#f-amount')?.focus(), 60);
  } else { closeSheet(); render(); toast(wasEdit ? 'Промените са запазени' : 'Записано ✓'); }
}

// --- Операции с фондове ---
function openOp(id, preset = {}) {
  const o = id ? S.fundOps.find((x) => x.id === id) : null;
  const activeFunds = S.funds.filter((f) => !f.archived);
  F = { form: 'op', id: o?.id || null, fundId: o?.fundId || preset.fundId || activeFunds[0]?.id || '', type: o?.type || preset.type || 'deposit', amount: o ? fmtInput(o.amount) : '', date: o?.date || today(), note: o?.note || '', fromEntry: !!preset.fromEntry };
  if (!S.funds.length) { toast('Първо създай фонд'); F = null; location.hash = '#/funds'; return; }
  renderOp();
  if (!o) setTimeout(() => $('#f-amount')?.focus(), 60);
}
function syncOp() {
  if (!F || F.form !== 'op') return;
  F.amount = $('#f-amount')?.value ?? F.amount; F.date = $('#f-date')?.value || F.date; F.note = $('#f-note')?.value ?? F.note; F.fundId = $('#f-fund')?.value || F.fundId;
}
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
    <p class="hint">${F.type === 'deposit' ? 'Парите излизат от бюджета и отиват във фонда. Не се броят за разход.' : F.type === 'withdraw' ? 'Парите се връщат от фонда в бюджета.' : F.type === 'opening' ? 'Сумата, която вече е била във фонда, преди да започнеш да го водиш тук. Не засяга бюджета.' : 'Въведи текущата пазарна стойност на целия фонд. Не засяга бюджета.'}</p>
    <label class="field"><span>${F.type === 'value' ? 'Текуща стойност' : F.type === 'opening' ? 'Начално салдо' : 'Сума'} (${esc(S.settings.currency)})</span><input id="f-amount" class="input amount-input num" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(F.amount)}"></label>
    <label class="field"><span>Дата</span><input id="f-date" type="date" class="input" value="${esc(F.date)}"></label>
    <label class="field"><span>Бележка (по желание)</span><input id="f-note" class="input" value="${esc(F.note)}" placeholder="${F.type === 'withdraw' ? 'напр. ремонт на колата' : ''}"></label>
    <div class="sheet-actions">${F.id ? `<button class="btn danger" data-action="del-op">Изтрий</button>` : ''}<button class="btn primary" data-action="save-op">Запази</button></div>`);
}
function saveOp() {
  syncOp();
  const amount = parseAmt(F.amount);
  if (!(amount > 0) && !(F.type === 'value' && amount === 0)) { toast('Въведи сума'); return; }
  if (!F.fundId) { toast('Избери фонд'); return; }
  const rec = { fundId: F.fundId, type: F.type, amount, date: F.date || today(), note: F.note.trim() };
  if (F.id) Object.assign(S.fundOps.find((o) => o.id === F.id), rec);
  else S.fundOps.push({ id: uid(), ts: Date.now(), ...rec });
  save(); closeSheet(); render(); toast('Записано ✓');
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
  if (target) S.templates.forEach((t) => { if (t.categoryId === id) t.categoryId = target; });
  else S.templates = S.templates.filter((t) => t.categoryId !== id);
  save(); closeSheet(); render(); toast('Категорията е изтрита');
}

// --- Фондове ---
function openFund(id, preset = {}) {
  const f = id ? fund(id) : null;
  const parent = preset.parentId && fund(preset.parentId);
  F = { form: 'fund', id: f?.id || null, parentId: f?.parentId || preset.parentId || '', name: f?.name || '', kind: f?.kind || parent?.kind || 'goal', icon: f?.icon || '🎯', color: f?.color || '#1d4ed8', target: fmtInput(f?.target ?? ''), targetMonths: f?.targetMonths ?? (f ? '' : 6), archived: !!f?.archived };
  renderFund();
}
function syncFund() { if (!F || F.form !== 'fund') return; F.name = $('#f-name')?.value ?? F.name; F.target = $('#f-target')?.value ?? F.target; F.targetMonths = $('#f-months')?.value ?? F.targetMonths; F.kind = $('#f-kind')?.value || F.kind; F.parentId = $('#f-fparent') ? $('#f-fparent').value : F.parentId; }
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
  const rec = { name, kind: F.kind, icon: F.icon, color: F.color, target: target > 0 ? target : null, targetMonths: F.kind === 'emergency' && months > 0 ? months : null, parentId: F.parentId || null };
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
async function backup() {
  const blob = new Blob([JSON.stringify({ app: 'family-budget', exportedAt: new Date().toISOString(), data: S }, null, 1)], { type: 'application/json' });
  const ok = await shareOrDownload(blob, `budjet-${today()}.json`);
  if (ok) { S.settings.lastBackup = Date.now(); save(); render(); toast('Резервното копие е готово ✓'); }
}
function restoreFile(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const j = JSON.parse(rd.result);
      const d = j.data || j;
      if (!Array.isArray(d.categories) || !Array.isArray(d.transactions) || !d.settings) throw new Error('Файлът не е резервно копие на приложението');
      if (!confirm(`Копието съдържа ${d.transactions.length} записа. Текущите данни ще бъдат заменени. Продължаваме?`)) return;
      const base = defaultData();
      S = { ...base, ...d, settings: { ...base.settings, ...d.settings }, funds: d.funds || [], fundOps: d.fundOps || [], templates: d.templates || [], rules: d.rules || {} };
      initRecurring(); migrateKasichka(); save(); ensureRecurring(); applyTheme(); render(); toast('Данните са възстановени ✓');
    } catch (e) { alert('Неуспешно възстановяване: ' + e.message); }
  };
  rd.readAsText(file);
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
  const t = S.settings.theme;
  if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
}

// ---------- Събития ----------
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
    case 'report-type': UI.reportType = d.v; render(); break;
    case 'report-months': UI.reportMonths = Number(d.v); render(); break;
    case 'filter': UI.filter = d.v; UI.cat = ''; render(); break;
    case 'cat-chip':
      UI.cat = UI.cat === d.id ? '' : d.id;
      $('#cat-chips').innerHTML = catChips(periodRange(UI.offset));
      refreshEntriesList(); break;
    case 'cat-tab': UI.catTab = d.v; render(); break;
    case 'theme': S.settings.theme = d.v; applyTheme(); save(); render(); break;

    case 'new-entry': openEntry(null); break;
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
    case 'set-date': $('#f-date').value = d.v; F.date = d.v; $$('[data-action="set-date"]').forEach((b) => b.classList.toggle('on', b === el)); break;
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
      if (confirm('Да изтрия ли записа?')) { S.transactions = S.transactions.filter((t) => t.id !== F.id); save(); closeSheet(); render(); toast('Изтрит'); }
      break;

    case 'new-op': openOp(null, { fundId: d.fund, type: d.type }); break;
    case 'edit-op': openOp(d.id); break;
    case 'op-type': syncOp(); F.type = d.v; renderOp(); break;
    case 'save-op': saveOp(); break;
    case 'del-op':
      if (confirm('Да изтрия ли движението?')) { S.fundOps = S.fundOps.filter((o) => o.id !== F.id); save(); closeSheet(); render(); toast('Изтрито'); }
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
    case 'new-rec': openRec(null); break;
    case 'edit-rec': openRec(d.id); break;
    case 'save-rec': saveRec(); break;
    case 'del-rec':
      if (confirm('Да изтрия ли повтарящата се сметка? Вече създадените записи остават.')) { S.recurring = S.recurring.filter((x) => x.id !== F.id); save(); closeSheet(); render(); }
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
  if (t.id === 'c-count') { updateCoinPreview(); return; }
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
  if (t.id === 'restore-file' && t.files[0]) { restoreFile(t.files[0]); t.value = ''; return; }
  if (t.dataset.change === 'rule-cat') { S.rules[t.dataset.key] = t.value; save(); toast('Запазено'); return; }
  if (t.dataset.change === 'op-fund') { syncOp(); renderOp(); return; }
  if (t.dataset.change === 'fund-kind') { syncFund(); renderFund(); return; }
  if (t.matches('[data-split-cat]')) { syncEntry(); }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#sheet-root').innerHTML) closeSheet();
  if (e.key === 'Enter' && F && e.target.tagName === 'INPUT' && e.target.type !== 'search') {
    e.preventDefault();
    if (F.form === 'entry') saveEntry(false); else if (F.form === 'bal') saveBalances(); else if (F.form === 'op') saveOp(); else if (F.form === 'cat') saveCat(); else if (F.form === 'fund') saveFund(); else if (F.form === 'tpl') saveTpl(); else if (F.form === 'auth') saveAuth(); else if (F.form === 'sync') saveSync(); else if (F.form === 'rec') saveRec(); else if (F.form === 'coin') saveCoin(); else if (F.form === 'coinType') saveCoinType();
  }
  if (e.key === 'Enter' && e.target.id === 'rule-name') $('[data-action="add-rule"]').click();
});

window.addEventListener('hashchange', () => { closeSheet(); render(); });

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
document.addEventListener('visibilitychange', () => {
  if (!Lock.key) return;
  if (document.visibilityState === 'hidden') { Lock.hiddenAt = Date.now(); flushSave(); if (Sync.dirty) Sync.push(); return; }
  const min = S?.settings?.lockMin ?? 5;
  if (Lock.hiddenAt && Date.now() - Lock.hiddenAt >= min * 60000) lockNow();
  else { Sync.pull().then(ensureRecurring); Metal.refresh(); }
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
  if (Sync.cfg) { await Sync.saveCfg(); save(); } // качва данните, криптирани с новата парола
  await flushSave();
  closeSheet(); render(); toast(m === 'on' ? 'Входът с парола е включен ✓' : 'Паролата е сменена ✓');
}

// ---------- Старт ----------
(async function init() {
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
  await Sync.pull();
  const mig1 = initRecurring(), mig2 = migrateKasichka();
  if (mig1 || mig2) { save(); render(); }
  ensureRecurring();
  await Metal.load();
  if ((S.coins || []).length) render();
  Metal.refresh();
  setInterval(() => { if (document.visibilityState === 'visible') Metal.refresh(); }, 5 * 60000);
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
