import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $$, prefersReducedMotion } from './utils.js';

/**
 * Smooth scrolling (Lenis) + theatrical entrance animations (GSAP
 * ScrollTrigger). Everything is skipped under reduced motion, and content
 * is never hidden unless this module is running.
 */
export function initMotion() {
  if (prefersReducedMotion()) {
    $$('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => 1 - Math.pow(1 - t, 3.2),
    smoothWheel: true,
    anchors: { offset: -84 },
  });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Pause smooth scrolling while a dialog is open
  $$('dialog').forEach((d) => {
    d.setAttribute('data-lenis-prevent', '');
    new MutationObserver(() => (d.open ? lenis.stop() : lenis.start())).observe(d, { attributes: true, attributeFilter: ['open'] });
  });

  const ease = 'power3.out';

  // Section headings: eyebrow, title, lede rise in sequence
  $$('.section-head, .story__body > .eyebrow').forEach((head) => {
    const parts = head.matches('.section-head') ? [...head.children].flatMap((c) => (c.matches('div') ? [...c.children] : [c])) : [head];
    gsap.set(parts, { opacity: 0, y: 34 });
    ScrollTrigger.create({
      trigger: head,
      start: 'top 85%',
      once: true,
      onEnter: () => gsap.to(parts, { opacity: 1, y: 0, duration: 1.1, ease, stagger: 0.09 }),
    });
  });

  // Cards and tiles arrive in gentle waves
  const batch = (selector, from = { y: 40, opacity: 0 }) => {
    const els = $$(selector);
    if (!els.length) return;
    gsap.set(els, from);
    ScrollTrigger.batch(els, {
      start: 'top 90%',
      once: true,
      onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, scale: 1, duration: 0.95, ease, stagger: 0.07, overwrite: true }),
    });
  };
  batch('.countdown__unit', { y: 30, opacity: 0, scale: 0.96 });
  batch('.advent__grid > li', { y: 26, opacity: 0, scale: 0.94 });
  batch('.prize, .advent__how li, .advent__card');
  batch('.express__stage', { y: 60, opacity: 0, scale: 0.97 });
  batch('.express__side');
  batch('.schedule__list > li');
  batch('.gifts__grid > li');
  batch('.gallery__grid > li', { y: 40, opacity: 0, scale: 0.97 });
  batch('.studio__form, .studio__preview');
  batch('.acc__item, .contact');

  // Keyboard users: anything focused is revealed at once
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest('.gift, .event, .advent__grid > li, .gallery__grid > li, .acc__item, .express__side, .studio__form, .contact');
    if (el && getComputedStyle(el).opacity !== '1') gsap.to(el, { opacity: 1, y: 0, scale: 1, duration: 0.3, overwrite: true });
  });

  // Story: the image settles while the text rises
  const visual = $$('.story__visual img')[0];
  if (visual) {
    gsap.fromTo(visual, { scale: 1.12, yPercent: -4 }, {
      scale: 1, yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: '.story__visual', start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }
  batch('.story [data-reveal]:not(.story__visual)');
  $$('[data-reveal]').forEach((el) => el.classList.add('is-visible'));

  // Refresh after late layout changes (fonts, lazy images)
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
