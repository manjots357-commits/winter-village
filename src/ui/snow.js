import { prefersReducedMotion } from './utils.js';

/**
 * Shared snow on/off state for the whole site. The hero's 3D snow,
 * the hero button, the nav button and the page-wide snowfall all follow it.
 */
let snowOn = !prefersReducedMotion();
const listeners = new Set();
export const snowState = {
  get on() { return snowOn; },
  set(v) { snowOn = v; document.documentElement.classList.toggle('snow-paused', !v); listeners.forEach((fn) => fn(v)); },
  subscribe(fn) { listeners.add(fn); fn(snowOn); return () => listeners.delete(fn); },
};

/**
 * Page-wide snowfall: a light 2D canvas fixed over the page. It stays
 * hidden while the 3D hero (which has its own snow) fills the screen, and
 * it only animates when snow is on and the tab is visible.
 */
export function initSiteSnow() {
  const canvas = document.createElement('canvas');
  canvas.className = 'site-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const hero = document.querySelector('[data-hero]');
  const small = window.matchMedia('(max-width: 760px)').matches;
  const count = small ? 70 : 140;
  let w = 0, h = 0, dpr = 1, raf = 0, last = 0, visible = false;
  let flakes = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!flakes.length) {
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 0.8 + Math.pow(Math.random(), 2) * 2.8,
        s: 18 + Math.random() * 40, d: Math.random() * Math.PI * 2,
        a: 0.35 + Math.random() * 0.55,
      }));
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (const f of flakes) {
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function step(t) {
    raf = requestAnimationFrame(step);
    const dt = Math.min((t - (last || t)) / 1000, 0.05);
    last = t;
    for (const f of flakes) {
      f.d += dt * 0.6;
      f.y += f.s * (0.5 + f.r / 4) * dt;
      f.x += Math.sin(f.d) * 12 * dt;
      if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
      if (f.x > w + 6) f.x = -6; else if (f.x < -6) f.x = w + 6;
    }
    draw();
  }

  function sync() {
    const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - window.innerHeight * 0.6 : 0;
    visible = window.scrollY > heroEnd;
    canvas.classList.toggle('is-on', visible);
    const run = visible && snowState.on && !document.hidden;
    if (run && !raf) { last = 0; raf = requestAnimationFrame(step); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (visible && !snowState.on) draw(); // paused: flakes hang still
  }

  resize();
  draw();
  window.addEventListener('resize', () => { resize(); draw(); sync(); });
  window.addEventListener('scroll', sync, { passive: true });
  document.addEventListener('visibilitychange', sync);
  snowState.subscribe(sync);

  // Nav + mobile-menu buttons mirror the shared state
  document.querySelectorAll('[data-snow-toggle-nav]').forEach((btn) => {
    btn.addEventListener('click', () => snowState.set(!snowState.on));
    snowState.subscribe((on) => {
      const text = on ? 'Pause snow' : 'Let it snow';
      const label = btn.querySelector('[data-label]');
      if (label) label.textContent = text; else btn.setAttribute('aria-label', text);
      btn.querySelector('use').setAttribute('href', on ? '#i-pause' : '#i-snow');
    });
  });
}
