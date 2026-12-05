import './styles/main.css';
import { SITE, STOPS, EVENTS, EVENT_CATEGORIES, GIFTS, GIFT_FILTERS, GALLERY, DRAW, FAQ } from './data/content.js';
import { $$ } from './ui/utils.js';
import { initNav } from './ui/nav.js';
import { initHero } from './ui/hero.js';
import { initCountdown } from './ui/countdown.js';
import { initDraw } from './ui/advent.js';
import { initSiteSnow } from './ui/snow.js';
import { initMotion } from './ui/motion.js';
import { initExpress } from './ui/express.js';
import { initSchedule } from './ui/schedule.js';
import { initGifts } from './ui/gifts.js';
import { initGallery } from './ui/gallery.js';
import { initStudio } from './ui/studio.js';
import { initFaq, initContact } from './ui/faq.js';

document.documentElement.classList.add('js');

// Each feature boots independently, so one failure never takes the page down.
const boot = (name, fn) => {
  try { fn(); } catch (err) { console.error(`[${name}] failed to start`, err); }
};

boot('nav', initNav);
boot('hero', initHero);
boot('countdown', () => initCountdown(SITE.timezone));
boot('draw', () => initDraw(DRAW, SITE.timezone));
boot('site-snow', initSiteSnow);
boot('express', () => initExpress(STOPS));
boot('schedule', () => initSchedule(EVENTS, EVENT_CATEGORIES, { email: SITE.contactEmail }));
boot('gifts', () => initGifts(GIFTS, GIFT_FILTERS, SITE.contactEmail));
boot('gallery', () => initGallery(GALLERY));
boot('studio', initStudio);
boot('faq', () => initFaq(FAQ));
boot('contact', () => initContact(SITE.contactEmail));

$$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

boot('motion', initMotion);
