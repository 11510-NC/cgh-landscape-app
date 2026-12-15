// The owner side's own look: theme A–F (+ G–I = Match Customer Look) and Appearance, like Settings → Appearance in
// the app. Kept on this computer and synced with Jay's owner_settings row (theme, match_look, appearance); an IT
// admin's stays on this computer only (OwnerPrefs.pull skips admins).

import { api, auth, myUserId, viewOnly } from './api.js';
import { homeLook } from './state.js';
import { applyOwnerColors, resolvedDark, matching, OWNER_THEMES } from './looks.js';

const THEME_KEY = 'cgh.ownerTheme', APPEAR_KEY = 'cgh.ownerAppearance';
const subs = new Set();
export function onOwnerLook(fn) { subs.add(fn); return () => subs.delete(fn); }
const emit = () => subs.forEach((f) => f());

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

  /// The server's row (owner_settings) wins when the owner side loads.
  fromServer(row) {
    if (!row || auth.isAdmin) return;
    const base = OWNER_THEMES[row.theme] && !['G', 'H', 'I'].includes(row.theme) ? row.theme : null;
    if (base) {
      if (row.match_look) localStorage.setItem('cgh.beforeLook', base);
      localStorage.setItem(THEME_KEY, row.match_look ? matching(base, true) : base);
    }
    if (row.appearance) localStorage.setItem(APPEAR_KEY, row.appearance); else localStorage.removeItem(APPEAR_KEY);
    emit();
  },

  /// A change in Settings: here at once, and on Jay's account unless View only is on.
  async set({ theme, appearance }) {
    if (theme !== undefined) localStorage.setItem(THEME_KEY, theme);
    if (appearance !== undefined) { if (appearance) localStorage.setItem(APPEAR_KEY, appearance); else localStorage.removeItem(APPEAR_KEY); }
    emit();
    if (auth.isAdmin) { this.lastSyncNote = 'IT: your look stays on this computer (Jay\'s account keeps his own).'; return; }
    if (viewOnly.on || auth.isDemoLogin) { this.lastSyncNote = 'View only is on: this look is on this computer only.'; return; }
    try {
      await api.patchWhere('owner_settings', `owner_id=eq.${myUserId()}`,
        { theme: this.base, match_look: this.followsLook, appearance: this.appearance });
      this.lastSyncNote = 'Saved to your account (your phone gets it too).';
    } catch (e) { this.lastSyncNote = `Not saved to your account: ${e.message}`; }
    emit();
  },
  emit,
};
