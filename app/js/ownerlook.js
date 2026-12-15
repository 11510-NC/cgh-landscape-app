// The owner side's own look: theme A–F (+ G–I = Match Customer Look) and Appearance, like Settings → Appearance in
// the app. Kept on this computer and synced with Jay's owner_settings row (theme, match_look, appearance); an IT
// admin's stays on this computer only (OwnerPrefs.pull skips admins).

import { auth, myUserId, viewOnly, guardWrite, liveAccessToken } from './api.js';
import { BACKEND } from './config.js';
import { homeLook } from './state.js';
import { applyOwnerColors, resolvedDark, matching, OWNER_THEMES } from './looks.js';

const THEME_KEY = 'cgh.ownerTheme', APPEAR_KEY = 'cgh.ownerAppearance', SYNCED_KEY = 'cgh.ownerLookSynced';
const subs = new Set();
export function onOwnerLook(fn) { subs.add(fn); return () => subs.delete(fn); }
const emit = () => subs.forEach((f) => f());

/// The account's look as last read from owner_settings, per account (OwnerPrefs' `synced`): a read
/// that brings the same row back leaves this computer's look alone (View only keeps a look change here).
function readSynced(id) {
  try { const s = JSON.parse(localStorage.getItem(SYNCED_KEY) || 'null'); return s && s.id === id ? s : null; } catch { return null; }
}
function writeSynced(id, row) {
  localStorage.setItem(SYNCED_KEY, JSON.stringify({ id, theme: row.theme ?? null, match_look: !!row.match_look, appearance: row.appearance ?? null }));
}

/// Insert or update Jay's owner_settings row (Backend.upsert(..., onConflict: "owner_id") in OwnerPrefs): a PATCH
/// would change nothing, and still answer OK, for an account that has no row yet. Refused while View only is on.
async function upsertSettings(row) {
  guardWrite();
  const token = await liveAccessToken();
  if (!token) throw new Error('Not signed in.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  let res;
  try {
    res = await fetch(`${BACKEND.url}/rest/v1/owner_settings?on_conflict=owner_id`, {
      method: 'POST', signal: ctrl.signal, body: JSON.stringify(row),
      headers: { apikey: BACKEND.key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    });
  } catch (e) {
    throw new Error(navigator.onLine === false ? 'This computer is offline.' : (e.name === 'AbortError' ? "The server didn't answer in time." : "Can't reach the server."));
  } finally { clearTimeout(timer); }
  if (!res.ok) {
    let body = null;
    try { body = await res.json(); } catch { /* no JSON */ }
    throw new Error(body?.message || body?.msg || body?.error || `The server answered ${res.status}.`);
  }
}

const media = window.matchMedia('(prefers-color-scheme: dark)');
media.addEventListener('change', () => emit());

export const ownerLook = {
  get theme() { const t = localStorage.getItem(THEME_KEY); return OWNER_THEMES[t] ? t : 'A'; },
  get appearance() { return localStorage.getItem(APPEAR_KEY) || null; },
  get followsLook() { return ['G', 'H', 'I'].includes(this.theme); },
  /// The A–F theme under Match Customer Look.
  get base() {
    const t = this.theme;
    if (!this.followsLook) return t;
    const b = localStorage.getItem('cgh.beforeLook');
    return b && OWNER_THEMES[b] && !['G', 'H', 'I'].includes(b) && OWNER_THEMES[b].layout === OWNER_THEMES[t].layout ? b : matching(t, false);
  },
  get dark() { return resolvedDark(this.theme, this.appearance, media.matches); },
  lastSyncNote: '',

  apply(el) {
    const p = homeLook.customerPalette;
    return applyOwnerColors(el, this.theme, this.dark, p, !!homeLook.choice.banner);
  },

  /// The server's row (owner_settings), merged like OwnerPrefs.pull: what the account changed since the last row read
  /// (all of it the first time on this computer) wins; a part it didn't change keeps this computer's choice. Every
  /// reload reads the row again, so taking it whole would undo a look picked here with View only on.
  fromServer(row) {
    if (!row || auth.isAdmin) return;
    const me = myUserId();
    const last = readSynced(me);
    const themeChanged = !last || last.theme !== (row.theme ?? null) || last.match_look !== !!row.match_look;
    const appearanceChanged = !last || last.appearance !== (row.appearance ?? null);
    writeSynced(me, row);
    if (!themeChanged && !appearanceChanged) return;
    const base = OWNER_THEMES[row.theme] && !['G', 'H', 'I'].includes(row.theme) ? row.theme : null;
    if (themeChanged && base) {
      if (row.match_look) localStorage.setItem('cgh.beforeLook', base);
      localStorage.setItem(THEME_KEY, row.match_look ? matching(base, true) : base);
    }
    if (appearanceChanged) { if (row.appearance) localStorage.setItem(APPEAR_KEY, row.appearance); else localStorage.removeItem(APPEAR_KEY); }
    emit();
  },

  /// A change in Settings: here at once, and on Jay's account unless View only is on.
  async set({ theme, appearance }) {
    if (theme !== undefined) localStorage.setItem(THEME_KEY, theme);
    if (appearance !== undefined) { if (appearance) localStorage.setItem(APPEAR_KEY, appearance); else localStorage.removeItem(APPEAR_KEY); }
    emit();
    if (auth.isAdmin) { this.lastSyncNote = 'IT: your look stays on this computer (Jay\'s account keeps his own).'; return; }
    if (viewOnly.on || auth.isDemoLogin) { this.lastSyncNote = 'View only is on: this look is on this computer only.'; return; }
    // The last row read stays as it was: a reload already out with the old row then leaves this look alone, and the
    // next read (the new row) matches it.
    try {
      await upsertSettings({ theme: this.base, match_look: this.followsLook, appearance: this.appearance });
      this.lastSyncNote = 'Saved to your account (your phone gets it too).';
    } catch (e) { this.lastSyncNote = `Not saved to your account: ${e.message}`; }
    emit();
  },
  emit,
};
