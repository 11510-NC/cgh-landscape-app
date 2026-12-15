// Shared state: the customer look (server's home_look, cached here) and this computer's copy of the owner look.

import { pub } from './api.js';
import { palette, effectiveLook } from './looks.js';

const LOOK_KEY = 'cgh.homeLook';
const subs = new Set();
export function onLookChange(fn) { subs.add(fn); return () => subs.delete(fn); }
function emit() { for (const fn of subs) { try { fn(); } catch (e) { console.error(e); } } }

function cachedChoice() {
  try { return JSON.parse(localStorage.getItem(LOOK_KEY) || 'null'); } catch { return null; }
}

export const homeLook = {
  /// What customers see (as last read from or saved to the server).
  choice: cachedChoice() || { look: 'everyday', alternate: false, automatic: false, banner: false },
  /// Settings' preview of a look not applied yet: the customer pages draw it while set.
  preview: null,
  generation: 0,
  get shown() { return this.preview || this.choice; },
  get effective() { return effectiveLook(this.shown); },
  get palette() { return palette(this.effective, this.shown.alternate); },
  get banner() { return !!this.shown.banner; },
  /// Match Customer Look's colours: the look customers see now.
  get customerPalette() { return palette(effectiveLook(this.choice), this.choice.alternate); },
  async refresh() {
    const g = ++this.generation;
    try {
      const c = await pub.homeLook();
      if (!c || g !== this.generation) return;
      this.set(c);
    } catch { /* offline: the last one stays */ }
  },
  set(c) {
    this.choice = { look: c.look, alternate: !!c.alternate, automatic: !!c.automatic, banner: !!c.banner };
    localStorage.setItem(LOOK_KEY, JSON.stringify(this.choice));
    emit();
  },
  setPreview(c) { this.preview = c; emit(); },
  changed: emit,
};
