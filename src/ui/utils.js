/** Tiny shared helpers. */

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  new URLSearchParams(location.search).has('reducedmotion');

export function escapeHTML(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** localStorage that never throws (private mode, disabled storage, quota). */
export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(`nsv:${key}`);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`nsv:${key}`, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try { localStorage.removeItem(`nsv:${key}`); } catch { /* ignore */ }
  },
};

export const icon = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

/**
 * Open a native <dialog> as a modal: focus goes inside, Esc closes,
 * clicking the backdrop closes, and focus returns to the opener.
 */
export function openDialog(dialog, opener = document.activeElement) {
  if (!dialog.open) dialog.showModal();
  document.documentElement.style.overflow = 'hidden';
  const restore = () => {
    document.documentElement.style.overflow = '';
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    dialog.removeEventListener('close', restore);
  };
  dialog.addEventListener('close', restore);
  const first = dialog.querySelector('[data-autofocus]') || dialog.querySelector('button, [href], input, textarea');
  first?.focus();
}

export function wireDialog(dialog) {
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
    if (e.target.closest('[data-close]')) dialog.close();
  });
}

/** Animated window scroll that respects reduced motion and user interruption. */
export function scrollToY(y, duration = 1600) {
  return new Promise((resolve) => {
    if (prefersReducedMotion()) {
      window.scrollTo({ top: y, behavior: 'instant' });
      return resolve();
    }
    if (window.__lenis) {
      window.__lenis.scrollTo(y, {
        duration: duration / 1000,
        easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
        onComplete: () => resolve(true),
      });
      return;
    }
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    const start = window.scrollY;
    const dist = y - start;
    const t0 = performance.now();
    let cancelled = false;
    const cancel = () => (cancelled = true);
    window.addEventListener('wheel', cancel, { passive: true, once: true });
    window.addEventListener('touchstart', cancel, { passive: true, once: true });
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      if (!cancelled) window.scrollTo(0, start + dist * ease(t));
      if (t < 1 && !cancelled) requestAnimationFrame(step);
      else {
        html.style.scrollBehavior = prev;
        window.removeEventListener('wheel', cancel);
        window.removeEventListener('touchstart', cancel);
        resolve(!cancelled);
      }
    };
    requestAnimationFrame(step);
  });
}
