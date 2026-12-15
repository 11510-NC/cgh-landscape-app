// Customer Look (seasonal home looks) and the owner themes A–I, with the same colours as App/HomeLooks.swift and
// App/Theme.swift (Night). Applied as CSS custom properties.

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
};

export function palette(look, alternate) {
  const l = HOME_LOOKS[look] || HOME_LOOKS.everyday;
  return { ...(alternate ? l.a : l.o), ink: INK, inkSoft: INK_SOFT, cardBorder: CARD_BORDER, scene: l.scene, look };
}

/// Automatic: what the calendar says (this computer's date and time zone). New Year's Dec 31 – Jan 2 · Christmas
/// Dec 1 – 30 · Thanksgiving week Mon–Sun · else Winter Dec–Feb, Spring Mar–May, Summer Jun–Aug, Fall Sep–Nov.
export function automaticLook(date = new Date()) {
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
  if ((m === 12 && d === 31) || (m === 1 && d <= 2)) return 'newYears';
  if (m === 12) return 'christmas';
  if (m === 11) {
    const first = new Date(y, 10, 1);
    const thu = 1 + ((4 - first.getDay() + 7) % 7) + 21; // fourth Thursday
    const start = new Date(y, 10, thu - 3), end = new Date(y, 10, thu + 4);
    const day = new Date(y, m - 1, d);
    if (day >= start && day < end) return 'thanksgiving';
  }
  if (m <= 2) return 'winter';
  if (m <= 5) return 'spring';
  if (m <= 8) return 'summer';
  return 'fall';
}
export const AUTOMATIC_RULES = "Automatic follows the calendar: New Year's Dec 31 – Jan 2, Christmas Dec 1 – 30, Thanksgiving for Thanksgiving week (Monday to Sunday), and otherwise the season: Winter Dec – Feb, Spring Mar – May, Summer Jun – Aug, Fall Sep – Nov.";

export function effectiveLook(choice) {
  if (!choice) return 'everyday';
  return choice.automatic ? automaticLook() : (HOME_LOOKS[choice.look] ? choice.look : 'everyday');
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
