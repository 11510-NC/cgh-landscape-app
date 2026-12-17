// Small DOM and formatting helpers. Text always goes in as text nodes (never HTML), so names and messages from the
// server can't inject markup.

export function h(tag, attrs = {}, ...children) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
export function mount(el, ...children) { clear(el); append(el, children); return el; }

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
/// Whole cents, rounded half away from zero (as numeric(10,2) and the app's invoices do).
/// toPrecision(15) first: 1.005 * 100 is 100.49999999999999 in binary floating point, which would round down.
export function cents(v) { const n = Number(v || 0); return Math.sign(n) * Math.round(Number((Math.abs(n) * 100).toPrecision(15))) / 100; }
export function money(v) { return usd.format(cents(v)); }

/// CGH's business day is the day in America/New_York, wherever this computer is: today, every scheduled_date, week
/// ranges (the app's BusinessTime and the database's team refresh use the same zone). A day is handled as an instant
/// inside it (see parseDay), and every helper here reads the day back in this zone, never the computer's own.
export const BUSINESS_ZONE = 'America/New_York';
const businessDayParts = new Intl.DateTimeFormat('en-US', { timeZone: BUSINESS_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
/// [year, month (1-12), day] of the business day `d` falls on.
function businessYMD(d) {
  const p = {}; for (const { type, value } of businessDayParts.formatToParts(d)) p[type] = value;
  return [Number(p.year), Number(p.month), Number(p.day)];
}
/// "2026-12-17" → that business day, as 12:00 UTC on it: 7 or 8 AM in New York (UTC−5, or UTC−4 in summer time), so
/// inside that day there whichever offset applies.
export function parseDay(s) { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); }
/// The business day of any instant ("now" or a parsed day), as "2026-12-17".
export function dayString(d) {
  const [y, m, day] = businessYMD(d);
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
/// Today's business day.
export function today() { return parseDay(dayString(new Date())); }
/// n business days on from the day of `d` (whole days: DST changes don't move it).
export function addDays(d, n) { const [y, m, day] = businessYMD(d); return new Date(Date.UTC(y, m - 1, day + n, 12)); }
/// Monday of the week (the app's calendar starts weeks on Monday).
export function weekStart(d) { const x = parseDay(dayString(d)); const wd = (x.getUTCDay() + 6) % 7; return addDays(x, -wd); }
export function minutes(t) { if (!t) return null; const [hh, mm] = t.split(':').map(Number); return hh * 60 + mm; }
export function timeLabel(t) {
  const m = minutes(t); if (m === null) return null;
  const d = new Date(2000, 0, 1, Math.floor(m / 60), m % 60);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
/// Business days (scheduled dates, today, a week's start) are shown in the business zone; stamp and ago are moments,
/// in this computer's own time.
export const fmt = {
  day: (d) => d.toLocaleDateString([], { timeZone: BUSINESS_ZONE, weekday: 'short', month: 'short', day: 'numeric' }),
  long: (d) => d.toLocaleDateString([], { timeZone: BUSINESS_ZONE, year: 'numeric', month: 'long', day: 'numeric' }),
  weekday: (d) => d.toLocaleDateString([], { timeZone: BUSINESS_ZONE, weekday: 'long' }),
  monthDay: (d) => d.toLocaleDateString([], { timeZone: BUSINESS_ZONE, month: 'short', day: 'numeric' }),
  stamp: (s) => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); },
  ago(s) {
    const d = new Date(s); if (isNaN(d)) return '';
    const mins = Math.round((Date.now() - d) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs} hr ago`;
    const days = Math.round(hrs / 24);
    return days < 7 ? `${days} day${days === 1 ? '' : 's'} ago` : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  },
};

export function telHref(phone) { const d = (phone || '').replace(/\D/g, ''); return d ? `tel:${d}` : null; }
export function smsHref(phone, body) {
  const d = (phone || '').replace(/\D/g, ''); if (!d) return null;
  return `sms:${d}${body ? `?body=${encodeURIComponent(body)}` : ''}`;
}

/// US phone numbers shown as (704) 555-0123 while typed (PhoneFormat in the app).
export function formatPhone(text) {
  let digits = text.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1);
  if (digits.length > 10) return text;
  if (digits.length === 0) return '';
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function toast(text, kind = '') {
  const t = h('div.toast' + (kind ? '.' + kind : ''), { role: 'status' }, text);
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3600);
}

/// Open sheets, bottom to top. Escape and Tab only act on the top one.
const openSheets = [];
const FOCUSABLE = 'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex], [contenteditable="true"]';

document.addEventListener('keydown', (e) => {
  const top = openSheets[openSheets.length - 1];
  if (!top) return;
  if (e.key === 'Escape') top.close();
  else if (e.key === 'Tab') keepFocusIn(top.panel, e);
});

/// aria-modal: Tab and Shift-Tab go round the top sheet's controls, never to the page behind it.
function keepFocusIn(panel, e) {
  const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.tabIndex >= 0 && el.getClientRects().length);
  if (!items.length) { e.preventDefault(); return; }
  const first = items[0], last = items[items.length - 1], at = document.activeElement;
  if (!panel.contains(at)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
}

/// A modal panel (the app's sheets). Returns { el, close }.
export function sheet(title, body, { wide = false, onClose, actions } = {}) {
  const prev = document.activeElement;
  const close = () => {
    const i = openSheets.indexOf(entry);
    if (i < 0) return;
    openSheets.splice(i, 1);
    back.remove();
    onClose?.();
    // The page under a sheet is often redrawn while it is open (store updates): then its row is gone, and focus
    // goes to the sheet below or the page content instead of the top of the document.
    const below = openSheets[openSheets.length - 1];
    if (prev && prev !== document.body && prev.isConnected) prev.focus?.();
    else if (below) below.panel.querySelector('.sheet-close')?.focus();
    else document.getElementById('main')?.focus({ preventScroll: true });
  };
  const panel = h('div.sheet' + (wide ? '.wide' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div.sheet-bar', {},
      h('h2', {}, title),
      actions || null,
      h('button.sheet-close', { onclick: close, 'aria-label': 'Close' }, 'Done')),
    h('div.sheet-body', {}, body));
  const back = h('div.sheet-back', { onclick: (e) => { if (e.target === back) close(); } }, panel);
  const entry = { panel, close };
  openSheets.push(entry);
  document.body.appendChild(back);
  panel.querySelector('.sheet-close').focus();
  return { el: panel, body: panel.querySelector('.sheet-body'), close };
}

/// Closes every open sheet, top first (signed out or the password ran out: nothing of the account stays on screen).
export function closeAllSheets() {
  for (const s of [...openSheets].reverse()) s.close();
}

export function confirmBox(text, yes = 'OK', danger = false) {
  return new Promise((resolve) => {
    let s;
    const done = (v) => { resolve(v); s.close(); };
    s = sheet('Are you sure?', h('div.confirm', {},
      h('p', {}, text),
      h('div.row-buttons', {},
        h('button.btn.ghost', { onclick: () => done(false) }, 'Cancel'),
        h('button.btn' + (danger ? '.danger' : '.lime'), { onclick: () => done(true) }, yes))), { onClose: () => resolve(false) });
  });
}
