// Seasonal art behind the customer pages (SeasonArt in App/HomeLooks.swift): a few slow-falling flakes, leaves,
// petals or confetti, or the sun's rays. Still with "reduce motion". Never takes clicks (pointer-events: none).

let canvas, ctx, kind = null, colors = [], parts = [], raf = 0, last = 0;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function setArt(host, newKind, p) {
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'season-art';
    canvas.setAttribute('aria-hidden', 'true');
    ctx = canvas.getContext('2d');
    window.addEventListener('resize', size);
  }
  if (canvas.parentNode !== host) host.prepend(canvas);
  kind = newKind;
  colors = palettes(newKind, p);
  cancelAnimationFrame(raf);
  size();
  if (!kind) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
  seed();
  if (still()) draw(0); else { last = performance.now(); raf = requestAnimationFrame(tick); }
}

function palettes(k, p) {
  switch (k) {
    case 'snow': return ['#ffffff', '#e8f1fa'];
    case 'leaves': return ['#d9772b', '#b8461f', '#e5b93b', '#9a4a18'];
    case 'blossoms': return ['#f7a8c8', '#fbd3e3', '#ffffff'];
    case 'confetti': return [p.accent, '#ffffff', p.accentInk, '#f472b6'];
    case 'sun': return [p.accent];
    default: return [];
  }
}

function size() {
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function seed() {
  const n = kind === 'sun' ? 0 : Math.round(Math.min(46, innerWidth / 30));
  parts = Array.from({ length: n }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: kind === 'snow' ? 1.5 + Math.random() * 2.5 : 4 + Math.random() * 5,
    vy: 12 + Math.random() * 22, vx: -8 + Math.random() * 16,
    rot: Math.random() * Math.PI * 2, vr: -1 + Math.random() * 2,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
}

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (const q of parts) {
    q.y += q.vy * dt; q.x += (q.vx + Math.sin(now / 1400 + q.r) * 6) * dt; q.rot += q.vr * dt;
    if (q.y > innerHeight + 12) { q.y = -12; q.x = Math.random() * innerWidth; }
  }
  draw(now);
  if (!document.hidden) raf = requestAnimationFrame(tick); else document.addEventListener('visibilitychange', () => { last = performance.now(); raf = requestAnimationFrame(tick); }, { once: true });
}

function draw(now) {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (kind === 'sun') {
    const cx = innerWidth - 60, cy = 40, c = colors[0];
    ctx.save(); ctx.globalAlpha = 0.16; ctx.strokeStyle = c; ctx.lineWidth = 10;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6 + now / 9000;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
      ctx.lineTo(cx + Math.cos(a) * 220, cy + Math.sin(a) * 220); ctx.stroke();
    }
    ctx.globalAlpha = 0.22; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    return;
  }
  ctx.globalAlpha = kind === 'snow' ? 0.9 : 0.55;
  for (const q of parts) {
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = q.c;
    if (kind === 'snow') { ctx.beginPath(); ctx.arc(0, 0, q.r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(120,150,180,0.35)'; ctx.lineWidth = 0.6; ctx.stroke(); }
    else if (kind === 'leaves') { ctx.beginPath(); ctx.ellipse(0, 0, q.r, q.r * 0.55, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'blossoms') { for (let i = 0; i < 5; i++) { ctx.rotate(Math.PI * 2 / 5); ctx.beginPath(); ctx.ellipse(0, q.r * 0.5, q.r * 0.35, q.r * 0.55, 0, 0, Math.PI * 2); ctx.fill(); } }
    else { ctx.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
