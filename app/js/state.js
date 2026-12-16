// Shared state: the customer look (server's home_look, cached here) and this computer's copy of the owner look.

import { pub } from './api.js';
import { palette, effectiveLook, lookAlternate, SEASONS, isHoliday } from './looks.js';

const LOOK_KEY = 'cgh.homeLook';
const subs = new Set();
export function onLookChange(fn) { subs.add(fn); return () => subs.delete(fn); }
// What the pages were last drawn with: the choice and the look it means today (Automatic follows the date).
const drawnKey = (c) => JSON.stringify(c) + '|' + effectiveLook(c);
let drawn = null;
function emit() {
  drawn = drawnKey(homeLook.choice);
  for (const fn of subs) { try { fn(); } catch (e) { console.error(e); } }
}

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
  get palette() { return palette(this.effective, lookAlternate(this.shown)); },
  get banner() { return !!this.shown.banner; },
  /// Match Customer Look's colours: the look customers see now.
  get customerPalette() { return palette(effectiveLook(this.choice), lookAlternate(this.choice)); },
  async refresh() {
    const g = ++this.generation;
    try {
      const c = await pub.homeLook();
      if (!c || g !== this.generation) return;
      this.set(c);
    } catch { /* offline: the last one stays */ }
  },
  set(c) {
    // Something newer than a read still on its way (Apply for Customers): that read mustn't put the old one back.
    this.generation++;
    this.choice = { look: c.look, alternate: !!c.alternate, automatic: !!c.automatic, banner: !!c.banner,
      alternates: SEASONS.filter((k) => (c.alternates ? c.alternates.includes(k) : c.automatic && c.alternate)),
      off: SEASONS.filter((k) => isHoliday(k) && c.off?.includes(k)) };
    localStorage.setItem(LOOK_KEY, JSON.stringify(this.choice));
    // The same look again (a refresh on coming back to the window): nothing to redraw, so the open page (and a
    // half-filled estimate form) stays as it is.
    if (drawnKey(this.choice) !== drawn) emit();
  },
  setPreview(c) { this.preview = c; emit(); },
  changed: emit,
};
// The first page is drawn from the cached choice.
drawn = drawnKey(homeLook.choice);
