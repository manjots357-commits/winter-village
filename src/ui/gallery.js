import { $, icon, escapeHTML, openDialog, wireDialog, prefersReducedMotion } from './utils.js';

/**
 * Bento gallery + full-screen lightbox (← → Home End to move, Esc to close).
 * Grid tiles load the light .webp; the lightbox opens the full-resolution file.
 * The featured frame (The Great Fir) gets a living overlay: golden light
 * ribbons orbiting the tree and twinkling sparkles — or a looping video
 * when `video` is set in content.js.
 */
const webpOf = (src) => src.replace(/\.(png|jpe?g)$/i, '.webp');

export function initGallery(items) {
  const grid = $('[data-gallery]');
  const box = $('[data-lightbox]');
  const img = $('[data-lightbox-img]', box);
  const title = $('[data-lightbox-title]', box);
  const count = $('[data-lightbox-count]', box);
  wireDialog(box);
  let index = 0;

  grid.innerHTML = items
    .map((it, i) => `
      <li class="${it.featured ? 'is-featured' : ''}">
        <button type="button" class="gallery__item" data-index="${i}" aria-label="Open full screen: ${escapeHTML(it.title)}">
          <picture>
            <source srcset="${webpOf(it.src)}" type="image/webp" />
            <img src="${it.src}" alt="${escapeHTML(it.alt)}" ${i ? 'loading="lazy"' : ''} decoding="async" width="${it.featured ? 896 : 1376}" height="${it.featured ? 1200 : 768}" />
          </picture>
          ${it.featured && it.video ? `<video class="gallery__video" muted loop playsinline preload="none" poster="${webpOf(it.src)}" aria-hidden="true"><source src="${it.video}" type="video/mp4" /></video>` : ''}
          ${it.featured ? '<canvas class="gallery__magic" aria-hidden="true"></canvas>' : ''}
          <span class="gallery__cap" aria-hidden="true"><span>${escapeHTML(it.title)}</span>${icon('i-expand')}</span>
        </button>
      </li>`)
    .join('');

  /* ── Lightbox ─────────────────────────────────────────── */
  const preload = (i) => { const p = new Image(); p.src = items[(i + items.length) % items.length].src; };
  function show(i) {
    index = (i + items.length) % items.length;
    const it = items[index];
    img.classList.add('is-loading');
    img.onload = () => img.classList.remove('is-loading');
    img.src = it.src;
    img.alt = it.alt;
    if (img.complete) img.classList.remove('is-loading');
    title.textContent = it.title;
    count.textContent = `${index + 1} / ${items.length} · use ← → to browse, Esc to close`;
    preload(index + 1);
    preload(index - 1);
  }
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-index]');
    if (!b) return;
    show(+b.dataset.index);
    openDialog(box, null); // focus returns to the frame on view when closing
  });
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-prev]')) show(index - 1);
    if (e.target.closest('[data-next]')) show(index + 1);
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    if (e.key === 'Home') { e.preventDefault(); show(0); }
    if (e.key === 'End') { e.preventDefault(); show(items.length - 1); }
  });
  // Swipe left/right inside the lightbox on touch screens
  let touchX = null;
  box.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    touchX = null;
  });
  box.addEventListener('close', () => {
    grid.querySelector(`[data-index="${index}"]`)?.focus({ preventScroll: false });
  });

  /* ── Featured frame: video if provided, otherwise the light overlay ── */
  const featured = grid.querySelector('.is-featured .gallery__item');
  if (!featured) return;
  const video = featured.querySelector('.gallery__video');
  if (video) {
    video.addEventListener('loadeddata', () => featured.classList.add('has-video'));
    video.addEventListener('error', () => video.remove(), true);
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !prefersReducedMotion()) video.play().catch(() => {});
      else video.pause();
    }).observe(featured);
  }
  const canvas = featured.querySelector('.gallery__magic');
  if (canvas) treeMagic(canvas, featured);
}

/**
 * Golden light ribbons spiralling around the tree, plus twinkling sparkles.
 * Positions are fractions of the frame, tuned to the tree in the-great-fir.png.
 */
function treeMagic(canvas, host) {
  const ctx = canvas.getContext('2d');
  const reduced = prefersReducedMotion();
  const TREE = { cx: 0.5, top: 0.2, bottom: 0.76, rTop: 0.07, rBottom: 0.3, tilt: 0.16 };
  let w = 0, h = 0, dpr = 1, raf = 0, visible = false, t0 = performance.now();

  // Pre-rendered glow dot
  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  const dg = dot.getContext('2d');
  const g = dg.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,248,225,1)');
  g.addColorStop(0.25, 'rgba(255,214,140,0.85)');
  g.addColorStop(1, 'rgba(255,180,80,0)');
  dg.fillStyle = g;
  dg.fillRect(0, 0, 32, 32);

  const RIBBONS = 2;
  const PER = 70;
  const sparkles = Array.from({ length: 22 }, () => newSpark(Math.random() * 4));
  function newSpark(age = 0) {
    const ty = TREE.top + Math.random() * (TREE.bottom - TREE.top);
    const k = (ty - TREE.top) / (TREE.bottom - TREE.top);
    const r = TREE.rTop + (TREE.rBottom - TREE.rTop) * k;
    return { x: TREE.cx + (Math.random() * 2 - 1) * r * 1.05, y: ty, life: 1.4 + Math.random() * 2, age: -age, size: 0.6 + Math.random() * 1.1 };
  }

  function resize() {
    const r = host.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spark(x, y, s, a) {
    ctx.globalAlpha = a;
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath();
    const k = s * 0.18;
    ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x + k, y - k, x + s, y);
    ctx.quadraticCurveTo(x + k, y + k, x, y + s); ctx.quadraticCurveTo(x - k, y + k, x - s, y);
    ctx.quadraticCurveTo(x - k, y - k, x, y - s);
    ctx.fill();
    ctx.globalAlpha = a * 0.7;
    ctx.drawImage(dot, x - s * 1.6, y - s * 1.6, s * 3.2, s * 3.2);
  }

  function frame(now) {
    const time = (now - t0) / 1000;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const turns = 3.2;
    for (let rb = 0; rb < RIBBONS; rb++) {
      for (let i = 0; i < PER; i++) {
        const k = i / PER; // 0 top → 1 bottom
        const ang = k * turns * Math.PI * 2 - time * (0.75 + rb * 0.1) + rb * Math.PI;
        const r = (TREE.rTop + (TREE.rBottom - TREE.rTop) * k) * w;
        const x = TREE.cx * w + Math.cos(ang) * r;
        const y = (TREE.top + (TREE.bottom - TREE.top) * k) * h + Math.sin(ang) * r * TREE.tilt;
        const front = Math.sin(ang); // >0 in front of the tree
        const head = 0.5 + 0.5 * Math.sin(k * 18 - time * 3 + rb);
        const a = (front > 0 ? 0.35 + 0.35 * front : 0.08) * (0.5 + 0.5 * head);
        const s = (front > 0 ? 5 : 3) * (0.7 + 0.6 * head) * Math.max(0.6, w / 520);
        ctx.globalAlpha = a;
        ctx.drawImage(dot, x - s, y - s, s * 2, s * 2);
      }
    }
    // bright comets travelling down the spiral, each with a fading tail
    const pos = (k, rb) => {
      const ang = k * turns * Math.PI * 2 - time * (0.75 + rb * 0.1) + rb * Math.PI;
      const r = (TREE.rTop + (TREE.rBottom - TREE.rTop) * k) * w;
      return [TREE.cx * w + Math.cos(ang) * r, (TREE.top + (TREE.bottom - TREE.top) * k) * h + Math.sin(ang) * r * TREE.tilt, Math.sin(ang)];
    };
    const scale = Math.max(0.7, w / 480);
    for (let rb = 0; rb < RIBBONS; rb++) {
      for (let j = 0; j < 4; j++) {
        const head = (time * 0.07 + j / 4 + rb * 0.13) % 1;
        for (let q = 0; q < 16; q++) {
          const k = head - q * 0.006;
          if (k < 0) break;
          const [x, y, front] = pos(k, rb);
          const fade = 1 - q / 16;
          ctx.globalAlpha = (front > 0 ? 1 : 0.25) * fade;
          const s = (q === 0 ? 11 : 7 * fade + 2) * scale * (front > 0 ? 1 : 0.6);
          ctx.drawImage(dot, x - s, y - s, s * 2, s * 2);
        }
      }
    }
    // twinkling sparkles
    const dt = 1 / 60;
    sparkles.forEach((p, i) => {
      p.age += reduced ? 0 : dt;
      if (p.age > p.life) sparkles[i] = newSpark();
      if (p.age < 0) return;
      const a = Math.sin((p.age / p.life) * Math.PI);
      spark(p.x * w, p.y * h, p.size * 7 * Math.max(0.7, w / 480), a);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (visible && !reduced) raf = requestAnimationFrame(frame);
  }

  resize();
  new ResizeObserver(() => { resize(); if (!raf || reduced) frame(performance.now()); }).observe(host);
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting && !document.hidden;
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible) raf = requestAnimationFrame(frame);
  }).observe(host);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (visible && !reduced) raf = requestAnimationFrame(frame);
  });
  frame(performance.now());
}
