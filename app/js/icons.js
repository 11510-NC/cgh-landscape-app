// Line icons in place of the app's SF Symbols (drawn here as simple SVG paths; no icon font or download).

const NS = 'http://www.w3.org/2000/svg';
/// A gear outline: 8 evenly spaced teeth (flat tops, sloped sides) around a ring, centred in the 24×24 box. Built from
/// the geometry rather than drawn by hand so the teeth are even.
function gearPath(teeth = 8, rOut = 10.2, rIn = 7.6, top = 0.32, base = 0.5) {
  const pt = (a, r) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`;
  const step = (Math.PI * 2) / teeth, half = step / 2;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const c = i * step - Math.PI / 2;
    d += `${i ? 'L' : 'M'}${pt(c - half * base, rIn)} L${pt(c - half * top, rOut)} L${pt(c + half * top, rOut)} L${pt(c + half * base, rIn)} `;
    // Along the ring to the next tooth.
    d += `A${rIn} ${rIn} 0 0 1 ${pt(c + step - half * base, rIn)} `;
  }
  return d + 'Z';
}

const P = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h5v-6h4v6h5V9.5'],
  leaf: ['M5 20c0-9 6-15 15-15 0 9-6 15-15 15z', 'M5 20 13 12'],
  doc: ['M6 2.5h8.5L19 7v14.5H6z', 'M14 2.5V7h5', 'M9 12h7', 'M9 16h7'],
  help: ['circle:12,12,9', 'M9.5 9.3a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1 1-1.1 1.8', 'dot:12,17'],
  person: ['circle:12,8,4', 'M4 21c.6-4 4-6 8-6s7.4 2 8 6'],
  phone: ['M5.5 3.5h3.2l1.8 4.6-2.3 1.5a11.5 11.5 0 0 0 6.2 6.2l1.5-2.3 4.6 1.8v3.2a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 3.5 5.6a2 2 0 0 1 2-2.1z'],
  mail: ['M3.5 5.5h17v13h-17z', 'M3.5 6.5l8.5 6.5 8.5-6.5'],
  clock: ['circle:12,12,9', 'M12 7v5.2l3.3 2'],
  pin: ['M12 21.5s-7-6.2-7-11.5a7 7 0 0 1 14 0c0 5.3-7 11.5-7 11.5z', 'circle:12,10,2.6'],
  check: ['circle:12,12,9', 'M8 12.3l2.8 2.8L16.2 9.5'],
  megaphone: ['M3.5 10v4h3l6 4.5v-13L6.5 10z', 'M16 9a4.5 4.5 0 0 1 0 6', 'M18.5 6.5a8 8 0 0 1 0 11'],
  envelope: ['M3.5 5.5h17v13h-17z', 'M3.5 6.5l8.5 6.5 8.5-6.5'],
  gear: [gearPath(), 'circle:12,12,3.2'],
  bell: ['M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5z', 'M10.2 19.5a2 2 0 0 0 3.6 0', 'circle:18.5,5.5,2.3'],
  chevron: ['M9 5.5 15.5 12 9 18.5'],
  camera: ['M3.5 8h3.5l1.8-2.5h6.4L17 8h3.5v11h-17z', 'circle:12,13.2,3.6'],
  arrow: ['M4.5 12h15', 'M13.5 6 19.5 12l-6 6'],
  scissors: ['circle:6,7,2.6', 'circle:6,17,2.6', 'M8.2 8.6 20 17', 'M8.2 15.4 20 7'],
  drop: ['M12 3.2s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z'],
  wind: ['M3 8.5h10.5a2.7 2.7 0 1 0-2.6-3.3', 'M3 12.5h15a2.7 2.7 0 1 1-2.6 3.3', 'M3 16.5h7'],
  tree: ['M12 2.8 6 11h3l-4 6h14l-4-6h3z', 'M12 17v4.2'],
  sprinkler: ['M12 21v-6', 'M9 15h6', 'M12 12.5c-2.5-2.5-6-3-8.5-1.5', 'M12 12.5c2.5-2.5 6-3 8.5-1.5', 'M12 10V5.5', 'dot:4.5,6.5', 'dot:19.5,6.5', 'dot:8,4', 'dot:16,4'],
  trash: ['M4 6.5h16', 'M9.5 6.5V4h5v2.5', 'M6 6.5l1 14h10l1-14', 'M10 10.5v6.5', 'M14 10.5v6.5'],
  // Lucide "hammer" (ISC license, Copyright (c) 2026 Lucide Icons and Contributors; see LICENSE-lucide.txt).
  hammer: ['m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9', 'm18 15 4-4', 'm21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5'],
};

// Drawn filled (solid shapes), not outlined.
const FILLED = new Set();

export function icon(name, size = 20, cls = '') {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', size); svg.setAttribute('height', size);
  const filled = FILLED.has(name);
  svg.setAttribute('fill', filled ? 'currentColor' : 'none'); svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', filled ? '0.6' : '1.9');
  svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', ('icon ' + cls).trim());
  for (const d of P[name] || []) {
    let el;
    if (d.startsWith('circle:')) { const [cx, cy, r] = d.slice(7).split(','); el = document.createElementNS(NS, 'circle'); el.setAttribute('cx', cx); el.setAttribute('cy', cy); el.setAttribute('r', r); }
    else if (d.startsWith('dot:')) { const [cx, cy] = d.slice(4).split(','); el = document.createElementNS(NS, 'circle'); el.setAttribute('cx', cx); el.setAttribute('cy', cy); el.setAttribute('r', '1'); el.setAttribute('fill', 'currentColor'); }
    else { el = document.createElementNS(NS, 'path'); el.setAttribute('d', d); }
    svg.appendChild(el);
  }
  return svg;
}
