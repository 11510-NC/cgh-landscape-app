// Customer Look (seasonal home looks) and the owner themes A–I, with the same colours as App/HomeLooks.swift and
// App/Theme.swift (Night). Applied as CSS custom properties.

import { dayString } from './util.js';

const STD = { dark: '#16243F', dark2: '#27395C', accent: '#5FE619', accentInk: '#3D8F1C', paper: '#F7F8F4', heroSub: '#C9D2E0' };
const INK = '#262B31', INK_SOFT = '#5A6270', CARD_BORDER = '#E7E9E3';

const P = (dark, dark2, accent, accentInk, paper, heroSub, art, buttonEdge = false) =>
  ({ dark, dark2, accent, accentInk, paper, heroSub, art, buttonEdge });

export const HOME_LOOKS = {
  everyday: { name: 'Everyday', icon: '🌿', styles: ['Navy and lime', 'Forest green'], scene: null,
    o: { ...STD, art: null }, a: P('#163824', '#24503A', '#8FE35A', '#2F7A2A', '#F4F7EF', '#CFE1D2', null) },
  spring: { name: 'Spring', icon: '🌸', styles: ['Indigo and blossom', 'Sage and green'], scene: '🌷',
    o: P('#2B2F5C', '#3D427A', '#F7A8C8', '#B83C74', '#FBF6F8', '#D9D6EE', 'blossoms'),
    a: P('#234A3A', '#31604D', '#A8E06A', '#3E7A2A', '#F3F8EE', '#CFE3D5', 'blossoms') },
  summer: { name: 'Summer', icon: '☀️', styles: ['Ocean and sun', 'Teal and coral'], scene: '💦',
    o: P('#0E3B5C', '#1A5079', '#FFC93C', '#A35F00', '#FFFBF0', '#CFE2F0', 'sun'),
    a: P('#063532', '#0A4641', '#FF8A5B', '#B8401F', '#F2FAF8', '#CBE7E3', 'sun') },
  fall: { name: 'Fall', icon: '🍂', styles: ['Brown and pumpkin', 'Olive and gold'], scene: '🍁',
    o: P('#3A2418', '#523424', '#F29D38', '#A9501A', '#FBF5EC', '#E9D8C6', 'leaves'),
    a: P('#2E3A1F', '#414F2C', '#E5B93B', '#846210', '#F8F5EA', '#DCDDC4', 'leaves') },
  thanksgiving: { name: 'Thanksgiving', icon: '🦃', styles: ['Harvest', 'Cranberry'], scene: '🦃',
    o: P('#4A2A14', '#633A1E', '#E8A33D', '#9A4A18', '#FBF3E6', '#EBD6BE', 'leaves'),
    a: P('#5A1F1A', '#742C25', '#F2C14E', '#9C3B23', '#FBF2EC', '#EBCFC8', 'leaves') },
  christmas: { name: 'Christmas', icon: '🎁', styles: ['Holly red and gold', 'Pine and snow'], scene: '🎄',
    o: P('#8E1B22', '#A8262E', '#F4D35E', '#1F6B3A', '#FBF7F0', '#F2D3D3', 'snow'),
    a: P('#123524', '#1C4A33', '#EEF3F6', '#B3262D', '#F6F8F5', '#CFE0D4', 'snow', true) },
  newYears: { name: "New Year's", icon: '✨', styles: ['Midnight and gold', 'Purple and silver'], scene: '🎆',
    o: P('#111827', '#1F2937', '#F5C542', '#8F6A00', '#F7F6F2', '#D1D5DB', 'confetti'),
    a: P('#2A1B4A', '#3C2A66', '#C4B5FD', '#6D28D9', '#F7F5FB', '#DDD6FE', 'confetti') },
  winter: { name: 'Winter', icon: '❄️', styles: ['Frost blue', 'Slate and white'], scene: null,
    o: P('#1E3A5F', '#2A4D7A', '#9ED8F7', '#1F6FA8', '#F4F8FB', '#CFE0EE', 'snow'),
    a: P('#2F3B45', '#404F5C', '#E8EEF2', '#3F6E8C', '#F5F6F7', '#D5DDE3', 'snow', true) },
  mlk: { name: 'Martin Luther King Jr. Day', icon: '🕊️', styles: ['Deep blue and gold', 'Plum and cream'], scene: '🕊️',
    o: P('#17304F', '#21436B', '#F0CC7A', '#8A5A00', '#F8F7F2', '#CFDBE8', 'stars'),
    a: P('#3B2346', '#50325E', '#F3E3C3', '#7B3F8C', '#FAF7F3', '#DFD2E6', 'stars', true) },
  juneteenth: { name: 'Juneteenth', icon: '⭐', styles: ['Blue and red', 'Black, green and gold'], scene: '⭐',
    o: P('#142A5C', '#1F3C7C', '#FFFFFF', '#B5202E', '#F8F7F5', '#CCD6EC', 'stars', true),
    a: P('#1B1E1A', '#2C322B', '#F2B632', '#1E7A43', '#F8F7F1', '#D5DACF', 'stars') },
  valentines: { name: "Valentine's Day", icon: '❤️', styles: ['Rose and wine', 'Plum and pink'], scene: '❤️',
    o: P('#6E1431', '#871C40', '#FFB3C7', '#B3214F', '#FDF5F7', '#F2CFD9', 'hearts'),
    a: P('#4A1942', '#602456', '#FF9EBB', '#9C2A6B', '#FBF5FA', '#E6CFE1', 'hearts') },
  presidents: { name: "Presidents' Day", icon: '🏛️', styles: ['Navy and gold', 'Brick and cream'], scene: '🏛️',
    o: P('#1B2A4E', '#283B69', '#F2C14E', '#A3262F', '#F8F7F3', '#CFD6E6', 'stars'),
    a: P('#7A1E28', '#912833', '#F6E7C1', '#274690', '#FAF6EF', '#F0D2D2', 'stars', true) },
  stPatricks: { name: "St. Patrick's Day", icon: '☘️', styles: ['Emerald and gold', 'Clover and lime'], scene: '☘️',
    o: P('#0F4A2C', '#17603A', '#F5C542', '#1C7A43', '#F4FAF3', '#C9E6D3', 'clovers'),
    a: P('#1E3B2A', '#2C523C', '#9BE564', '#2F7A35', '#F6F8EE', '#CFE0D2', 'clovers') },
  easter: { name: 'Easter', icon: '🐣', styles: ['Lilac and lemon', 'Teal and pink'], scene: '🐣',
    o: P('#3F3568', '#524682', '#FFE08A', '#7A4FB5', '#FAF7FD', '#DDD5F0', 'blossoms'),
    a: P('#1F4F5C', '#276070', '#FFC2D6', '#B0436F', '#F3FAFA', '#CBE4E9', 'blossoms') },
  memorialDay: { name: 'Memorial Day', icon: '🇺🇸', styles: ['Navy and white', 'Slate and gold'], scene: '🇺🇸',
    o: P('#14264A', '#203763', '#F1F4FA', '#B3202C', '#F8F8F6', '#CDD5E6', 'stars', true),
    a: P('#2E3942', '#3E4C57', '#F0C35A', '#2C5282', '#F6F7F7', '#D3DBE1', 'stars') },
  july4: { name: 'Fourth of July', icon: '🎆', styles: ['Midnight and gold', 'Red and white'], scene: '🎆',
    o: P('#0F2350', '#1A346F', '#FFD34D', '#C01F2E', '#FBF9F4', '#CDD8F0', 'stars'),
    a: P('#8C1C28', '#A32733', '#FFFFFF', '#1F4E9E', '#FAF8F6', '#F4D4D6', 'stars', true) },
  laborDay: { name: 'Labor Day', icon: '🛠️', styles: ['Steel and amber', 'Pine and gold'], scene: '🛠️',
    o: P('#253746', '#334A5D', '#FFB547', '#A6500F', '#FBF8F2', '#D0DBE4', 'sun'),
    a: P('#1F4037', '#2C574B', '#F4D35E', '#2B6E5A', '#F5F8F4', '#CDE0D9', 'sun') },
  halloween: { name: 'Halloween', icon: '🎃', styles: ['Purple and pumpkin', 'Midnight and slime'], scene: '🎃',
    o: P('#2B1A3D', '#3D2756', '#FF9A3C', '#B0480A', '#FBF6F0', '#DACFE6', 'bats'),
    a: P('#241C15', '#382C21', '#A6E34B', '#6A3FA0', '#F7F5F0', '#E0D6CA', 'bats') },
  veteransDay: { name: 'Veterans Day', icon: '🎖️', styles: ['Olive and brass', 'Navy and tan'], scene: '🎖️',
    o: P('#1C2F26', '#2A4538', '#E8C66A', '#9A2A2A', '#F7F7F1', '#CDDACF', 'stars'),
    a: P('#1A2B4C', '#27406C', '#F2D3A0', '#A02C38', '#F8F7F4', '#CED7E7', 'stars') },
};

export function palette(look, alternate) {
  const l = HOME_LOOKS[look] || HOME_LOOKS.everyday;
  return { ...(alternate ? l.a : l.o), ink: INK, inkSoft: INK_SOFT, cardBorder: CARD_BORDER, scene: l.scene, look };
}

/// In calendar order, all but Everyday.
export const SEASONS = ['newYears', 'winter', 'mlk', 'valentines', 'presidents', 'stPatricks', 'spring', 'easter', 'memorialDay', 'summer', 'juneteenth', 'july4', 'laborDay', 'fall', 'halloween', 'veteransDay', 'thanksgiving', 'christmas'];
const MONTHS = { winter: 'Dec – Feb', spring: 'Mar – May', summer: 'Jun – Aug', fall: 'Sep – Nov' };
export const isHoliday = (k) => k !== 'everyday' && !MONTHS[k];

/// Easter Sunday (Western), by the anonymous Gregorian computus.
export function easter(y) {
  const q = Math.floor, a = y % 19, b = q(y / 100), c = y % 100;
  const h = (19 * a + b - q(b / 4) - q((b - q((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * q(c / 4) - h - c % 4) % 7;
  const m = q((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(y, q(n / 31) - 1, n % 31 + 1);
}

/// Automatic: what the calendar says on the business day of `date` (America/New_York, wherever this computer is), the
/// same rules as the app's HomeLook.automatic. `off`: holidays switched off (the season shows instead).
export function automaticLook(date = new Date(), off = []) {
  const [y, m, d] = dayString(date).split('-').map(Number);
  return lookOn(y, m, d, off);
}
/// The look on a calendar date (year, month 1-12, day). Works on local-midnight dates as plain calendar arithmetic only.
function lookOn(y, m, d, off = []) {
  const day = new Date(y, m - 1, d);
  const near = (x, before, after) => day >= new Date(x.getFullYear(), x.getMonth(), x.getDate() - before) && day <= new Date(x.getFullYear(), x.getMonth(), x.getDate() + after);
  const nth = (w, n, mo) => new Date(y, mo - 1, 1 + ((w - new Date(y, mo - 1, 1).getDay() + 7) % 7) + (n - 1) * 7);
  const last = (w, mo) => { const e = new Date(y, mo, 0); return new Date(y, mo - 1, e.getDate() - ((e.getDay() - w + 7) % 7)); };
  const holidays = [
    ['newYears', (m === 12 && d === 31) || (m === 1 && d <= 2)], ['mlk', m === 1 && near(nth(1, 3, 1), 2, 0)], ['valentines', m === 2 && d >= 8 && d <= 14],
    ['presidents', m === 2 && near(nth(1, 3, 2), 2, 0)], ['stPatricks', m === 3 && d >= 11 && d <= 17],
    ['easter', (m === 3 || m === 4) && near(easter(y), 7, 0)], ['memorialDay', m === 5 && near(last(1, 5), 2, 0)],
    ['juneteenth', m === 6 && d >= 17 && d <= 19], ['july4', m === 7 && d <= 5], ['laborDay', (m === 8 || m === 9) && near(nth(1, 1, 9), 2, 0)],
    ['halloween', m === 10 && d >= 20], ['veteransDay', m === 11 && d >= 9 && d <= 11],
    ['thanksgiving', m === 11 && near(nth(4, 4, 11), 3, 3)], ['christmas', m === 12 && d <= 30],
  ];
  const h = holidays.find(([k, on]) => on && !off.includes(k));
  if (h) return h[0];
  return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'fall';
}
export const AUTOMATIC_RULES = 'Automatic follows the calendar: winter, spring, summer and fall, with the holidays on their days.';

/// Every look in the year from `date`, the one on now first, with its next dates (HomeLook.year).
/// From the business day of `date`; the days below are local-midnight calendar dates, only counted and shown, never
/// turned back into instants.
export function lookYear(date = new Date()) {
  const [Y, M, D] = dayString(date).split('-').map(Number);
  const at = (n) => new Date(Y, M - 1, D + n), fmt = (x) => x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const days = []; for (let n = -31; n <= 397; n++) days.push(at(n));
  const looks = days.map((x) => lookOn(x.getFullYear(), x.getMonth() + 1, x.getDate())), out = [];
  for (let i = 31; i < days.length; i++) {
    const k = looks[i];
    if (out.some((o) => o.look === k)) continue;
    let a = i, b = i; while (a > 0 && looks[a - 1] === k) a--; while (b + 1 < days.length && looks[b + 1] === k) b++;
    out.push({ look: k, dates: MONTHS[k] || (a === b ? fmt(days[a]) : `${fmt(days[a])} – ${days[a].getMonth() === days[b].getMonth() ? days[b].getDate() : fmt(days[b])}`) });
  }
  return out;
}

export function effectiveLook(choice) {
  if (!choice) return 'everyday';
  return choice.automatic ? automaticLook(new Date(), choice.off || []) : (HOME_LOOKS[choice.look] ? choice.look : 'everyday');
}

/// Original (false) or Alternate for a look: on Automatic that season's own pick (no list, from an older copy: one for all).
export const lookAlternate = (c, look = effectiveLook(c)) => !!(c?.automatic && c.alternates ? c.alternates.includes(look) : c?.alternate);

/// Settings' draft (`mine`, started from `base`) on top of what customers see now (`live`): only what was changed here
/// is carried over, so Apply doesn't undo a change made meanwhile on the phone (Choice.rebased in the app).
export function mergeLook(mine, base, live) {
  if (JSON.stringify(base) === JSON.stringify(live)) return mine;
  const c = { ...live };
  if (mine.automatic !== base.automatic) c.automatic = mine.automatic;
  // Picking one look is one pick: the look, its colours and Automatic off.
  if (!mine.automatic && (mine.look !== base.look || mine.alternate !== base.alternate)) { c.look = mine.look; c.alternate = mine.alternate; c.automatic = false; }
  if (!!mine.banner !== !!base.banner) c.banner = !!mine.banner;
  // No list (an older copy on this computer): on Automatic one version for all, as in homeLook.set.
  const alt = (x, k) => (x.alternates ? x.alternates.includes(k) : !!(x.automatic && x.alternate)), off = (x, k) => !!x.off?.includes(k);
  const merge = (has) => SEASONS.filter((k) => has(has(mine, k) === has(base, k) ? live : mine, k));
  c.alternates = merge(alt); c.off = merge(off);
  return c;
}

/// Customer pages' colours as CSS variables.
export function applyCustomerPalette(el, p, banner) {
  const s = el.style;
  s.setProperty('--c-dark', p.dark); s.setProperty('--c-dark2', p.dark2);
  s.setProperty('--c-accent', p.accent); s.setProperty('--c-accent-ink', p.accentInk);
  s.setProperty('--c-paper', p.paper); s.setProperty('--c-ink', p.ink); s.setProperty('--c-ink-soft', p.inkSoft);
  s.setProperty('--c-border', p.cardBorder); s.setProperty('--c-hero-sub', p.heroSub);
  s.setProperty('--c-banner', banner ? p.dark : STD.dark);
  s.setProperty('--c-button-edge', p.buttonEdge ? p.dark : 'transparent');
}

// MARK: owner themes

export const OWNER_THEMES = {
  A: { name: 'Night Turf', blurb: 'Turf green with a lime glow.', layout: 'A', dark: true },
  B: { name: 'Fresh Cut', blurb: 'Calm, navy bar, soft cards.', layout: 'B', dark: false },
  C: { name: 'Crew Card', blurb: 'High contrast with bold outlines, for bright sun.', layout: 'C', dark: false },
  D: { name: 'Fresh Stripes', blurb: 'A freshly mowed lawn behind the page.', layout: 'A', dark: true },
  E: { name: 'Mow Day', blurb: 'The crew out mowing: sun by day, moon at night.', layout: 'B', dark: false },
  F: { name: 'Site Plan', blurb: 'A landscape blueprint of a yard.', layout: 'C', dark: true },
  G: { name: 'Customer Look', layout: 'A', dark: true },
  H: { name: 'Customer Look', layout: 'B', dark: false },
  I: { name: 'Customer Look', layout: 'C', dark: false },
};
export const FAMILIES = ['A', 'B', 'C'];
export const variant = (t, alternate) => ({ A: alternate ? 'D' : 'A', B: alternate ? 'E' : 'B', C: alternate ? 'F' : 'C' })[OWNER_THEMES[t].layout];
export const isAlternate = (t) => ['D', 'E', 'F'].includes(t);
export const matching = (t, on) => ({ A: on ? 'G' : 'A', B: on ? 'H' : 'B', C: on ? 'I' : 'C' })[OWNER_THEMES[t].layout];

// (dark, light) pairs per theme; a missing D/E/F entry falls back to A/B/C like Night.pick.
const T = {
  bg: { A: ['07100C', 'F3F7F0'], B: ['0E1521', 'FBFAF6'], C: ['05080F', 'F2F3EE'], D: ['0B2213', 'B9DD92'], E: ['0C1424', 'E6F2F8'], F: ['0D2B4A', 'F4F1E6'] },
  bg2: { A: ['0E1A14', 'E4F1DA'], B: ['16261A', 'EAF7E0'], C: ['121A2A', 'FFFFFF'], D: ['123020', 'E6F4D6'], F: ['153A60', 'FFFFFF'] },
  card: { A: ['13211A', 'FFFFFF'], B: ['172131', 'FFFFFF'], C: ['0D1525', 'FFFFFF'], D: ['10261A', 'FFFFFF'], F: ['0F3358', 'FFFFFF'] },
  line: { A: ['22342A', 'D6E2CF'], B: ['28344A', 'E8E6DE'], C: ['3A4660', 'DADDD3'], D: ['274A33', 'CFE3BE'], F: ['3A6690', 'D5D9C8'] },
  lime: { A: ['7CF03A', '5FD21F'], B: ['5FD926', '4FCF16'], C: ['6CF020', '5FE619'], F: ['7CF03A', '5FE619'] },
  lime2: { A: ['B8F57A', 'DDF3C8'], B: ['1E3A14', 'EAF7E0'], C: ['6CF020', '5FE619'], F: ['7CF03A', '5FE619'] },
  accentText: { A: ['7CF03A', '2F7D0F'], B: ['7FE04A', '2F8A10'], C: ['8CF54A', '2E7D0F'], F: ['8CF54A', '2E7D0F'] },
  text: { A: ['EEF4EE', '0F1C14'], B: ['EEF1F6', '17202C'], C: ['FFFFFF', '0E1A30'], D: ['F1F7EE', '0D2412'], F: ['FFFFFF', '14324F'] },
  muted: { A: ['93A59A', '5A6B60'], B: ['98A2B3', '6A7280'], C: ['B4BDCB', '5E6878'], D: ['A9C2AE', '36543D'], F: ['A9C3DD', '5B6F80'] },
  onLime: { A: ['08140C', '08140C'], B: ['0F2406', '0F2406'], C: ['0E1A30', '0E1A30'], F: ['0E1A30', '0E1A30'] },
  bar: { A: ['07100C', '0E1A14'], B: ['0B1220', '13213B'], C: ['000000', '0E1A30'], D: ['061A0C', '0D2A14'], F: ['081E35', '14324F'] },
  tabBar: { A: ['0E1A14', 'FFFFFF'], B: ['172131', 'FFFFFF'], C: ['0D1525', 'FFFFFF'], D: ['10261A', 'FFFFFF'], F: ['0F3358', 'FFFFFF'] },
  neutral: { A: ['22342A', '6A7280'], B: ['3A4660', '6A7280'], C: ['3A4660', '6A7280'], F: ['3A6690', '6A7280'] },
};
const FALLBACK = { D: 'A', E: 'B', F: 'C', G: 'A', H: 'B', I: 'C' };

function pick(role, theme, dark) {
  const table = T[role];
  const pair = table[theme] || table[FALLBACK[theme]] || table.A;
  return '#' + pair[dark ? 0 : 1];
}

function luminance(hex) {
  const v = parseInt(hex.replace('#', ''), 16);
  const ch = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * ch((v >> 16) & 255) + 0.7152 * ch((v >> 8) & 255) + 0.0722 * ch(v & 255);
}
/// The look's accent is under 1.5:1 against the light page (Night.paleAccent).
function paleAccent(p) {
  const a = luminance(p.accent), bg = Math.min(luminance(p.paper), 1);
  return (Math.max(a, bg) + 0.05) / (Math.min(a, bg) + 0.05) < 1.5;
}
function withAlpha(hex, a) {
  const v = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`;
}

export function resolvedDark(theme, appearance, systemDark) {
  if (appearance === 'dark') return true;
  if (appearance === 'light') return false;
  if (appearance === 'auto') return systemDark;
  return OWNER_THEMES[theme]?.dark ?? true;
}

/// Every owner colour for a theme (A–I), light or dark. lookP: the customers' palette now (Match Customer Look),
/// lookBanner: Customer Look's banner option.
export function ownerColors(theme, dark, lookP, lookBanner) {
  const c = {};
  for (const role of Object.keys(T)) c[role] = pick(role, theme, dark);
  if (['G', 'H', 'I'].includes(theme) && lookP) {
    const p = lookP, pale = paleAccent(p);
    const bar = lookBanner ? p.dark : c.bar;
    if (dark) Object.assign(c, { bg: p.dark, bg2: p.dark2, card: p.dark2, tabBar: p.dark2, neutral: p.dark2, line: 'rgba(255,255,255,0.16)',
      lime: p.accent, lime2: p.accent, accentText: p.accent, text: '#FFFFFF', muted: p.heroSub, onLime: p.dark, bar });
    else Object.assign(c, { bg: p.paper, bg2: p.paper, card: '#FFFFFF', tabBar: '#FFFFFF', line: p.cardBorder,
      lime: pale ? p.accentInk : p.accent, lime2: withAlpha(pale ? p.accentInk : p.accent, 0.25), accentText: p.accentInk,
      text: p.ink, muted: p.inkSoft, neutral: p.inkSoft, onLime: pale ? '#FFFFFF' : p.dark, bar });
    c.limeOnDark = p.accent;
  } else c.limeOnDark = c.lime;
  c.cardStroke = theme === 'C' ? (dark ? '#E9EEF5' : '#0E1A30') : theme === 'F' ? (dark ? '#DCEBFA' : '#14324F')
    : theme === 'I' ? (dark ? 'rgba(255,255,255,0.85)' : lookP?.ink || '#262B31') : c.line;
  c.strokeWidth = OWNER_THEMES[theme].layout === 'C' ? '2px' : '1px';
  return c;
}

export function applyOwnerColors(el, theme, dark, lookP, lookBanner) {
  const c = ownerColors(theme, dark, lookP, lookBanner);
  const map = { bg: '--n-bg', bg2: '--n-bg2', card: '--n-card', line: '--n-line', lime: '--n-lime', lime2: '--n-lime2',
    accentText: '--n-accent-text', text: '--n-text', muted: '--n-muted', onLime: '--n-on-lime', bar: '--n-bar',
    tabBar: '--n-tab-bar', neutral: '--n-neutral', cardStroke: '--n-card-stroke', strokeWidth: '--n-stroke-width', limeOnDark: '--n-lime-on-dark' };
  for (const [k, v] of Object.entries(map)) el.style.setProperty(v, c[k]);
  el.dataset.theme = theme;
  el.dataset.layout = OWNER_THEMES[theme].layout;
  el.dataset.dark = dark ? '1' : '0';
  el.style.colorScheme = dark ? 'dark' : 'light';
  return c;
}
