import { $, $$ } from './utils.js';

export function initNav() {
  const nav = $('[data-nav]');
  const toggle = $('[data-menu-toggle]', nav);
  const menu = $('#mobile-menu');
  const useEl = toggle.querySelector('use');

  const setScrolled = () => nav.classList.toggle('is-scrolled', window.scrollY > 24 || !menu.hidden);
  setScrolled();
  window.addEventListener('scroll', setScrolled, { passive: true });

  const setOpen = (open, { focusToggle = false } = {}) => {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Menu';
    useEl.setAttribute('href', open ? '#i-close' : '#i-menu');
    setScrolled();
    if (open) menu.querySelector('a')?.focus();
    else if (focusToggle) toggle.focus();
  };

  toggle.addEventListener('click', () => setOpen(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) setOpen(false, { focusToggle: true });
  });
  // Close when focus leaves the header entirely
  nav.addEventListener('focusout', (e) => {
    if (!menu.hidden && e.relatedTarget && !nav.contains(e.relatedTarget)) setOpen(false);
  });
  window.matchMedia('(min-width: 1081px)').addEventListener('change', (e) => e.matches && setOpen(false));

  // Highlight the section in view
  const links = $$('.nav__links a');
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        const link = map.get(en.target.id);
        if (!link) return;
        if (en.isIntersecting) {
          links.forEach((l) => l.removeAttribute('aria-current'));
          link.setAttribute('aria-current', 'true');
        }
      });
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}
