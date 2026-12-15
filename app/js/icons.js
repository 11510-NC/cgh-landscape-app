// Line icons in place of the app's SF Symbols (drawn here as simple SVG paths; no icon font or download).

const NS = 'http://www.w3.org/2000/svg';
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
  gear: ['circle:12,12,3.2', 'M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9', 'circle:12,12,6.5'],
  chevron: ['M9 5.5 15.5 12 9 18.5'],
};

export function icon(name, size = 20, cls = '') {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', size); svg.setAttribute('height', size);
  svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '1.9');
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
