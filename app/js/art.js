// Seasonal art, ported from App/HomeLooks.swift:
//  - SeasonArt: slow-falling snow, maple leaves, blossoms or confetti, or the sun's rays. On the dark hero banner it's
//    light (white snow); behind the page it's drawn in the look's own colours, fainter (on near-white paper, white
//    snow would be invisible). Same particle maths as the app. Still with "reduce motion". Never takes clicks.
//  - SeasonScene: the look's picture (Christmas tree + presents, turkey + pumpkin, rake in leaves, tulips, sprinkler,
//    fireworks), drawn in code like the app.

import { HOLIDAY_SCENES } from './holidays.js';

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (n, k) => { const x = Math.sin((n * 127 + k * 311) * 12.9898) * 43758.5453; return x - Math.floor(x); };
const rgba = (hex, a) => { const v = parseInt(hex.replace('#', ''), 16); return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`; };

// Every live layer, for one shared "back in the window" listener. A layer whose canvas has been on the page and is
// gone now (Home redrawn, another tab) is let go, so old hero banners don't pile up.
const layers = new Set();
const pruneLayers = () => { for (const l of layers) if (l.attached && !l.canvas.isConnected) l.dispose(); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  pruneLayers();
  for (const l of layers) if (l.kind && !reduce()) l.loop();
});

/// One animated art layer on a canvas that fills its parent (position: absolute/fixed set in CSS).
class ArtLayer {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.kind = null; this.raf = 0; this.attached = false;
    this.ro = new ResizeObserver(() => {
      if (canvas.isConnected) { this.attached = true; this.size(); } else if (this.attached) this.dispose();
    });
    this.ro.observe(canvas);
    layers.add(this);
  }
  dispose() { cancelAnimationFrame(this.raf); this.raf = 0; this.ro.disconnect(); layers.delete(this); }
  set(kind, p, onDark) {
    if (this.canvas.isConnected) this.attached = true;
    this.kind = kind && kind !== 'none' ? kind : null; this.p = p; this.onDark = onDark;
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.size();
    // A first frame now: animation frames don't run while the window is in the background.
    this.draw(performance.now() / 1000);
    if (this.kind && !reduce()) this.loop();
  }
  size() {
    const r = this.canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    this.w = r.width; this.h = r.height;
    this.canvas.width = Math.max(1, Math.round(r.width * dpr)); this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw(performance.now() / 1000);
  }
  loop() {
    cancelAnimationFrame(this.raf);
    const tick = (t) => {
      if (!this.canvas.isConnected || !this.kind || document.hidden) { this.raf = 0; return; }
      this.draw(t / 1000); this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  draw(time) {
    const { ctx, w, h, p, onDark } = this;
    ctx.clearRect(0, 0, w, h);
    if (!this.kind || !p) return;
    const base = onDark ? 1.0 : 0.55;
    if (this.kind === 'sun') {
      const cx = w * 0.92, cy = onDark ? h * 0.12 : -10, col = rgba(p.accent, onDark ? 0.22 : 0.18);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2 + time * 0.05;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62); ctx.lineTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110); ctx.stroke();
      }
      return;
    }
    const count = Math.min(60, Math.max(10, Math.floor(w * h / 9000)));
    for (let n = 0; n < count; n++) {
      const speed = 14 + rnd(n, 1) * 22, span = h + 40;
      const y = ((rnd(n, 2) * span + time * speed) % span) - 20;
      const sway = Math.sin(time * (0.4 + rnd(n, 3) * 0.6) + rnd(n, 4) * 6.28) * 14;
      const x = rnd(n, 5) * w + sway, s = 4 + rnd(n, 6) * 7;
      const spin = time * (rnd(n, 7) - 0.5) * 1.6 + rnd(n, 8) * 6.28;
      ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
      switch (this.kind) {
        case 'snow':
          ctx.fillStyle = onDark ? `rgba(255,255,255,${base * (0.35 + rnd(n, 9) * 0.4)})` : rgba(p.accentInk, base * (0.35 + rnd(n, 9) * 0.4));
          ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, Math.PI * 2); ctx.fill(); break;
        case 'leaves': {
          const cols = [p.accent, p.accentInk, '#BF521F'];
          ctx.fillStyle = rgba(cols[n % 3], base * 0.55); ctx.fill(mapleLeaf(-s, -s, s * 2, s * 2)); break;
        }
        case 'blossoms':
          ctx.fillStyle = rgba(onDark ? p.accent : p.accentInk, base * 0.42);
          for (let k = 0; k < 5; k++) {
            const a = k / 5 * Math.PI * 2;
            ctx.beginPath(); ctx.ellipse(Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45, s * 0.3, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
          }
          break;
        case 'confetti': {
          const cols = [p.accent, p.accentInk, onDark ? '#FFFFFF' : p.dark];
          ctx.fillStyle = rgba(cols[n % 3], base * 0.6); ctx.fillRect(-s / 2, -s / 5, s, s / 2.5); break;
        }
        case 'hearts': ctx.fillStyle = rgba(onDark ? p.accent : p.accentInk, base * 0.42); ctx.fill(heart(0, 0, s * 0.9)); break;
        case 'clovers': ctx.fillStyle = rgba(n % 3 === 0 ? p.accent : onDark ? '#5CC778' : p.accentInk, base * 0.45); ctx.fill(clover(0, 0, s * 1.1)); break;
        case 'stars': ctx.fillStyle = rgba(n % 2 ? (onDark ? '#FFFFFF' : p.accentInk) : p.accent, base * 0.4); ctx.fill(starPath(0, 0, s * 0.8)); break;
        case 'bats': // upright, only tilting a little
          ctx.rotate(-spin + Math.sin(time * 0.8 + n) * 0.3);
          ctx.fillStyle = rgba(n % 4 === 0 ? p.accent : onDark ? '#000000' : p.dark, base * 0.5); ctx.fill(bat(s * 1.3)); break;
      }
      ctx.restore();
    }
  }
}

/// An autumn (maple-style) leaf with a stem filling (x, y, w, h) — SeasonScene.mapleLeaf.
function mapleLeaf(x, y, w, h) {
  const right = [[0, -1], [0.14, -0.68], [0.33, -0.8], [0.3, -0.45], [0.66, -0.58], [0.55, -0.27], [0.98, -0.22],
    [0.68, 0.05], [0.8, 0.24], [0.42, 0.2], [0.5, 0.52], [0.14, 0.3], [0.05, 0.36]];
  const outline = [...right, ...right.slice(1).reverse().map(([a, b]) => [-a, b])];
  const cx = x + w / 2, cy = y + h / 2 - h * 0.06, R = Math.min(w, h) / 2;
  const p = new Path2D();
  outline.forEach(([a, b], i) => (i ? p.lineTo(cx + a * R, cy + b * R) : p.moveTo(cx + a * R, cy + b * R)));
  p.closePath();
  p.moveTo(cx - R * 0.04, cy + R * 0.3); p.lineTo(cx + R * 0.04, cy + R * 0.3); p.lineTo(cx + R * 0.1, cy + R); p.lineTo(cx + R * 0.02, cy + R); p.closePath();
  return p;
}

const closed = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
function heart(cx, cy, r) {
  return closed(Array.from({ length: 48 }, (_, i) => {
    const t = i / 48 * Math.PI * 2;
    return [cx + r * 16 * Math.sin(t) ** 3 / 17, cy - r * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17];
  }));
}
/// Three heart-shaped leaves around the middle, and a stem.
function clover(cx, cy, r) {
  const p = new Path2D(), leaf = heart(0, -r * 0.52, r * 0.5);
  for (const a of [0, 120, 240]) p.addPath(leaf, new DOMMatrix().translate(cx, cy).rotate(a));
  p.addPath(closed([[-0.05, 0], [0.05, 0], [0.22, 1], [0.1, 1]].map(([x, y]) => [cx + x * r, cy + y * r])));
  return p;
}
const starPath = (cx, cy, r) => closed(Array.from({ length: 10 }, (_, i) => {
  const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
}));
function bat(r) {
  const right = [[0, -0.18], [0.08, -0.34], [0.14, -0.16], [0.3, -0.2], [0.55, -0.5], [1, -0.3], [0.82, 0.12], [0.62, 0.02], [0.46, 0.22], [0.26, 0.1], [0.12, 0.3], [0, 0.42]];
  return closed([...right, ...right.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * r, y * r]));
}

// MARK: page background art (fixed behind the customer pages)

let pageLayer = null;
export function setArt(host, kind, p, onDark = false) {
  if (!pageLayer) {
    const c = document.createElement('canvas');
    c.className = 'season-art'; c.setAttribute('aria-hidden', 'true');
    pageLayer = new ArtLayer(c);
  }
  if (pageLayer.canvas.parentNode !== host) host.prepend(pageLayer.canvas);
  // The one page layer is reused for good: back in the list if it was ever let go while off the page.
  if (!layers.has(pageLayer)) { layers.add(pageLayer); pageLayer.ro.observe(pageLayer.canvas); }
  pageLayer.set(kind, p, onDark);
}

/// The hero banner's own light art (white snow on the dark banner).
export function heroArt(p) {
  const c = document.createElement('canvas');
  c.className = 'hero-art'; c.setAttribute('aria-hidden', 'true');
  pruneLayers();
  const layer = new ArtLayer(c);
  requestAnimationFrame(() => layer.set(p.art, p, true));
  return c;
}

// MARK: SeasonScene

const SCENE_FOR_LOOK = { spring: 'tulips', summer: 'sprinkler', fall: 'rake', thanksgiving: 'turkey', christmas: 'tree', newYears: 'fireworks', july4: 'fireworks',
  mlk: 'dove', juneteenth: 'juneteenth', valentines: 'hearts', presidents: 'monument', stPatricks: 'pot', easter: 'basket', memorialDay: 'flag', laborDay: 'mower', halloween: 'pumpkin', veteransDay: 'medal' };
export const sceneFor = (look) => SCENE_FOR_LOOK[look] || null;

/// A canvas with the look's picture, `size` CSS pixels square.
export function sceneCanvas(kind, p, size = 150) {
  const c = document.createElement('canvas');
  const dpr = window.devicePixelRatio || 1;
  c.width = c.height = Math.round(size * dpr);
  c.style.width = c.style.height = size + 'px';
  c.className = 'season-scene'; c.setAttribute('aria-hidden', 'true');
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  drawScene(ctx, kind, size, p);
  return c;
}

function drawScene(ctx, kind, s, p) {
  const rect = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * s, y * s, w * s, h * s); };
  const oval = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse((x + w / 2) * s, (y + h / 2) * s, w / 2 * s, h / 2 * s, 0, 0, Math.PI * 2); ctx.fill(); };
  const poly = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s))); ctx.closePath(); ctx.fill(); };
  const line = (a, b, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0] * s, a[1] * s); ctx.lineTo(b[0] * s, b[1] * s); ctx.stroke(); };
  const star = (cx, cy, r, col) => {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.closePath(); ctx.fill();
  };
  for (const [op, v, col] of HOLIDAY_SCENES[kind] || []) {
    const fill = (path) => { ctx.fillStyle = col; ctx.fill(path); };
    if (op === 'rect') rect(...v, col); else if (op === 'oval') oval(...v, col);
    else if (op === 'poly') poly(v.reduce((a, x, i) => (i % 2 ? a[a.length - 1].push(x) : a.push([x]), a), []), col);
    else if (op === 'line') line([v[0], v[1]], [v[2], v[3]], col, v[4]);
    else fill({ star: starPath, heart, clover }[op](v[0] * s, v[1] * s, v[2] * s));
  }
  switch (kind) {
    case 'tree': {
      oval(0.02, 0.86, 0.96, 0.14, 'rgba(255,255,255,0.85)');
      rect(0.44, 0.76, 0.12, 0.14, '#6B4226');
      poly([[0.5, 0.36], [0.08, 0.8], [0.92, 0.8]], '#1E6B3E');
      poly([[0.5, 0.2], [0.15, 0.6], [0.85, 0.6]], '#24804A');
      poly([[0.5, 0.06], [0.24, 0.4], [0.76, 0.4]], '#2E9657');
      ctx.strokeStyle = 'rgba(244,211,94,0.9)'; ctx.lineWidth = 0.018 * s; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(0.3 * s, 0.5 * s); ctx.quadraticCurveTo(0.52 * s, 0.6 * s, 0.74 * s, 0.46 * s);
      ctx.moveTo(0.2 * s, 0.7 * s); ctx.quadraticCurveTo(0.52 * s, 0.8 * s, 0.84 * s, 0.66 * s); ctx.stroke();
      for (const [x, y, c] of [[0.42, 0.3, '#E53935'], [0.6, 0.34, '#64B5F6'], [0.34, 0.5, '#F4D35E'], [0.66, 0.53, '#E53935'], [0.5, 0.56, '#FFFFFF'], [0.26, 0.72, '#64B5F6'], [0.46, 0.73, '#E53935'], [0.72, 0.72, '#F4D35E']]) oval(x - 0.03, y - 0.03, 0.06, 0.06, c);
      star(0.5 * s, 0.07 * s, 0.075 * s, '#FFD54F');
      rect(0.66, 0.8, 0.22, 0.15, '#C62828'); rect(0.755, 0.8, 0.03, 0.15, '#FFD54F'); rect(0.66, 0.86, 0.22, 0.03, '#FFD54F');
      rect(0.1, 0.83, 0.18, 0.12, '#FFD54F'); rect(0.18, 0.83, 0.025, 0.12, '#C62828');
      break;
    }
    case 'turkey': {
      ['#B03A2E', '#E67E22', '#F1C40F', '#8E5A2B', '#E67E22', '#F1C40F', '#B03A2E'].forEach((col, i) => {
        ctx.save(); ctx.translate(0.42 * s, 0.58 * s); ctx.rotate((-60 + i * 20) * Math.PI / 180);
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, (-0.45 + 0.189) * s, 0.0675 * s, 0.189 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      });
      line([0.37, 0.82], [0.35, 0.95], '#F39C12', 0.025); line([0.47, 0.82], [0.49, 0.95], '#F39C12', 0.025);
      oval(0.26, 0.46, 0.32, 0.38, '#7B4A2A'); oval(0.34, 0.3, 0.17, 0.2, '#8D5A35');
      oval(0.37, 0.35, 0.04, 0.04, '#fff'); oval(0.38, 0.36, 0.02, 0.02, '#000'); oval(0.44, 0.35, 0.04, 0.04, '#fff'); oval(0.45, 0.36, 0.02, 0.02, '#000');
      poly([[0.41, 0.41], [0.46, 0.41], [0.435, 0.46]], '#F5B041'); oval(0.44, 0.43, 0.04, 0.09, '#D62828');
      for (const x of [0.66, 0.74, 0.7]) oval(x, 0.76, 0.14, 0.2, '#E67E22');
      ctx.strokeStyle = '#B9581A'; ctx.lineWidth = 0.01 * s; ctx.beginPath(); ctx.ellipse(0.77 * s, 0.86 * s, 0.07 * s, 0.1 * s, 0, 0, Math.PI * 2); ctx.stroke();
      line([0.77, 0.77], [0.79, 0.71], '#4E7D2B', 0.025);
      break;
    }
    case 'rake': {
      for (const [x, y, z, col, deg] of [[0.42, 0.8, 0.16, '#D35400', 10], [0.58, 0.82, 0.15, '#C0392B', -20], [0.72, 0.79, 0.16, '#F39C12', 25], [0.5, 0.72, 0.15, '#E67E22', -35], [0.66, 0.7, 0.14, '#B03A2E', 15], [0.84, 0.84, 0.13, '#D35400', 40], [0.34, 0.86, 0.13, '#F1C40F', -10], [0.6, 0.62, 0.13, '#F1C40F', 30], [0.78, 0.66, 0.12, '#C0392B', -25]]) {
        ctx.save(); ctx.translate(x * s, y * s); ctx.rotate(deg * Math.PI / 180); ctx.fillStyle = col; ctx.fill(mapleLeaf(-z / 2 * s, -z / 2 * s, z * s, z * s)); ctx.restore();
      }
      line([0.86, 0.04], [0.3, 0.78], '#A0703F', 0.035);
      for (let i = 0; i < 7; i++) line([0.3, 0.78], [0.1 + i * 0.065, 0.96], '#B0BEC5', 0.016);
      line([0.1, 0.96], [0.49, 0.96], '#B0BEC5', 0.02);
      break;
    }
    case 'tulips': {
      for (const [fx, fy, col] of [[0.24, 0.38, '#F06292'], [0.5, 0.24, '#FFD54F'], [0.76, 0.4, '#E53935']]) {
        line([fx, fy + 0.08], [fx, 0.96], '#4CAF50', 0.03);
        ctx.save(); ctx.translate((fx + 0.06) * s, 0.8 * s); ctx.rotate(28 * Math.PI / 180); ctx.fillStyle = '#66BB6A';
        ctx.beginPath(); ctx.ellipse(0, 0, 0.04 * s, 0.14 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        const w = 0.17, h = 0.2;
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo((fx - w / 2) * s, fy * s); ctx.lineTo((fx - w / 4) * s, (fy - h * 0.25) * s);
        ctx.lineTo(fx * s, (fy - h * 0.05) * s); ctx.lineTo((fx + w / 4) * s, (fy - h * 0.25) * s); ctx.lineTo((fx + w / 2) * s, fy * s);
        ctx.quadraticCurveTo(fx * s, (fy + h * 0.95) * s, (fx - w / 2) * s, fy * s); ctx.fill();
      }
      break;
    }
    case 'sprinkler': {
      for (let i = 0; i < 14; i++) { const x = 0.04 + i * 0.07; line([x, 0.98], [x + 0.02, 0.88], '#4CAF50', 0.02); }
      for (const side of [-1, 1]) for (let k = 1; k <= 11; k++) {
        const t = k / 11, x = 0.5 + side * t * 0.44, y = 0.72 - 1.5 * t * (1 - t);
        oval(x - 0.018, y - 0.018, 0.036, 0.036, `rgba(129,212,250,${1 - t * 0.4})`);
      }
      rect(0.46, 0.76, 0.08, 0.14, '#607D8B'); oval(0.42, 0.72, 0.16, 0.08, '#90A4AE');
      break;
    }
    case 'fireworks': {
      for (const [bx, by, r, col] of [[0.32, 0.36, 0.26, '#F5C542'], [0.74, 0.26, 0.2, '#FFFFFF'], [0.66, 0.7, 0.2, p.accent]]) {
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
          const a1 = [bx + ca * r, by + sa * r];
          line([bx + ca * r * 0.3, by + sa * r * 0.3], a1, col, 0.018); oval(a1[0] - 0.016, a1[1] - 0.016, 0.032, 0.032, col);
        }
      }
      break;
    }
  }
}
