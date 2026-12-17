// The Owner tab: role choice and sign-in, then Jay's page (App/OwnerViews.swift, OwnerInvoices.swift, Messages.swift,
// OwnerExtras.swift). Reads everything; changes are refused while View only is on (api.guardWrite).

import { Business, PAYMENT_METHODS, RECURRENCE, REQUEST_STATUSES, APP_VERSION } from './config.js';
import { auth, signIn, signOut, checkOwner, requestPasswordReset, myEmail, myUserId, viewOnly, api, pub, ROLE_TITLES, onAuthChange } from './api.js';
import { store, job, request } from './store.js';
import { ownerLook } from './ownerlook.js';
import { homeLook, onLookChange } from './state.js';
import { HOME_LOOKS, FAMILIES, OWNER_THEMES, variant, isAlternate, matching, effectiveLook, palette, AUTOMATIC_RULES, SEASONS, isHoliday, lookYear, lookAlternate, mergeLook } from './looks.js';
import { h, mount, money, fmt, parseDay, dayString, addDays, weekStart, timeLabel, telHref, smsHref, sheet, confirmBox, toast } from './util.js';
import { renderInvoice } from './invoice.js';
import { sceneCanvas, sceneFor } from './art.js';
import { icon } from './icons.js';
import { pushSupported, pushState, pushOn, pushOff, pushTest } from './push.js';

const ROLE_KEY = 'cgh.signInRole';
const SECTIONS = [['requests', 'Requests'], ['schedule', 'Schedule'], ['invoices', 'Invoices'], ['clients', 'Clients'], ['reviews', 'Reviews']];

// Per sign-in: put back when the account changes (signed out, or someone else signed in), so nothing typed or picked by
// one account shows for the next. Invoices and Clients each keep their own search, as in the app.
let root, section, week, showAllRequests, invoiceFilter, invoiceSearch, clientSearch, lookDraft;
function resetUi() {
  section = 'requests'; week = weekStart(new Date()); showAllRequests = false; invoiceFilter = 'unpaid';
  invoiceSearch = ''; clientSearch = ''; lookDraft = null;
}
resetUi();
let uiAccount = myUserId();
onAuthChange(() => { const id = myUserId(); if (id !== uiAccount) { uiAccount = id; resetUi(); } });

let openMessagesOnLoad = false;
export function ownerPage(sub, params = new URLSearchParams()) {
  if (sub && SECTIONS.some(([k]) => k === sub)) section = sub;
  if (params.get('messages') === '1') { openMessagesOnLoad = true; history.replaceState(null, '', '#/owner'); }
  root = h('div.owner-root');
  ownerLook.apply(document.body);
  render();
  return root;
}

export function rerender() { if (root?.isConnected) { ownerLook.apply(document.body); render(); } }

function render() {
  switch (auth.state) {
    case 'owner':
      mount(root, ownerHome());
      if (openMessagesOnLoad && store.loaded) { openMessagesOnLoad = false; setTimeout(openMessages, 0); }
      return;
    case 'checking': return mount(root, h('div.center', {}, h('div.spinner'), h('p', {}, 'Checking your account…')));
    case 'employee': return mount(root, employeePage());
    case 'notOwner': return mount(root, notice('🔒', 'Not a CGH account',
      `${myEmail() || 'This account'} can't see CGH's requests and jobs. Sign in with the owner account.`, 'Sign Out', () => signOut()));
    case 'offline': return mount(root, notice('📡', "Can't reach CGH's server", auth.offlineMessage || '', 'Try Again', () => checkOwner()));
    case 'passwordExpired': return mount(root, notice('⏳', 'Your password ran out',
      'IT set passwords to expire. Use Forgot password? on the sign-in page (after signing out) so Jay or IT can set a new one, or ask them directly.', 'Sign Out', () => signOut()));
    default: {
      const role = localStorage.getItem(ROLE_KEY);
      return mount(root, role ? signInView(role) : roleChoice());
    }
  }
}

function notice(icon, title, text, button, action) {
  return h('div.center.customer-look', {}, h('div.big-icon', {}, icon), h('h2', {}, title), h('p', {}, text),
    h('button.btn.lime', { onclick: action }, button));
}

// MARK: sign-in

function roleChoice() {
  const pick = (r) => { localStorage.setItem(ROLE_KEY, r); render(); };
  return h('div.signin.customer-look', {},
    h('div.section-head', {}, h('div.eyebrow', {}, 'Team'), h('h2.display', {}, "Who's signing in?")),
    h('button.role-card.card', { onclick: () => pick('owner') }, h('strong', {}, 'Owner'), h('span', {}, `${Business.owner}: requests, schedule, invoices and clients.`)),
    h('button.role-card.card', { onclick: () => pick('admin') }, h('strong', {}, 'IT / Admin'), h('span', {}, `${Business.owner}'s IT person: the owner side, the crew and sign-in help.`)),
    h('button.role-card.card', { onclick: () => pick('employee') }, h('strong', {}, 'Employee'), h('span', {}, 'The CGH crew: your jobs this week.')));
}

function signInView(role) {
  const remKey = `cgh.rememberedEmail.${role}`;
  const email = h('input', { type: 'email', autocomplete: 'username', value: localStorage.getItem(remKey) || '', 'aria-label': 'Email', placeholder: 'Email' });
  const password = h('input', { type: 'password', autocomplete: 'current-password', 'aria-label': 'Password', placeholder: 'Password' });
  const remember = h('input', { type: 'checkbox', checked: !!localStorage.getItem(remKey) });
  const msg = h('p.note', { role: 'status' });
  const btn = h('button.btn.lime.full', { type: 'submit' }, 'Sign In');
  const subtitle = { owner: `For ${Business.owner}: incoming requests, clients, jobs and the week's schedule.`,
    admin: `For ${Business.owner}'s IT person: the owner side, the crew and sign-in help. An owner or admin adds you in Settings → IT & Admins.`,
    employee: `For the CGH crew: your jobs, addresses and directions. ${Business.owner} gives you your sign-in.` }[role];
  const resetWho = { owner: 'your IT person', employee: `${Business.owner} and IT`, admin: `${Business.owner} and the other IT people` }[role];
  // Too many wrong passwords for an email: a notice with a countdown while that email is in the box. Sign In stays on
  // (the server refuses until then), because a reset ends the lockout early and only the server knows.
  let locked = null, lockTimer = null;
  const typed = () => email.value.trim().toLowerCase();
  const lockMsg = h('p.note.bad', { role: 'status', hidden: true }), resetMsg = h('p.note', { role: 'status' });
  const showLock = () => {
    clearTimeout(lockTimer);
    const left = locked ? Math.ceil((locked.until - Date.now()) / 1000) : 0;
    const on = left > 0 && locked.email === typed();
    // Read out once, not every second.
    lockMsg.setAttribute('aria-live', on && !lockMsg.hidden ? 'off' : 'polite');
    lockMsg.hidden = !on;
    if (on) lockMsg.textContent = `🔒 Too many wrong passwords. Try again in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}. A new password works right away${resetMsg.textContent ? '.' : ': use Forgot password? to ask for one.'}`;
    if (left <= 0) locked = null;
    else if (form.isConnected) lockTimer = setTimeout(showLock, 1000);
    return on;
  };
  email.addEventListener('input', showLock);
  const form = h('form.signin.customer-look', {
    onsubmit: async (e) => {
      e.preventDefault();
      const sent = typed();
      btn.disabled = true; btn.textContent = 'Signing in…'; msg.textContent = '';
      try {
        await signIn(sent, password.value, role);
        locked = null;
        if (remember.checked && auth.state !== 'signedOut') localStorage.setItem(remKey, sent);
        if (!remember.checked) localStorage.removeItem(remKey);
      } catch (err) {
        // 400: the server checked the password, so an earlier lockout is over.
        if (err.lockedUntil) locked = { email: sent, until: err.lockedUntil }; else if (err.status === 400) locked = null;
        // A lockout that can't be shown (this computer's clock is ahead, or another email is in the box by now): the server's words.
        if (!err.lockedUntil || !showLock()) msg.textContent = err.message;
      } finally { btn.disabled = false; btn.textContent = 'Sign In'; showLock(); }
    },
  },
  h('button.link-btn', { type: 'button', onclick: () => { localStorage.removeItem(ROLE_KEY); render(); } }, '⇄ Signing in as someone else? Switch'),
  h('div.section-head', {}, h('div.eyebrow', {}, ROLE_TITLES[role]), h('h2.display', {}, 'Sign in'), h('p.sub', {}, subtitle)),
  auth.signOutNote ? h('p.note', {}, 'ℹ️ ', auth.signOutNote) : null,
  h('div.card.fields', {}, email, password, h('label.check', {}, remember, ' Remember my email')),
  lockMsg, msg, btn,
  h('button.link-btn', { type: 'button', onclick: async (e) => {
    if (!email.value.includes('@')) { resetMsg.textContent = 'Type your email above first.'; return; }
    e.target.disabled = true;
    try { await requestPasswordReset(email.value); resetMsg.textContent = `Sent. ${resetWho[0].toUpperCase() + resetWho.slice(1)} got a reset request on their phone.`; }
    catch (err) { resetMsg.textContent = err.message; e.target.disabled = false; }
  } }, '🔑 Forgot password?'), resetMsg,
  h('p.fine', {}, `Type your email above first. Forgot password asks ${resetWho} to set a new one for you.`));
  setTimeout(() => (email.value ? password : email).focus(), 0);
  return form;
}

// MARK: employee (simple read-only week; the full crew page is in the phone app)

function employeePage() {
  const list = h('div.list', {}, h('div.spinner'));
  const from = weekStart(new Date());
  api.rpc('employee_jobs', { from_day: dayString(from), to_day: dayString(addDays(from, 6)) }).then((rows) => {
    mount(list, rows.length ? rows.map((j) => h('div.row.card', {},
      h('div.row-main', {}, h('strong', {}, j.client_name), h('span.muted', {}, `${fmt.day(parseDay(j.scheduled_date))}${j.start_time ? ' · ' + timeLabel(j.start_time) : ''} · ${j.service}`),
        j.address ? h('span.muted', {}, `${j.address}${j.town ? ', ' + j.town : ''}`) : null, j.crew_notes ? h('span', {}, '📝 ', j.crew_notes) : null),
      h('span.chip' + (j.status === 'done' ? '.lime' : ''), {}, j.status))) : h('p.muted', {}, 'Nothing booked this week.'));
  }).catch((e) => mount(list, h('p.error', {}, e.message)));
  return h('div.owner-page', {}, topBar(`Hi, ${auth.employeeName}`, h('button.btn.ghost.small', { onclick: () => signOut() }, 'Sign Out')),
    h('div.content', {}, h('p.muted', {}, 'This week\'s jobs. Mark done, directions and messages are in the CGH phone app.'), list));
}

// MARK: owner home

function topBar(title, ...right) {
  return h('header.owner-bar', {}, h('h1.display', {}, title), h('div.bar-right', {}, ...right));
}

function myName() {
  if (!auth.isAdmin) return Business.owner;
  return store.admins.find((a) => a.user_id === myUserId())?.name || myEmail() || 'IT';
}

function initials(name) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join(''); }

/// Someone's profile photo (AvatarView in the app), or their initials when there is none or it doesn't load.
function avatarEl(userId, name, small = false) {
  const url = userId && store.avatars[userId];
  const fallback = () => h('span.avatar' + (small ? '.small' : ''), {}, initials(name));
  if (!url) return fallback();
  const img = h('img.avatar.photo' + (small ? '.small' : ''), { src: url, alt: '', loading: 'lazy' });
  img.addEventListener('error', () => img.replaceWith(fallback()), { once: true });
  return img;
}

function unreadForMe() {
  const me = myUserId();
  if (auth.isAdmin) return store.messages.filter((m) => m.employee_id === me && m.from_owner && !m.read_at).length;
  return store.messages.filter((m) => !m.from_owner && !m.read_at && m.kind !== 'notice').length
    + store.messages.filter((m) => m.kind === 'notice' && m.employee_id === me && !m.read_at).length;
}

function ownerHome() {
  const today = store.jobsOn(new Date());
  const done = today.filter((j) => j.status === 'done').length;
  const unpaid = store.jobs.filter((j) => j.status === 'done').reduce((s, j) => s + job.balanceDue(j), 0);
  const n = store.newRequestCount, unread = unreadForMe();
  const account = h('details.account', {},
    h('summary', { 'aria-label': 'Account' }, avatarEl(myUserId(), myName())),
    h('div.menu', {},
      h('div.menu-head', {}, h('strong', {}, myName()), h('small', {}, myEmail())),
      h('button', { onclick: () => store.reload() }, '↻ Refresh'),
      h('button.danger', { onclick: () => signOut() }, '⎋ Sign Out')));
  // Match Customer Look: the look's picture in the banner (BarScene in the app).
  const cp = homeLook.customerPalette, barScene = ownerLook.followsLook ? sceneFor(cp.look) : null;
  const header = h('header.owner-bar', {},
    h('h1.display', {}, fmt.weekday(new Date()).toUpperCase()),
    barScene ? sceneCanvas(barScene, cp, 56) : null,
    h('div.bar-right', {},
      n > 0 ? h('button.new-requests', { onclick: showNewRequests }, h('span.glow-dot'), `${n} NEW REQUEST${n === 1 ? '' : 'S'}`) : null,
      n > 0 ? h('span.sep', { 'aria-hidden': 'true' }) : null,
      h('button.icon-btn', { onclick: openMessages, 'aria-label': `Messages${unread ? `, ${unread} unread` : ''}` }, icon('envelope', 24), unread ? h('span.badge', {}, String(unread)) : null),
      account,
      h('button.icon-btn', { onclick: openSettings, 'aria-label': 'Settings' }, icon('gear', 24))));
  const tiles = h('div.tiles', {},
    tile(String(today.length), today.length === 1 ? 'visit today' : 'visits today'), tile(String(done), 'done'), tile(money(unpaid).replace('.00', ''), 'unpaid'));
  const tabs = h('nav.segments', { role: 'tablist' }, SECTIONS.map(([k, label]) => h('button', {
    role: 'tab', 'aria-selected': String(section === k), class: section === k ? 'on' : '',
    onclick: () => { section = k; location.hash = `#/owner/${k}`; },
  }, k === 'reviews' && store.pendingReviewCount ? `${label} (${store.pendingReviewCount})` : label)));
  const banners = [];
  if (auth.isDemoLogin) banners.push(h('span.pill.lime', {}, 'DEMO SIGN-IN — the server gives this sign-in no real data'));
  if (viewOnly.on) banners.push(h('button.pill.outline', { onclick: openSettings, title: 'Change in Settings → This computer' }, '👁 VIEW ONLY — nothing is saved · turn off in Settings'));
  return h('div.owner-page', {}, header,
    h('div.content', {}, tiles, tabs,
      banners.length ? h('div.banners', {}, banners) : null,
      store.error ? h('p.error', {}, '⚠️ ', store.error) : null,
      !store.loaded && store.loading ? h('div.center', {}, h('div.spinner')) : sectionView()));
}

/// N NEW REQUESTS: the Requests section through the address too (every app-level redraw takes the section from it).
function showNewRequests() {
  section = 'requests';
  if (location.hash !== '#/owner/requests') location.hash = '#/owner/requests'; else render();
}

function tile(v, l) { return h('div.tile.ncard', {}, h('div.tile-v', {}, v), h('div.tile-l', {}, l)); }

function sectionView() {
  switch (section) {
    case 'schedule': return scheduleView();
    case 'invoices': return invoicesView();
    case 'clients': return clientsView();
    case 'reviews': return reviewsView();
    default: return requestsView();
  }
}

function empty(icon, title, text) { return h('div.empty', {}, h('div.big-icon', {}, icon), h('strong', {}, title), h('p', {}, text)); }

async function act(fn, ok) {
  try { await fn(); if (ok) toast(ok); render(); } catch (e) { toast(e.message, 'error'); }
}

// MARK: requests

function requestsView() {
  const shown = showAllRequests ? store.requests : store.requests.filter((r) => ['new', 'contacted', 'quoted'].includes(r.status));
  return h('div.list', {},
    h('label.toggle-row.ncard', {}, h('span', {}, 'Show won and lost'),
      h('input', { type: 'checkbox', role: 'switch', checked: showAllRequests, onchange: (e) => { showAllRequests = e.target.checked; render(); } })),
    shown.length ? shown.map((r) => h('button.row.ncard', { onclick: () => openRequest(r) },
      r.status === 'new' && !r.seen_at ? h('span.glow-dot', { 'aria-label': 'Not opened yet' }) : null,
      h('div.row-main', {},
        h('div.row-title', {}, h('strong', {}, r.name), r.source === 'website' ? h('span.chip.small', {}, 'WEBSITE') : null),
        h('span.muted', {}, `${r.service} · ${r.town}`),
        h('span.muted.small', {}, fmt.ago(r.created_at), request.quoteTotal(r) != null ? ` · Quote ${money(request.quoteTotal(r))}` : '', r.photos?.length ? ` · 📷 ${r.photos.length}` : '')),
      h('span.chip.status-' + r.status, {}, r.status))) : empty('📥', 'No open requests', 'Estimate requests sent from the app and the website show up here.'));
}

function openRequest(r) {
  store.markSeen(r);
  const photos = h('div.photo-grid');
  if (r.photos?.length) {
    photos.append(h('p.muted', {}, 'Loading photos…'));
    Promise.all(r.photos.map((p) => api.signedPhotoURL(p).catch(() => null))).then((urls) => mount(photos,
      urls.map((u, i) => u ? h('a', { href: u, target: '_blank', rel: 'noopener' }, h('img', { src: u, alt: `Yard photo ${i + 1}`, loading: 'lazy' })) : h('div.photo-missing', {}, 'Photo unavailable'))));
  }
  const status = h('select', { 'aria-label': 'Status', onchange: async (e) => {
    const v = e.target.value;
    try { await store.setRequestStatus(r, v); toast('Status saved.'); render(); } catch (err) { e.target.value = r.status; toast(err.message, 'error'); }
  } }, REQUEST_STATUSES.map((s) => h('option', { value: s, selected: s === r.status }, s[0].toUpperCase() + s.slice(1))));
  const qt = request.quoteTotal(r);
  const body = h('div.detail', {},
    h('div.detail-head', {}, h('div', {}, h('div.muted', {}, fmt.stamp(r.created_at), r.source === 'website' ? ' · from the website' : ' · from the app'),
      h('h3', {}, r.service), h('p', {}, r.town)), h('label.inline', {}, 'Status ', status)),
    contactButtons(r.phone, r.email),
    r.message ? h('div.ncard.pad', {}, h('div.label', {}, 'Message'), h('p.pre', {}, r.message)) : null,
    r.heard_about ? h('p.muted', {}, 'Heard about us: ', r.heard_about) : null,
    h('div.ncard.pad', {}, h('div.label', {}, `Quote ${request.quoteLabel(r)}`),
      qt == null ? h('p.muted', {}, 'No quote yet. Quotes are made in the phone app for now.')
        : h('table.lines', {}, h('tr', {}, h('td', {}, r.service), h('td.num', {}, money(r.quote_amount))),
          (r.quote_add_ons || []).map((a) => h('tr', {}, h('td', {}, a.name), h('td.num', {}, money(a.price)))),
          h('tr.total', {}, h('td', {}, 'Total'), h('td.num', {}, money(qt)))),
      r.quoted_at ? h('p.muted.small', {}, 'Quoted ', fmt.stamp(r.quoted_at)) : null),
    r.client_id ? h('p', {}, '👤 Client: ', h('button.link-btn', { onclick: () => { s.close(); openClient(store.client(r.client_id)); } }, store.client(r.client_id)?.name || 'Open')) : null,
    r.photos?.length ? h('div', {}, h('div.label', {}, `Yard photos (${r.photos.length})`), photos) : null);
  const s = sheet(r.name, body, { wide: true });
}

/// `doc`: { subject, body } of an invoice (PaperDoc's subject and message), for the text and the email.
function contactButtons(phone, email, doc) {
  const mail = doc ? `mailto:${email}?subject=${encodeURIComponent(doc.subject)}&body=${encodeURIComponent(doc.body)}` : `mailto:${email}`;
  return h('div.contact-buttons', {},
    phone ? h('a.btn.small.neutral', { href: telHref(phone) }, icon('phone', 16), `Call ${phone}`) : null,
    phone ? h('a.btn.small.neutral', { href: smsHref(phone, doc?.body) }, 'Text') : null,
    email ? h('a.btn.small.neutral', { href: mail }, icon('mail', 16), email) : null);
}

// MARK: schedule

function scheduleView() {
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const todayS = dayString(new Date());
  const weekJobs = days.flatMap((d) => store.jobsOn(d));
  const weekUnpaid = weekJobs.filter((j) => j.status === 'done').reduce((s, j) => s + job.balanceDue(j), 0);
  const move = (n) => { week = addDays(week, n); render(); };
  return h('div.list', {},
    h('div.week-nav.ncard', {},
      h('button.icon-btn', { onclick: () => move(-7), 'aria-label': 'Previous week' }, '‹'),
      h('div', {}, h('strong.display', {}, `WEEK OF ${fmt.monthDay(week).toUpperCase()}`),
        h('div.muted.small', {}, `${weekJobs.length} visit${weekJobs.length === 1 ? '' : 's'}${weekUnpaid > 0 ? ` · ${money(weekUnpaid)} unpaid` : ''}`)),
      h('div', {}, dayString(weekStart(new Date())) !== dayString(week) ? h('button.btn.small.ghost', { onclick: () => { week = weekStart(new Date()); render(); } }, 'This Week') : null,
        h('button.icon-btn', { onclick: () => move(7), 'aria-label': 'Next week' }, '›'))),
    days.map((d) => {
      const list = store.jobsOn(d);
      return h('section.day' + (dayString(d) === todayS ? '.today' : ''), {},
        h('h3.day-head', {}, fmt.day(d), dayString(d) === todayS ? h('span.chip.lime.small', {}, 'TODAY') : null),
        list.length ? list.map((j) => jobRow(j)) : h('p.muted.small.pad-l', {}, 'Nothing booked'));
    }));
}

function jobRow(j) {
  const c = store.client(j.client_id);
  const addr = [c?.address, c?.town].filter(Boolean).join(', ');
  return h('button.row.ncard.job-' + j.status, { onclick: () => openJob(j) },
    h('div.time', {}, j.start_time ? timeLabel(j.start_time) : (j.route_order ? `#${j.route_order}` : '—')),
    h('div.row-main', {},
      h('div.row-title', {}, h('strong', {}, c?.name || 'Client'), j.recurrence !== 'none' ? h('span.chip.small', {}, RECURRENCE[j.recurrence]) : null),
      h('span.muted', {}, j.service, j.add_ons?.length ? ` +${j.add_ons.length} add-on${j.add_ons.length === 1 ? '' : 's'}` : '', addr ? ` · ${addr}` : '')),
    h('div.row-end', {},
      job.total(j) > 0 ? h('span', {}, money(job.total(j))) : null,
      j.status === 'done' ? h('span.chip.small' + (j.paid_at ? '.lime' : '.warn'), {}, job.payLabel(j)) : h('span.chip.small.status-' + j.status, {}, j.status)));
}

function openJob(j) {
  const c = store.client(j.client_id);
  const p = job.onPaper(j); // the charges as the invoice prints them
  const addr = [c?.address, c?.town].filter(Boolean).join(', ');
  const crewNames = (j.crew || []).map((id) => store.memberName(id));
  const doneBtn = j.status === 'scheduled' ? h('div.row-buttons', {},
    h('button.btn.lime', { onclick: () => act(async () => { await store.setJobStatus(j, 'done'); s.close(); }, 'Marked done.') }, '✓ Mark Done'),
    h('button.btn.ghost', { onclick: () => act(async () => { await store.setJobStatus(j, 'skipped'); s.close(); }, 'Skipped.') }, 'Skip')) : null;
  const body = h('div.detail', {},
    h('div.detail-head', {}, h('div', {},
      h('div.muted', {}, fmt.long(parseDay(j.scheduled_date)), j.start_time ? ` · ${timeLabel(j.start_time)}` : ''),
      h('h3', {}, j.service), h('p.muted', {}, RECURRENCE[j.recurrence], ' · ', j.status)),
      h('span.chip' + (j.paid_at ? '.lime' : ''), {}, j.status === 'done' || job.received(p) > 0 ? job.payLabel(p) : j.status)),
    c ? contactButtons(c.phone, c.email) : null,
    addr ? h('a.btn.small.ghost', { href: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}`, target: '_blank', rel: 'noopener' }, '🧭 Directions: ', addr) : null,
    h('div.ncard.pad', {}, h('div.label', {}, `Charges · Invoice ${job.invoiceLabel(j)}`),
      h('table.lines', {}, h('tr', {}, h('td', {}, j.service), h('td.num', {}, p.price != null ? money(p.price) : '—')),
        p.add_ons.map((a) => h('tr', {}, h('td', {}, a.name), h('td.num', {}, money(a.price)))),
        h('tr.total', {}, h('td', {}, 'Total'), h('td.num', {}, money(job.total(p)))),
        Number(p.deposit) > 0 ? h('tr', {}, h('td', {}, `Deposit (${PAYMENT_METHODS[j.deposit_method] || '—'}${j.deposit_at ? ', ' + fmt.day(parseDay(j.deposit_at)) : ''})`), h('td.num', {}, '−' + money(p.deposit))) : null,
        // The final payment as the invoice works it out (Job.finalPayment): an old job marked paid before amounts were
        // kept has no amount_paid but was still paid.
        job.finalPayment(p) > 0 ? h('tr', {}, h('td', {}, `Paid (${PAYMENT_METHODS[j.payment_method] || '—'})`), h('td.num', {}, '−' + money(job.finalPayment(p)))) : null,
        h('tr.total', {}, h('td', {}, 'Balance due'), h('td.num', {}, money(job.balanceDue(p)))))),
    crewNames.length ? h('p', {}, '👷 Crew: ', crewNames.join(', ')) : null,
    j.crew_notes ? h('div.ncard.pad', {}, h('div.label', {}, 'Notes for the crew'), h('p.pre', {}, j.crew_notes)) : null,
    j.notes ? h('div.ncard.pad', {}, h('div.label', {}, 'Notes (only you see these)'), h('p.pre', {}, j.notes)) : null,
    doneBtn,
    job.isInvoice(p) && job.canSendInvoice(p) ? h('button.btn.lime', { onclick: () => { s.close(); openInvoice(j); } }, `Invoice ${job.invoiceLabel(j)}: Preview & Print`) : null,
    // Cancelled with money in: held (Invoices → Unpaid) until Jay says what became of it. Nothing is billed.
    job.cancelNote(p) ? h('div.ncard.pad', {}, h('div.label', {}, job.cancelNote(p)),
      job.depositHeld(p)
        ? h('div.row-buttons', {},
          h('button.btn.ghost', { onclick: () => act(async () => { await store.settleDeposit(j, 'refunded'); s.close(); }, 'Marked refunded.') }, 'Refunded'),
          h('button.btn.lime', { onclick: () => act(async () => { await store.settleDeposit(j, 'kept'); s.close(); }, 'Marked kept.') }, 'Kept'))
        : h('button.btn.small.ghost', { onclick: () => act(async () => { await store.settleDeposit(j, null); s.close(); }, 'Back to held.') }, 'Back to Held')) : null,
    h('p.fine', {}, 'Editing a job (price, time, add-ons, payments, crew) is in the phone app for now.'));
  const s = sheet(c?.name || 'Job', body, { wide: true });
}

// MARK: invoices

function invoicesView() {
  const all = store.jobs.filter(job.isInvoice);
  const unpaid = all.filter(job.invoiceUnpaid).sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date));
  const paid = all.filter((j) => !job.invoiceUnpaid(j)).sort((a, b) => (b.paid_at || b.scheduled_date).localeCompare(a.paid_at || a.scheduled_date));
  // Amounts as printed on the invoice (Job.onPaper).
  const owed = unpaid.reduce((s, j) => s + job.balanceDue(job.onPaper(j)), 0);
  const q = invoiceSearch.trim().toLowerCase();
  let shown = invoiceFilter === 'unpaid' ? unpaid : paid;
  if (q) shown = shown.filter((j) => (store.client(j.client_id)?.name || '').toLowerCase().includes(q) || j.service.toLowerCase().includes(q) || job.invoiceLabel(j).toLowerCase().includes(q));
  const searchBox = h('input.search', { type: 'search', placeholder: 'Search client, service or invoice number', value: invoiceSearch,
    oninput: (e) => { invoiceSearch = e.target.value; const pos = e.target.selectionStart; render(); const el = root.querySelector('.search'); el?.focus(); el?.setSelectionRange(pos, pos); } });
  return h('div.list', {},
    h('nav.segments.small', {}, [['unpaid', `Unpaid (${unpaid.length})`], ['paid', `Paid (${paid.length})`]].map(([k, l]) =>
      h('button', { class: invoiceFilter === k ? 'on' : '', onclick: () => { invoiceFilter = k; render(); } }, l))),
    searchBox,
    invoiceFilter === 'unpaid' && owed > 0 ? h('div.ncard.pad.owed', {}, h('div', {}, h('div.label', {}, 'Still owed'), h('div.display.big', {}, money(owed))),
      h('span.muted', {}, `${unpaid.filter((j) => job.balanceDue(job.onPaper(j)) > 0).length} invoices`)) : null,
    shown.length ? shown.map((raw) => {
      const j = job.onPaper(raw);
      const c = store.client(j.client_id);
      // No price yet, or cancelled: nothing to bill, so the job opens instead (a held deposit is settled there).
      return h('button.row.ncard', { onclick: () => (job.canSendInvoice(j) ? openInvoice(raw) : openJob(raw)) },
        h('div.row-main', {}, h('strong', {}, c?.name || 'Client'),
          h('span.muted', {}, `${job.invoiceLabel(j)} · ${j.service} · ${fmt.day(parseDay(j.scheduled_date))}`)),
        h('div.row-end', {}, h('span', {}, job.cancelNote(j) ? money(job.received(j)) : job.total(j) > 0 ? money(job.total(j)) : 'No price yet'),
          h('span.chip.small' + (job.invoiceUnpaid(j) ? '.warn' : '.lime'), {}, job.payLabel(j))));
    }) : empty(invoiceFilter === 'unpaid' ? '✅' : '📄', q ? 'No matches' : (invoiceFilter === 'unpaid' ? 'Nothing owed' : 'No paid invoices yet'),
      q ? "Try a client's name, a service or an invoice number." : (invoiceFilter === 'unpaid' ? "Finished jobs that haven't been paid show up here, ready to send." : 'Jobs paid in full show up here.')),
    // The store reads jobs from the last 60 days (plus older unpaid ones), so older paid invoices aren't here.
    invoiceFilter === 'paid' && paid.length ? h('p.fine', {}, 'Paid invoices for work done in the last 60 days.') : null);
}

function openInvoice(j) {
  const c = store.client(j.client_id);
  const pay = store.settings || {};
  const doc = renderInvoice(j, c, pay);
  const actions = h('button.btn.small.lime', { onclick: () => printDoc(doc) }, '🖨 Print / Save PDF');
  sheet(`Invoice ${job.invoiceLabel(j)}`, h('div', {},
    h('div.paper-wrap', {}, doc),
    c ? h('div.send-row', {}, h('strong', {}, `Send to ${c.name}`),
      contactButtons(c.phone, c.email, { subject: `Invoice ${job.invoiceLabel(j)} from ${Business.name}`, body: invoiceText(j, c, pay) })) : null,
    h('p.fine', {}, 'Print → "Save as PDF" makes the PDF to attach to an email.')), { wide: true, actions });
}

function invoiceText(raw, c, pay) {
  const j = job.onPaper(raw);
  const due = job.balanceDue(j) > 0 ? `Balance due: ${money(job.balanceDue(j))}.` : 'Paid in full, thank you!';
  const parts = [];
  if (pay.pay_link) parts.push(`by card at ${pay.pay_link}`);
  if (pay.pay_venmo) parts.push(`Venmo @${pay.pay_venmo}`);
  if (pay.pay_cash_app) parts.push(`Cash App $${pay.pay_cash_app}`);
  if (pay.pay_zelle) parts.push(`Zelle to ${pay.pay_zelle}`);
  const paySentence = job.balanceDue(j) > 0 && parts.length ? ` You can pay ${parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' or ' + parts.at(-1)}.` : '';
  const day = parseDay(j.scheduled_date).toLocaleDateString([], { timeZone: 'America/New_York', month: 'long', day: 'numeric' });
  return `Hi ${request.firstName(c.name)}, here's your invoice ${job.invoiceLabel(j)} from ${Business.name} for ${j.service.toLowerCase()} on ${day}. ${due}${paySentence} Questions? Call or text ${Business.phoneDisplay}. Thanks, ${Business.ownerFirst}`;
}

function printDoc(doc) {
  const frame = h('div.print-only');
  frame.appendChild(doc.cloneNode(true));
  document.body.appendChild(frame);
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); frame.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}

// MARK: clients

function clientsView() {
  const q = clientSearch.trim().toLowerCase();
  const list = q ? store.clients.filter((c) => [c.name, c.phone, c.address, c.town].some((v) => (v || '').toLowerCase().includes(q))) : store.clients;
  const todayS = dayString(new Date());
  return h('div.list', {},
    h('input.search', { type: 'search', placeholder: 'Search clients', value: clientSearch,
      oninput: (e) => { clientSearch = e.target.value; const pos = e.target.selectionStart; render(); const el = root.querySelector('.search'); el?.focus(); el?.setSelectionRange(pos, pos); } }),
    list.length ? list.map((c) => {
      const next = store.jobsFor(c.id).filter((j) => j.status === 'scheduled' && j.scheduled_date >= todayS).at(-1);
      return h('button.row.ncard', { onclick: () => openClient(c) },
        h('span.avatar.small', {}, initials(c.name)),
        h('div.row-main', {}, h('strong', {}, c.name),
          h('span.muted', {}, [c.address, c.town].filter(Boolean).join(', ') || c.phone || ''),
          next ? h('span.muted.small', {}, `Next: ${next.service}, ${fmt.day(parseDay(next.scheduled_date))}`) : null));
    }) : empty('👥', q ? 'No matches' : 'No clients yet', 'Add one in the phone app, or from an estimate request.'));
}

function openClient(c) {
  if (!c) return;
  const jobs = store.jobsFor(c.id);
  const addr = [c.address, c.town].filter(Boolean).join(', ');
  sheet(c.name, h('div.detail', {},
    contactButtons(c.phone, c.email),
    addr ? h('a.btn.small.ghost', { href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`, target: '_blank', rel: 'noopener' }, icon('pin', 16), addr) : null,
    c.notes ? h('div.ncard.pad', {}, h('div.label', {}, 'Notes'), h('p.pre', {}, c.notes)) : null,
    h('div.label', {}, 'Jobs (last 60 days and ahead, plus unpaid)'),
    jobs.length ? jobs.map((j) => h('button.row.ncard', { onclick: () => openJob(j) },
      h('div.row-main', {}, h('strong', {}, j.service), h('span.muted', {}, fmt.day(parseDay(j.scheduled_date)), ' · ', j.status)),
      h('div.row-end', {}, job.total(j) > 0 ? money(job.total(j)) : '', j.status === 'done' ? h('span.chip.small' + (j.paid_at ? '.lime' : '.warn'), {}, job.payLabel(j)) : null)))
      : h('p.muted', {}, 'No jobs in this window.')), { wide: true });
}

// MARK: reviews

function reviewsView() {
  const pending = store.reviews.filter((r) => !r.approved), shown = store.reviews.filter((r) => r.approved);
  const card = (r) => h('div.ncard.pad.review', {},
    h('div.row-title', {}, h('strong', {}, r.name, r.town ? ` · ${r.town}` : ''), h('span.stars', {}, '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating))),
    h('p.pre', {}, r.body), h('div.muted.small', {}, fmt.stamp(r.created_at)),
    h('div.row-buttons', {}, r.approved
      ? h('button.btn.small.ghost', { onclick: () => act(() => store.setReviewApproved(r, false), 'Hidden from Home.') }, 'Hide from Home')
      : h('button.btn.small.lime', { onclick: () => act(() => store.setReviewApproved(r, true), 'Approved: it shows on Home.') }, '✓ Approve')));
  return h('div.list', {},
    h('h3.group', {}, `Waiting for you (${pending.length})`),
    pending.length ? pending.map(card) : h('p.muted.small', {}, 'No new reviews.'),
    h('h3.group', {}, `On the Home page (${shown.length})`),
    shown.length ? shown.map(card) : h('p.muted.small', {}, 'None approved yet.'));
}

// MARK: messages

/// Jay's reminder about his password as it is now (Messages.isCurrentNotice): the newest notice, not closed, sent inside
/// the month before the expiry from the account check (counted in UTC, as the server sends them). Earlier ones are
/// out of date.
function currentNotices(me) {
  const mine = store.messages.filter((m) => m.kind === 'notice' && m.employee_id === me); // newest first
  const expires = auth.passwordStatus?.expires_at ? new Date(auth.passwordStatus.expires_at) : null;
  const newest = mine[0];
  if (!newest || newest.resolved_at || !expires || isNaN(expires)) return [];
  const sent = new Date(newest.created_at);
  return !isNaN(sent) && sent >= monthBeforeUTC(expires) && sent < expires ? [newest] : [];
}

/// The same moment one calendar month earlier in UTC, the day clamped to that month's length (Calendar.date(byAdding:)).
function monthBeforeUTC(d) {
  const y = d.getUTCFullYear(), m = d.getUTCMonth() - 1;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), lastDay), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds()));
}

function openMessages() {
  const me = myUserId();
  const body = h('div.messages');
  const paint = () => {
    const crewIds = store.crew.map((c) => c.user_id), adminIds = store.admins.map((a) => a.user_id);
    const lastOf = (id) => store.messages.find((m) => m.employee_id === id);
    // photoId: whose photo the row shows (IT's own conversation with Jay is keyed by IT's id but shows Jay).
    const convo = (id, name, isIT, photoId = id) => {
      const last = lastOf(id);
      // Jay: replies he hasn't read. IT (its own conversation with Jay): Jay's messages it hasn't read (unreadForAdmin).
      const unread = store.messages.filter((m) => m.employee_id === id && m.from_owner === auth.isAdmin && !m.read_at).length;
      return h('button.row.ncard', { onclick: () => openThread(id, name, isIT) },
        avatarEl(photoId, name, true),
        h('div.row-main', {}, h('strong', {}, name, isIT ? ' (IT)' : ''), h('span.muted.small', {}, last ? `${last.from_owner ? 'Jay: ' : ''}${last.body}`.slice(0, 90) : 'No messages yet')),
        unread ? h('span.badge.inline', {}, String(unread)) : (last ? h('span.muted.small', {}, fmt.ago(last.created_at)) : null));
    };
    if (auth.isAdmin) {
      mount(body, h('h3.group', {}, 'Jay Carter'), convo(me, Business.owner, false, store.ownerId),
        h('p.fine', {}, 'Your conversation with Jay. Crew conversations are Jay\'s.'));
      return;
    }
    const notices = currentNotices(me);
    mount(body,
      h('div.row-buttons', {},
        store.crew.length ? h('button.btn.lime', { onclick: () => compose(false) }, '✎ Message the Crew') : null,
        store.admins.length ? h('button.btn.ghost', { onclick: () => compose(true) }, '✎ Message IT') : null),
      h('h3.group', {}, 'Crew'),
      crewIds.length ? store.crew.map((c) => convo(c.user_id, c.name, false)) : h('p.muted.small', {}, 'No crew yet (Settings → Crew in the phone app).'),
      adminIds.length ? [h('h3.group', {}, 'IT'), store.admins.map((a) => convo(a.user_id, a.name, true))] : null,
      notices.length ? [h('h3.group', {}, 'Notices'), notices.map((n) => h('div.ncard.pad', {}, h('p', {}, n.body), h('span.muted.small', {}, fmt.stamp(n.created_at))))] : null);
  };
  paint();
  const s = sheet('Messages', body, { wide: true });
  // Jay's reminders are read once he opens Messages (earlier ones too, though only the current one shows).
  store.loadMessages().then(() => (auth.isAdmin ? null : store.markNoticesRead(me))).then(paint);

  function openThread(id, name, isIT) {
    const thread = store.messages.filter((m) => m.employee_id === id).slice().reverse();
    const mineIsOwner = !auth.isAdmin;
    // The receipt goes under the last real message (not a notice or a password reset request), as in the app.
    const lastMine = [...thread].reverse().find((m) => m.from_owner === mineIsOwner && m.kind !== 'notice' && m.kind !== 'reset');
    const input = h('textarea', { rows: 2, placeholder: `Message ${name}`, maxlength: 2000 });
    const sendBtn = h('button.btn.lime', { onclick: async () => {
      if (!input.value.trim()) return;
      sendBtn.disabled = true;
      try {
        if (auth.isAdmin) await store.sendTeam(null, input.value);
        else if (isIT) await store.sendTeam([id], input.value);
        else await store.sendCrew([id], input.value);
        t.close(); toast('Sent.'); openThread(id, name, isIT);
      } catch (e) { toast(e.message, 'error'); sendBtn.disabled = false; }
    } }, 'Send');
    const t = sheet(name + (isIT ? ' (IT)' : ''), h('div.thread', {},
      thread.length ? thread.map((m) => h('div.bubble' + (m.from_owner === mineIsOwner ? '.mine' : ''), {},
        m.kind === 'reset' ? h('strong', {}, m.resolved_at ? 'Password reset request (closed) · ' : 'Password reset request · ') : null,
        h('span.pre', {}, m.body), h('small', {}, fmt.stamp(m.created_at)))) : h('p.muted', {}, 'No messages yet.'),
      lastMine ? h('p.muted.small.right', {}, lastMine.read_at ? `Read ${fmt.stamp(lastMine.read_at)}` : 'Sent') : null,
      h('div.compose', {}, input, sendBtn),
      thread.some((m) => m.kind === 'reset' && !m.resolved_at) ? h('p.fine', {}, 'Password resets are done in the phone app (Settings → Crew / IT & Admins).') : null), { wide: true, onClose: paint });
    // Only what this sheet shows: a message that arrives after the list was loaded stays unread.
    store.markRead(id, thread.filter((m) => m.from_owner !== mineIsOwner && !m.read_at).map((m) => m.id));
  }

  function compose(toIT) {
    const people = toIT ? store.admins : store.crew;
    const checks = people.map((p) => h('label.check', {}, h('input', { type: 'checkbox', value: p.user_id, checked: true }), ' ', p.name));
    const input = h('textarea', { rows: 4, maxlength: 2000, placeholder: toIT ? 'Message to IT' : 'Message to the crew' });
    const btn = h('button.btn.lime.full', { onclick: async () => {
      const ids = checks.map((c) => c.querySelector('input')).filter((i) => i.checked).map((i) => i.value);
      if (!ids.length || !input.value.trim()) { toast('Pick someone and type a message.'); return; }
      btn.disabled = true;
      try {
        const all = ids.length === people.length ? null : ids;
        if (toIT) await store.sendTeam(all, input.value); else await store.sendCrew(all, input.value);
        c.close(); toast('Sent.'); paint();
      } catch (e) { toast(e.message, 'error'); btn.disabled = false; }
    } }, 'Send');
    const c = sheet(toIT ? 'Message IT' : 'Message the Crew', h('div.form', {}, h('div.label', {}, 'To'), checks, input, btn));
  }
}

// MARK: settings

function openSettings() {
  const body = h('div.settings');
  let lookPart, lookSeen;
  const look = () => { lookSeen = JSON.stringify(homeLook.choice); return (lookPart = customerLookSection(paint)); };
  const paint = () => mount(body,
    computerSection(paint),
    appearanceSection(paint),
    look(),
    payingSection(),
    serverSection(),
    h('section', {}, h('h3.group', {}, 'Sign-in'),
      h('div.ncard.pad', {}, h('p', {}, 'Signed in as ', h('strong', {}, myEmail()), auth.isAdmin ? ' (IT)' : ' (Owner)'),
        auth.passwordStatus?.expires_at ? h('p.muted.small', {}, 'Your password expires ', fmt.long(new Date(auth.passwordStatus.expires_at))) : null,
        h('button.btn.danger.small', { onclick: () => { s.close(); signOut(); } }, 'Sign Out'),
        h('p.fine', {}, 'Change Password, Face ID, Crew, IT & Admins, Demo sign-ins and message presets are in the phone app.'))),
    h('p.credits', {}, `CGH Landscape for Windows ${APP_VERSION}. Made for ${Business.owner} by David Nicolas.`));
  paint();
  // The look was changed on the phone or another computer while Settings is open: show it (after a preview closes).
  const unsubscribe = onLookChange(() => {
    if (!homeLook.preview && JSON.stringify(homeLook.choice) !== lookSeen) lookPart.replaceWith(look());
  });
  const s = sheet('Settings', body, { wide: true, onClose: unsubscribe });
}

function computerSection(paint) {
  return h('section', {}, h('h3.group', {}, 'This computer'),
    h('div.ncard.pad', {},
      h('label.toggle-row', {}, h('span', {}, h('strong', {}, 'View only'), h('br'), h('small.muted', {}, 'On: nothing is saved to the account from this computer (looking is always fine). Turn off to approve reviews, change request status, mark jobs done, send messages and apply the Customer Look.')),
        h('input', { type: 'checkbox', role: 'switch', checked: viewOnly.on, onchange: (e) => { viewOnly.set(e.target.checked); paint(); } })),
      notifyRow(),
      installRow()));
}

/// Notifications on this computer: Jay's (or IT's) alerts — new requests, reviews, job done, crew/IT replies — as
/// Windows notifications (Web Push, owner audience). A setting of this computer, so View only doesn't hold it back.
function notifyRow() {
  const sw = h('input', { type: 'checkbox', role: 'switch', disabled: true });
  const note = h('p.fine', { role: 'status' });
  const test = h('button.btn.small.ghost', { hidden: true, onclick: async () => {
    test.disabled = true;
    try { await pushTest(); note.textContent = 'Sent: a test notification should show in a moment.'; } catch (e) { note.textContent = e.message; }
    test.disabled = false;
  } }, 'Send a Test');
  const show = async () => {
    const st = await pushState('owner');
    sw.checked = st === 'on'; sw.disabled = st === 'unsupported'; test.hidden = st !== 'on';
    if (st === 'unsupported') note.textContent = "This browser can't show notifications.";
    else if (st === 'blocked') note.textContent = 'Notifications are blocked for this site: allow them in the browser\'s site settings (the icon left of the address), then turn this on.';
  };
  sw.addEventListener('change', async () => {
    const want = sw.checked; sw.disabled = true; note.textContent = '';
    try { if (want) await pushOn('owner'); else await pushOff('owner'); note.textContent = want ? 'On: new requests, reviews, finished jobs and replies show here.' : 'Off for this computer.'; }
    catch (e) { note.textContent = e.message; }
    show();
  });
  show();
  return h('div', {}, h('label.toggle-row', {}, h('span', {}, h('strong', {}, 'Notifications on this computer'), h('br'),
    h('small.muted', {}, 'New requests, reviews, finished jobs and crew/IT replies, like on your phone.')), sw), note, test);
}

function installRow() {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: window-controls-overlay)').matches;
  if (standalone) return h('p.muted.small', {}, '✓ Installed as an app on this computer.');
  const prompt = window.cghInstallPrompt;
  return h('div', {}, h('p.small', {}, 'Install CGH as an app: its own window, a desktop and Start menu icon.'),
    prompt ? h('button.btn.lime.small', { onclick: async () => { prompt.prompt(); await prompt.userChoice; window.cghInstallPrompt = null; } }, '⬇ Install App')
      : h('p.muted.small', {}, 'In Edge or Chrome: the Install icon at the right end of the address bar, or menu ⋯ → Apps → Install this site as an app.'));
}

function appearanceSection(paint) {
  const t = ownerLook.theme, fam = OWNER_THEMES[t].layout;
  const set = async (patch) => { await ownerLook.set(patch); rerender(); paint(); };
  const match = ownerLook.followsLook;
  return h('section', {}, h('h3.group', {}, 'Appearance'),
    h('div.ncard.pad', {},
      h('div.label', {}, 'Theme'),
      h('div.choice-row', {}, FAMILIES.map((f) => h('button.choice' + (fam === f ? '.on' : ''), {
        onclick: () => set({ theme: match ? matching(f, true) : variant(f, isAlternate(t)) }) },
        h('strong', {}, OWNER_THEMES[f].name), h('small', {}, OWNER_THEMES[f].blurb)))),
      !match ? h('div.choice-row', {}, [false, true].map((alt) => h('button.choice' + (isAlternate(t) === alt ? '.on' : ''), {
        onclick: () => set({ theme: variant(fam, alt) }) }, h('strong', {}, alt ? 'Alternate' : 'Original'), h('small', {}, OWNER_THEMES[variant(fam, alt)].name)))) : null,
      h('div.label', {}, 'Light or dark'),
      h('div.choice-row', {}, [[null, 'Theme\'s own'], ['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) =>
        h('button.choice.small' + (ownerLook.appearance === v ? '.on' : ''), { onclick: () => set({ appearance: v }) }, l))),
      h('label.toggle-row', {}, h('span', {}, h('strong', {}, 'Match Customer Look'), h('br'),
        h('small.muted', {}, 'Your pages in the colours of the look customers see now. The top bar takes the look\'s colour only with Customer Look\'s "Top banner follows the look" on.')),
        // Off goes back to the Original/Alternate picked before (LookMatch's beforeLook in the app).
        h('input', { type: 'checkbox', role: 'switch', checked: match, onchange: (e) => {
          if (e.target.checked) { localStorage.setItem('cgh.beforeLook', t); set({ theme: matching(fam, true) }); }
          else { const b = localStorage.getItem('cgh.beforeLook'); set({ theme: b && OWNER_THEMES[b]?.layout === fam && !['G', 'H', 'I'].includes(b) ? b : fam }); }
        } })),
      ownerLook.lastSyncNote ? h('p.fine', {}, ownerLook.lastSyncNote) : null));
}

/// Automatic: the season whose options are open (null: the one on now; '': none).
let openSeason = null;
function customerLookSection(paint) {
  const live = homeLook.choice;
  // lookDraft: what was picked here (mine) and what customers saw then (base), so only what was changed here is sent.
  const d = lookDraft ? mergeLook(lookDraft.mine, lookDraft.base, live) : { ...live };
  const changed = JSON.stringify(d) !== JSON.stringify(live);
  const setD = (patch) => { lookDraft = { mine: { ...d, ...patch }, base: live }; paint(); };
  const eff = effectiveLook(d);
  return h('section', {}, h('h3.group', {}, 'Customer Look'),
    h('div.ncard.pad', {},
      h('p.small.muted', {}, 'What customers see on Home, Services, Free Estimate and FAQ — in the phone app and here. Colours and seasonal art only; the layout never changes.'),
      h('label.toggle-row', {}, h('span', {}, h('strong', {}, 'Automatic'), h('br'), h('small.muted', {}, AUTOMATIC_RULES)),
        h('input', { type: 'checkbox', role: 'switch', checked: d.automatic, onchange: (e) => setD({ automatic: e.target.checked }) })),
      d.automatic ? h('div.seasons', {}, h('p.small.muted', {}, 'Click a season or holiday to pick its colours ahead of time, or turn a holiday off. Each one comes on by itself on its dates.'),
        ...lookYear().map(({ look: k, dates }) => {
          const off = (d.off || []).includes(k), alt = lookAlternate(d, k), p = palette(k, alt), l = HOME_LOOKS[k], shown = openSeason === k || (openSeason === null && k === eff);
          return h('div.season', {},
            h('button.season-head', { 'aria-expanded': String(shown), onclick: () => { openSeason = shown ? '' : k; paint(); } },
              h('span.season-swatch.mini', { style: { background: p.dark, opacity: off ? '0.35' : '1' } }, h('i', { style: { background: p.accent } })),
              h('span', {}, h('strong', {}, l.icon, ' ', l.name), h('small.muted', {}, `${k === eff ? 'On now · ' : ''}${dates} · ${off ? 'Off' : alt ? 'Alternate' : 'Original'}`)),
              effectiveLook(live) === k ? h('span.live', {}, 'LIVE') : null, h('span', { 'aria-hidden': 'true' }, shown ? '▴' : '▾')),
            shown && isHoliday(k) ? h('label.toggle-row', {}, h('span', {}, `Use ${l.name}`),
              h('input', { type: 'checkbox', role: 'switch', checked: !off, onchange: (e) => {
                openSeason = k; // Its row stays open: turning off the one on now makes another season the one on now.
                setD({ off: SEASONS.filter((x) => (x === k ? !e.target.checked : (d.off || []).includes(x))) });
              } })) : null,
            shown && !off ? h('div.choice-row', {}, [false, true].map((a) => {
              const q = palette(k, a), on = alt === a;
              return h('button.choice' + (on ? '.on' : ''), { 'aria-pressed': String(on), 'aria-label': `${a ? 'Alternate' : 'Original'} colours, ${l.name}`,
                onclick: () => setD({ alternates: SEASONS.filter((x) => (x === k ? a : lookAlternate(d, x))) }) },
                h('span.season-swatch', { style: { background: q.dark } }, h('i', { style: { background: q.accent } })),
                h('strong', {}, (on ? '✓ ' : '') + (a ? 'Alternate' : 'Original')), h('small', {}, l.styles[a ? 1 : 0]));
            })) : null,
            shown && !off ? h('button.link-btn', { onclick: () => previewLook({ ...d, look: k, alternate: alt, automatic: false }) }, `👁 Preview ${l.name}`) : null);
        }))
      : [
      h('div.look-grid', {}, ['everyday', ...SEASONS].map((k) => [k, HOME_LOOKS[k]]).map(([k, l]) => {
        const p = palette(k, d.alternate);
        const isLive = effectiveLook(live) === k && lookAlternate(live) === d.alternate;
        return h('button.look-tile' + (eff === k ? '.on' : ''), { style: { background: p.dark, color: '#fff', borderColor: eff === k ? p.accent : 'transparent' },
          onclick: () => setD({ look: k }) },
          h('span.swatch', { style: { background: p.accent } }), h('strong', {}, l.icon, ' ', l.name),
          isLive ? h('span.live', {}, 'LIVE') : null);
      })),
      h('div.choice-row', {}, [false, true].map((alt) => h('button.choice' + (d.alternate === alt ? '.on' : ''), { onclick: () => setD({ alternate: alt }) },
        h('strong', {}, alt ? 'Alternate' : 'Original'), h('small', {}, HOME_LOOKS[eff].styles[alt ? 1 : 0]))))],
      h('label.toggle-row', {}, h('span', {}, h('strong', {}, 'Top banner follows the look')),
        h('input', { type: 'checkbox', role: 'switch', checked: !!d.banner, onchange: (e) => setD({ banner: e.target.checked }) })),
      h('div.row-buttons', {},
        d.automatic ? null : h('button.btn.ghost', { onclick: () => previewLook(d) }, `👁 Preview ${HOME_LOOKS[eff].name}`),
        changed ? h('button.btn.ghost', { onclick: () => { lookDraft = null; paint(); } }, 'Discard Changes') : null,
        h('button.btn.lime', { disabled: !changed, onclick: async () => {
          try {
            await api.rpcWrite('set_home_look', { p_look: d.look, p_alternate: d.alternate, p_automatic: d.automatic, p_banner: !!d.banner, p_alternates: d.alternates || [], p_off: d.off || [] });
            lookDraft = null; homeLook.set(d); toast(d.automatic ? 'Saved. Each one comes on by itself.' : 'Customers see the new look now.'); rerender(); paint();
          } catch (e) { toast(e.message, 'error'); }
        } }, 'Apply for Customers')),
      changed ? h('p.fine', {}, 'Not applied yet: customers still see ', HOME_LOOKS[effectiveLook(live)].name, lookAlternate(live) ? ' (Alternate)' : '', '.') : null));
}

function previewLook(choice) {
  homeLook.setPreview(choice);
  const frame = h('div.preview-frame');
  const tabs = ['home', 'services', 'estimate', 'faq'];
  let cur = 'home';
  const bar = h('nav.segments.small', {});
  const show = async () => {
    const m = await import('./customer.js');
    const page = { home: () => m.homePage(), services: () => m.servicesPage(), estimate: () => m.estimatePage(new URLSearchParams()), faq: () => m.faqPage() }[cur]();
    const wrap = h('div.customer.preview', {}, page);
    const { applyCustomerPalette } = await import('./looks.js');
    applyCustomerPalette(wrap, homeLook.palette, homeLook.banner);
    mount(frame, h('div.preview-banner', { style: { background: homeLook.banner ? homeLook.palette.dark : '#16243F' } }, h('img', { src: 'icons/logo.png', alt: 'CGH' })), wrap);
    // Links inside the preview go nowhere (it's a picture of the pages, not the real ones).
    frame.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
    mount(bar, tabs.map((t) => h('button', { class: t === cur ? 'on' : '', onclick: () => { cur = t; show(); } }, ({ home: 'Home', services: 'Services', estimate: 'Estimate', faq: 'FAQ' })[t])));
  };
  show();
  sheet(`Preview: ${HOME_LOOKS[effectiveLook(choice)].name}`, h('div', {}, bar, frame, h('p.fine', {}, 'Nothing here is sent: forms refuse while previewing.')),
    { wide: true, onClose: () => homeLook.setPreview(null) });
}

function payingSection() {
  const p = store.settings;
  if (auth.isAdmin || !p) return null;
  const rows = [['Card link', p.pay_link], ['Venmo', p.pay_venmo && '@' + p.pay_venmo], ['Cash App', p.pay_cash_app && '$' + p.pay_cash_app], ['Zelle', p.pay_zelle]];
  return h('section', {}, h('h3.group', {}, 'Getting paid'),
    h('div.ncard.pad', {}, rows.map(([k, v]) => h('div.kv', {}, h('span.muted', {}, k), h('span', {}, v || '—'))),
      h('p.fine', {}, 'Printed on invoices with a balance. Change these in the phone app (Settings → Getting paid).')));
}

function serverSection() {
  const line = h('p', {}, h('span.server-dot'), ' Checking…');
  const check = async () => {
    const problem = await pub.serverProblem();
    mount(line, h('span.server-dot' + (problem ? '.down' : '.up')), problem ? ` ${problem}` : ' Server is up.');
  };
  check();
  return h('section', {}, h('h3.group', {}, 'Server'), h('div.ncard.pad', {}, line, h('button.btn.small.ghost', { onclick: check }, 'Check Now')));
}
