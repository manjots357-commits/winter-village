import { $, prefersReducedMotion, scrollToY } from './utils.js';
import { createAmbience } from './audio.js';
import { snowState } from './snow.js';

function webglAvailable() {
  if (new URLSearchParams(location.search).has('nowebgl')) return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    return !!gl;
  } catch {
    return false;
  }
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function initHero() {
  const root = document.documentElement;
  const hero = $('[data-hero]');
  const stage = $('[data-stage]', hero);
  const reduced = prefersReducedMotion();
  const mobile = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  if (reduced) root.classList.add('reduce-motion');

  let scene = null;
  let inView = true;
  let snowOn = snowState.on;
  let progress = 0;

  /* ── Scroll → camera progress ─────────────────────────── */
  let ticking = false;
  function measure() {
    ticking = false;
    const total = hero.offsetHeight - window.innerHeight;
    progress = clamp01(-hero.getBoundingClientRect().top / Math.max(1, total));
    hero.style.setProperty('--hero-p', progress.toFixed(4));
    hero.style.setProperty('--hero-vis', progress > 0.34 ? 'hidden' : 'visible');
    hero.style.setProperty('--arrive', (smooth(0.7, 0.9, progress)).toFixed(3));
    scene?.setProgress(progress);
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(measure); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { scene?.resize(); onScroll(); });
  measure();

  /* ── "Enter the Village": glide down the path to the tree ── */
  $('[data-enter]', hero).addEventListener('click', async (e) => {
    e.preventDefault();
    const end = hero.offsetTop + hero.offsetHeight - window.innerHeight;
    const completed = await scrollToY(end, 2600);
    if (completed !== false) scene?.celebrate();
    $('[data-countdown-title]')?.focus({ preventScroll: true });
  });

  /* ── Render loop management ───────────────────────────── */
  const wantsLoop = () => inView && !document.hidden && (!reduced || snowOn);
  function syncLoop() {
    if (!scene) return;
    if (wantsLoop()) scene.start();
    else { scene.stop(); scene.renderOnce(); }
  }
  new IntersectionObserver(([en]) => { inView = en.isIntersecting; syncLoop(); }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', syncLoop);

  /* ── 3D scene or designed static fallback ─────────────── */
  function useFallback() {
    root.classList.remove('has-webgl');
    root.classList.add('no-webgl');
    const box = $('[data-css-snow]', hero);
    const n = mobile ? 40 : 80;
    let html = '';
    for (let i = 0; i < n; i++) {
      const size = 2 + Math.random() * 4;
      html += `<span class="flake" style="left:${Math.random() * 100}%;width:${size}px;height:${size}px;opacity:${0.35 + Math.random() * 0.55};animation-duration:${8 + Math.random() * 10}s;animation-delay:-${Math.random() * 18}s;--drift:${(Math.random() - 0.5) * 120}px"></span>`;
    }
    box.innerHTML = html;
    root.classList.toggle('snow-paused', !snowOn);
  }

  if (webglAvailable()) {
    root.classList.add('has-webgl');
    import('../scene/village.js')
      .then(({ createVillage }) => {
        scene = createVillage(stage, {
          mobile,
          reducedMotion: reduced,
          onReady: () => {
            stage.querySelector('canvas')?.classList.add('is-ready');
            stage.classList.add('is-ready');
          },
        });
        scene.setSnow(snowOn);
        scene.setProgress(progress);
        syncLoop();
        if (!mobile && !reduced) {
          hero.addEventListener('pointermove', (e) => {
            scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
          });
        }
        window.__village = scene; // handy for debugging in the console
      })
      .catch((err) => {
        console.warn('3D village unavailable, showing illustrated fallback.', err);
        useFallback();
      });
  } else {
    useFallback();
  }

  /* ── Snow control ─────────────────────────────────────── */
  const snowBtn = $('[data-snow-toggle]', hero);
  const renderSnowBtn = () => {
    snowBtn.querySelector('[data-label]').textContent = snowOn ? 'Pause snow' : 'Let it snow';
    snowBtn.querySelector('use').setAttribute('href', snowOn ? '#i-pause' : '#i-snow');
  };
  snowBtn.addEventListener('click', () => snowState.set(!snowOn));
  snowState.subscribe((on) => {
    snowOn = on;
    scene?.setSnow(on);
    renderSnowBtn();
    syncLoop();
  });

  /* ── Sound control (always starts muted) ──────────────── */
  const soundBtn = $('[data-sound-toggle]', hero);
  let ambience = null;
  soundBtn.addEventListener('click', async () => {
    ambience ??= createAmbience();
    const on = !ambience.playing;
    soundBtn.querySelector('[data-label]').textContent = on ? 'Mute sound' : 'Play sound';
    soundBtn.querySelector('use').setAttribute('href', on ? '#i-sound-off' : '#i-sound-on');
    soundBtn.classList.toggle('is-on', on);
    try {
      if (on) await ambience.play(); else await ambience.pause();
    } catch (err) {
      console.warn('Audio unavailable', err);
    }
  });
}
