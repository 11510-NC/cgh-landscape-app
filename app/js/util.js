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
export function cents(v) { const n = Number(v || 0); return Math.sign(n) * Math.round(Math.abs(n) * 100) / 100; }
export function money(v) { return usd.format(cents(v)); }

export function parseDay(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export function dayString(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
/// Monday of the week (the app's calendar starts weeks on Monday).
export function weekStart(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const wd = (x.getDay() + 6) % 7; return addDays(x, -wd); }
export function minutes(t) { if (!t) return null; const [hh, mm] = t.split(':').map(Number); return hh * 60 + mm; }
export function timeLabel(t) {
  const m = minutes(t); if (m === null) return null;
  const d = new Date(2000, 0, 1, Math.floor(m / 60), m % 60);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
export const fmt = {
  day: (d) => d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
  long: (d) => d.toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' }),
  weekday: (d) => d.toLocaleDateString([], { weekday: 'long' }),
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

/// A modal panel (the app's sheets). Returns { el, close }.
export function sheet(title, body, { wide = false, onClose, actions } = {}) {
  const prev = document.activeElement;
  const close = () => { back.remove(); document.removeEventListener('keydown', esc); onClose?.(); prev?.focus?.(); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  const panel = h('div.sheet' + (wide ? '.wide' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div.sheet-bar', {},
      h('h2', {}, title),
      actions || null,
      h('button.sheet-close', { onclick: close, 'aria-label': 'Close' }, 'Done')),
    h('div.sheet-body', {}, body));
  const back = h('div.sheet-back', { onclick: (e) => { if (e.target === back) close(); } }, panel);
  document.body.appendChild(back);
  document.addEventListener('keydown', esc);
  panel.querySelector('.sheet-close').focus();
  return { el: panel, body: panel.querySelector('.sheet-body'), close };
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
