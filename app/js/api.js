// Talks to the CGH Supabase project over REST, Auth, Storage and RPC, like App/Backend.swift (no SDK).
// The session is kept in this browser's localStorage (the installed app's own storage), so Jay stays signed in.

import { BACKEND } from './config.js';

const SESSION_KEY = 'cgh.session';
const VIEW_ONLY_KEY = 'cgh.viewOnly';
const PAGE_KEY = 'cgh.pendingSignInPage';

export class BackendError extends Error {
  constructor(message, status = 0, lockedUntil = null) { super(message); this.status = status; this.lockedUntil = lockedUntil; }
}

const listeners = new Set();
// The password-expiry timer (watchPasswordExpiry). setTimeout holds at most 2^31 - 1 ms (HTML timers), so a later
// expiry is waited for in steps.
const MAX_TIMER_MS = 2 ** 31 - 1;
let expiryTimer = null, expiryWatched = null;
export function onAuthChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() {
  watchPasswordExpiry();
  for (const fn of listeners) { try { fn(); } catch (e) { console.error(e); } }
}

export const auth = {
  session: readSession(),
  /// signedOut | checking | owner | employee | notOwner | offline | passwordExpired
  state: 'signedOut',
  isAdmin: false,
  isDemoLogin: false,
  employeeName: null,
  offlineMessage: null,
  passwordStatus: null,
  signOutNote: null,
  epoch: 0,
};
if (auth.session) auth.state = 'checking';

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}
function storeSession(s) {
  auth.session = s;
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s)); else localStorage.removeItem(SESSION_KEY);
}

/// Several windows of the app (the installed window plus a browser tab) share one localStorage and one refresh-token
/// family. A session another window renewed for the same account is newer than this window's copy: use it, so this
/// window never sends a refresh token the server already replaced (that revokes the whole family).
function adoptStoredSession() {
  const stored = readSession();
  const cur = auth.session;
  if (!cur || !stored || stored.refresh_token === cur.refresh_token) return;
  if (stored.user?.id && stored.user.id === cur.user?.id) auth.session = stored;
}

// Another window renewed, signed in or signed out: follow it (the storage event only reaches the other windows).
window.addEventListener('storage', (e) => {
  if (e.storageArea !== localStorage || (e.key !== SESSION_KEY && e.key !== null)) return;
  const stored = readSession();
  const cur = auth.session;
  if (!stored) {
    if (!cur) return;
    // Signed out in another window (the server session is the same one, so it is gone here too).
    auth.epoch++;
    auth.session = null;
    Object.assign(auth, { state: 'signedOut', isAdmin: false, isDemoLogin: false, employeeName: null, passwordStatus: null,
      signOutNote: 'Signed out in another CGH window.' });
    emit();
    return;
  }
  if (cur && stored.user?.id && stored.user.id === cur.user?.id) { auth.session = stored; return; }
  // Signed in (or as another account) in another window: this window checks that account, as its next start would.
  auth.epoch++;
  auth.session = stored;
  Object.assign(auth, { isAdmin: false, isDemoLogin: false, employeeName: null, passwordStatus: null, signOutNote: null });
  checkOwner();
});

/// One refresh at a time across all windows (supabase-js does the same with navigator.locks).
function withRefreshLock(fn) {
  return navigator.locks?.request ? navigator.locks.request('cgh.session.refresh', fn) : fn();
}

/// View only (on by default): nothing the web app does writes to the account until Jay turns it off in Settings.
/// Reading is always allowed. Signing in/out and Forgot password aren't account data and always work.
export const viewOnly = {
  get on() { return localStorage.getItem(VIEW_ONLY_KEY) !== 'off'; },
  set(on) { localStorage.setItem(VIEW_ONLY_KEY, on ? 'on' : 'off'); emit(); },
};
export function guardWrite() {
  if (viewOnly.on) throw new BackendError('View only is on: nothing is saved to the account. Turn it off in Settings → This computer to make changes.', 0);
}

function errorMessage(body, code) {
  if (body && typeof body === 'object') {
    for (const k of ['msg', 'message', 'error_description', 'error']) if (typeof body[k] === 'string' && body[k]) return body[k];
  }
  return `The server answered ${code}.`;
}

/// One request, as the given access token (null: anonymous).
async function request(method, path, { body, headers = {}, bearer = null, raw = false } = {}) {
  const h = { apikey: BACKEND.key, ...headers };
  if (bearer) h.Authorization = `Bearer ${bearer}`;
  let payload = body;
  if (body !== undefined && body !== null && !(body instanceof Blob) && !(body instanceof ArrayBuffer) && typeof body !== 'string') {
    payload = JSON.stringify(body);
    if (!h['Content-Type']) h['Content-Type'] = 'application/json';
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  let res;
  try {
    res = await fetch(BACKEND.url + '/' + path, { method, headers: h, body: payload, signal: ctrl.signal });
  } catch (e) {
    throw new BackendError(navigator.onLine === false ? 'This computer is offline. Check the internet connection.'
      : (e.name === 'AbortError' ? "The server didn't answer in time." : "Can't reach the server."), 0);
  } finally { clearTimeout(timer); }
  const text = await res.text();
  let data = null;
  if (text) { try { data = JSON.parse(text); } catch { data = text; } }
  if (!res.ok) throw new BackendError(errorMessage(data, res.status), res.status, data?.locked_until ? new Date(data.locked_until) : null);
  return raw ? text : data;
}

async function refreshed(refreshToken) {
  return request('POST', 'auth/v1/token?grant_type=refresh_token', { body: { refresh_token: refreshToken } });
}

let refreshing = null;
async function refreshIfNeeded() {
  adoptStoredSession();
  const s0 = auth.session;
  if (!s0 || !s0.expires_at || Date.now() / 1000 <= s0.expires_at - 60) return;
  if (refreshing) return refreshing;
  const epoch = auth.epoch;
  refreshing = withRefreshLock(async () => {
    // Another window may have renewed it while this one waited for the lock.
    adoptStoredSession();
    if (epoch !== auth.epoch) throw new BackendError('Signed out.');
    const s = auth.session;
    if (!s) throw new BackendError('Signed out.');
    if (s.expires_at && Date.now() / 1000 <= s.expires_at - 60) return;
    try {
      const fresh = await refreshed(s.refresh_token);
      if (epoch !== auth.epoch) throw new BackendError('Signed out.');
      if (auth.session?.refresh_token !== s.refresh_token) return;
      storeSession(fresh);
    } catch (e) {
      // Another window renewed meanwhile (a browser without navigator.locks): its session is the live one.
      adoptStoredSession();
      if (epoch === auth.epoch && auth.session && auth.session.refresh_token !== s.refresh_token) return;
      // 400/401/403: the server refused the refresh token. 429/5xx/offline aren't a verdict on the sign-in.
      if ([400, 401, 403].includes(e.status) && epoch === auth.epoch) {
        await signOut({ note: 'Signed out: your sign-in ran out. Sign in again.' });
        throw new BackendError('Signed out: ' + e.message, e.status);
      }
      throw e;
    }
  }).finally(() => { refreshing = null; });
  return refreshing;
}

async function send(method, path, opts = {}, authed = true) {
  if (authed) await refreshIfNeeded();
  return request(method, path, { ...opts, bearer: authed ? auth.session?.access_token : null });
}

// MARK: data helpers (owner side)

export const api = {
  select: (table, query) => send('GET', `rest/v1/${table}?${query}`),
  rpc: (name, args = {}) => send('POST', `rest/v1/rpc/${name}`, { body: args }),
  /// Writes: refused while View only is on.
  /// The changed row comes back (select=id), so a row that's gone (deleted on another device) or that the row rules
  /// hide fails here instead of reporting "saved". Every caller (requests, jobs, reviews: owner and IT) can read the
  /// row it changes; a future caller that can't passes { expectRow: false }.
  async update(table, id, patch, { expectRow = true } = {}) {
    guardWrite();
    if (!expectRow) return send('PATCH', `rest/v1/${table}?id=eq.${id}`, { body: patch, headers: { Prefer: 'return=minimal' } });
    const rows = await send('PATCH', `rest/v1/${table}?id=eq.${id}&select=id`, { body: patch, headers: { Prefer: 'return=representation' } });
    if (!Array.isArray(rows) || rows.length === 0) throw new BackendError('That item is gone (deleted, maybe on another device). Refresh and try again.', 404);
    return rows;
  },
  async patchWhere(table, filter, patch) {
    guardWrite();
    return send('PATCH', `rest/v1/${table}?${filter}`, { body: patch, headers: { Prefer: 'return=minimal' } });
  },
  async rpcWrite(name, args = {}) { guardWrite(); return send('POST', `rest/v1/rpc/${name}`, { body: args }); },

  /// A short-lived link to a private yard photo (owner only).
  async signedPhotoURL(path) {
    const r = await send('POST', `storage/v1/object/sign/${BACKEND.photoBucket}/${path}`, { body: { expiresIn: 3600 } });
    return BACKEND.url + '/storage/v1' + r.signedURL;
  },
  async signAvatars(names) {
    if (!names.length) return {};
    const items = await send('POST', 'storage/v1/object/sign/avatars', { body: { paths: names, expiresIn: 3600 } });
    const out = {};
    for (const i of items || []) if (i.path && i.signedURL) out[i.path] = BACKEND.url + '/storage/v1' + i.signedURL;
    return out;
  },
  listAvatars: () => send('POST', 'storage/v1/object/list/avatars', { body: { prefix: '', limit: 500 } }),
};

// MARK: customer side (no sign-in)

/// Storage's "already exists": 409, or (older Storage) a 400 whose body says Duplicate.
function isDuplicate(e) {
  return e?.status === 409 || (e?.status === 400 && /duplicate|already exists/i.test(e.message || ''));
}

export const pub = {
  homeLook: async () => (await request('GET', 'rest/v1/home_look?select=look,alternate,automatic,banner,alternates,off&limit=1'))?.[0] || null,
  reviews: () => request('GET', 'rest/v1/reviews?approved=eq.true&select=name,town,rating,body&order=created_at.desc&limit=20'),
  announcements: () => request('POST', 'rest/v1/rpc/recent_announcements', { body: {} }),
  /// Uploads the photos into requests/<id>/ and then sends the request (the order the database checks). `id` is one
  /// per submission, kept across retries (customer.js): a photo already uploaded by an earlier try (duplicate / 409)
  /// counts as uploaded, and a 409 on the insert means the earlier try's request already went in.
  async sendEstimate(form, photos, id = crypto.randomUUID()) {
    const paths = [];
    for (let i = 0; i < photos.length; i++) {
      const path = `requests/${id}/${i + 1}.jpg`;
      try {
        await request('POST', `storage/v1/object/${BACKEND.photoBucket}/${path}`, { body: photos[i], headers: { 'Content-Type': 'image/jpeg' } });
      } catch (e) {
        if (!isDuplicate(e)) throw e;
      }
      paths.push(path);
    }
    const row = {
      id, name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || null,
      service: form.service, town: form.town, message: form.message.trim() || null,
      heard_about: form.heardAbout || null, photos: paths,
      source: 'website', // Jay sees a WEBSITE badge and "New estimate request (website)" in the push
    };
    try {
      await request('POST', 'rest/v1/estimate_requests', { body: row, headers: { Prefer: 'return=minimal' } });
    } catch (e) {
      if (e.status !== 409) throw e;
    }
  },
  sendReview: (r) => request('POST', 'rest/v1/reviews', { body: r, headers: { Prefer: 'return=minimal' } }),
  /// Settings → Server: two small signed-out reads. null = fine, else why not.
  async serverProblem() {
    try {
      await request('GET', 'auth/v1/health');
      await request('GET', 'rest/v1/home_look?select=look&limit=1');
      return null;
    } catch (e) {
      if (e.status >= 500) return `The server is down (error ${e.status}).`;
      if (e.status) return `The server answered with an error (${e.status}).`;
      return e.message;
    }
  },
};

// MARK: sign-in

export const ROLE_TITLES = { owner: 'Owner', admin: 'IT / Admin', employee: 'Employee' };

export async function signIn(email, password, page) {
  // Through the sign-in function (as the phone app): it counts wrong passwords and locks the email out for a while after 5.
  const s = await request('POST', 'functions/v1/sign-in', { body: { email: email.trim().toLowerCase(), password } });
  auth.epoch++;
  storeSession(s);
  auth.signOutNote = null;
  localStorage.setItem(PAGE_KEY, page || '');
  await checkOwner(page);
  if (auth.state === 'owner' || auth.state === 'employee') {
    send('POST', 'rest/v1/rpc/close_my_reset_requests', { body: {} }).catch(() => {});
  }
}

export async function requestPasswordReset(email) {
  await request('POST', 'rest/v1/rpc/request_password_reset', { body: { p_email: email.trim().toLowerCase() } });
}

/// Work that must run with the old sign-in's token before it's logged out (push.js: take this browser's owner Web Push
/// sign-up off the server, like the phone app's Backend.signOut → unregister_device). Best effort; never blocks sign-out.
const signOutHooks = [];
export function onSignOut(fn) { signOutHooks.push(fn); }

export async function signOut({ note = null } = {}) {
  const old = auth.session;
  auth.epoch++;
  storeSession(null);
  Object.assign(auth, { state: 'signedOut', isAdmin: false, isDemoLogin: false, employeeName: null, passwordStatus: null });
  auth.signOutNote = note;
  localStorage.removeItem(PAGE_KEY);
  emit();
  if (!old) return;
  let s = old;
  if (s.expires_at && Date.now() / 1000 > s.expires_at - 60) {
    try { s = await refreshed(s.refresh_token); } catch { return; }
  }
  for (const fn of signOutHooks) { try { await fn(s.access_token); } catch { /* best effort */ } }
  // scope=local: only this computer's session (global would sign out his phone too).
  try { await request('POST', 'auth/v1/logout?scope=local', { bearer: s.access_token }); } catch { /* best effort */ }
}

let runningCheck = null;
/// Which kind of account this is: my_password_status, am_i_owner, am_i_admin, am_i_review, am_i_employee
/// (the same order and page rule as Backend.checkOwner).
export async function checkOwner(page) {
  page = page ?? (localStorage.getItem(PAGE_KEY) || null);
  if (!auth.session) { auth.state = 'signedOut'; emit(); return; }
  if (runningCheck === auth.epoch) return;
  const epoch = auth.epoch;
  runningCheck = epoch;
  auth.state = 'checking';
  emit();
  const wrongPage = async (actual) => {
    if (!page || page === actual) return false;
    await signOut({ note: `This sign-in is for the ${ROLE_TITLES[actual]} page. Tap Switch above and pick ${ROLE_TITLES[actual]}.` });
    return true;
  };
  try {
    const st = (await send('POST', 'rest/v1/rpc/my_password_status', { body: {} }))?.[0] || null;
    if (epoch !== auth.epoch) return;
    auth.passwordStatus = st;
    if (st?.expired) { auth.state = 'passwordExpired'; return; }
    const owner = await send('POST', 'rest/v1/rpc/am_i_owner', { body: {} });
    if (epoch !== auth.epoch) return;
    if (owner === true) {
      const admin = (await send('POST', 'rest/v1/rpc/am_i_admin', { body: {} })) === true;
      if (epoch !== auth.epoch) return;
      if (await wrongPage(admin ? 'admin' : 'owner')) return;
      localStorage.removeItem(PAGE_KEY);
      auth.isAdmin = admin;
      auth.state = 'owner';
      return;
    }
    const demo = (await send('POST', 'rest/v1/rpc/am_i_review', { body: {} })) === true;
    if (epoch !== auth.epoch) return;
    if (demo) {
      if (await wrongPage('admin')) return;
      localStorage.removeItem(PAGE_KEY);
      Object.assign(auth, { isAdmin: true, isDemoLogin: true, state: 'owner' });
      return;
    }
    const name = await send('POST', 'rest/v1/rpc/am_i_employee', { body: {} });
    if (epoch !== auth.epoch) return;
    if (name && await wrongPage('employee')) return;
    localStorage.removeItem(PAGE_KEY);
    if (name) { auth.state = 'employee'; auth.employeeName = name; } else auth.state = 'notOwner';
  } catch (e) {
    if (epoch !== auth.epoch) return;
    if (e.status === 401 || e.status === 403) { await signOut(); return; }
    auth.state = 'offline';
    auth.offlineMessage = e.message;
  } finally {
    if (runningCheck === epoch) runningCheck = null;
    emit();
  }
}

/// The password running out while signed in (Backend.recheckPasswordExpiry): checked at its expiry time and each time
/// the window comes back. Expired: the expired-password page instead of the empty lists the row rules then return.
export async function recheckPasswordExpiry() {
  const signedIn = () => auth.session && (auth.state === 'owner' || auth.state === 'employee');
  if (!signedIn()) return;
  const epoch = auth.epoch;
  let st;
  try { st = (await send('POST', 'rest/v1/rpc/my_password_status', { body: {} }))?.[0] || null; } catch { return; }
  if (!st || epoch !== auth.epoch || !signedIn()) return;
  const old = auth.passwordStatus;
  const changed = old?.expired !== st.expired || old?.expires_at !== st.expires_at || old?.months !== st.months;
  auth.passwordStatus = st;
  if (st.expired) { auth.isAdmin = false; auth.state = 'passwordExpired'; }
  if (changed || st.expired) emit();
}

/// One timer per expiry time while signed in (the app's .task(id: passwordStatus.expiresAt)).
function watchPasswordExpiry() {
  const at = (auth.state === 'owner' || auth.state === 'employee') ? auth.passwordStatus?.expires_at || null : null;
  if (at === expiryWatched) return;
  clearTimeout(expiryTimer); expiryTimer = null;
  expiryWatched = at;
  const when = at ? Date.parse(at) : NaN;
  if (Number.isNaN(when)) return;
  const arm = () => {
    const wait = when - Date.now();
    expiryTimer = setTimeout(() => {
      expiryTimer = null;
      if (expiryWatched !== at) return;
      if (when - Date.now() > 0) arm(); else recheckPasswordExpiry();
    }, Math.min(Math.max(wait, 0), MAX_TIMER_MS));
  };
  arm();
}

/// The signed-in owner's or IT's access token for the live look sync, renewed first if needed.
export async function liveAccessToken() {
  if (auth.state !== 'owner') return null;
  try { await refreshIfNeeded(); } catch { return null; }
  return auth.session?.access_token || null;
}

export function myUserId() { return auth.session?.user?.id || null; }
export function myEmail() { return auth.session?.user?.email || ''; }
