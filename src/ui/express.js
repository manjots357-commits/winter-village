import { $, $$, icon, escapeHTML, prefersReducedMotion } from './utils.js';

/**
 * Village Guide — The North Star Express.
 * Line diagram (ARIA tabs) + vintage railway tickets + a 3D snow globe.
 * Details show the instant a stop is chosen; the train animates alongside.
 * Mobile: tickets become swipeable cards under the globe.
 * Reduced motion / no WebGL: static illustrated globe, everything else works.
 */
function webgl() {
  if (new URLSearchParams(location.search).has('nowebgl')) return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function initExpress(stops) {
  const root = $('[data-express]');
  const stage = $('[data-express-stage]', root);
  const line = $('[data-express-line]', root);
  const ticketsBox = $('[data-express-tickets]', root);
  const dots = $('[data-ticket-dots]', root);
  const live = $('[data-express-live]', root);
  const signsBox = $('[data-express-signs]', root);
  const mq = window.matchMedia('(max-width: 900px)');
  const reduced = prefersReducedMotion();
  const ids = stops.map((s) => s.id);
  const byId = Object.fromEntries(stops.map((s) => [s.id, s]));

  let current = ids[0];
  let fromName = 'Village Gate';
  let scene = null;
  const signEls = {};

  /* Line diagram — the stops as stations on a railway line */
  line.innerHTML = stops.map((s, i) => `
    <button type="button" class="line__stop" role="tab" id="line-${s.id}" aria-controls="ticket-${s.id}"
      aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
      <span class="line__dot" aria-hidden="true">${icon('i-train')}</span>
      <span class="line__name">${escapeHTML(s.name)}</span>
    </button>`).join('');

  /* Tickets */
  ticketsBox.innerHTML = stops.map((s, i) => {
    const prev = stops[(i - 1 + stops.length) % stops.length];
    const next = stops[(i + 1) % stops.length];
    const no = String(1225 + i * 37).padStart(4, '0');
    return `
    <article class="ticket${i === 0 ? ' is-active' : ''}" id="ticket-${s.id}" data-stop="${s.id}" role="tabpanel" aria-labelledby="line-${s.id}" tabindex="-1">
      <div class="ticket__main">
        <p class="ticket__brand"><span>The North Star Express</span><span>Admit one</span></p>
        <p class="ticket__route">
          <span><small>From</small><b data-from>Village Gate</b></span>
          <span class="ticket__arrow" aria-hidden="true">${icon('i-train')}</span>
          <span><small>To</small><b>${escapeHTML(s.name)}</b></span>
        </p>
        <p class="ticket__kicker">${escapeHTML(s.kicker)}</p>
        <h3 class="ticket__title">${escapeHTML(s.name)}</h3>
        <dl class="ticket__meta">
          <div><dt>Platform</dt><dd>${i + 1}</dd></div>
          <div class="wide"><dt>Opening</dt><dd>${escapeHTML(s.hours)}</dd></div>
        </dl>
        <p class="ticket__body">${escapeHTML(s.body)}</p>
        <ul class="ticket__list">${s.highlights.map((h) => `<li>${escapeHTML(h)}</li>`).join('')}</ul>
        <div class="ticket__nav">
          <button type="button" class="ticket__btn" data-go="${prev.id}">${icon('i-left')} ${escapeHTML(prev.name)}</button>
          <button type="button" class="ticket__btn" data-go="${next.id}">Next: ${escapeHTML(next.name)} ${icon('i-right')}</button>
        </div>
      </div>
      <div class="ticket__stub" aria-hidden="true">
        <span class="ticket__no">No. ${no}</span>
        <span class="ticket__plat"><small>Platform</small>${i + 1}</span>
        <span class="ticket__valid">Valid every snowy night</span>
        <span class="ticket__stamp"><span>Arrived</span><small>North Star</small></span>
      </div>
    </article>`;
  }).join('');
  dots.innerHTML = stops.map(() => '<span></span>').join('');

  const tabs = $$('[role="tab"]', line);
  const tickets = $$('.ticket', ticketsBox);

  /* Selection — details update instantly; the train follows */
  function select(id, { from = 'tab', focusTab = false } = {}) {
    if (!byId[id]) return;
    const same = id === current;
    if (!same) fromName = byId[current].name;
    current = id;
    tabs.forEach((t) => {
      const on = t.id === `line-${id}`;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focusTab) t.focus();
    });
    tickets.forEach((tk) => {
      const on = tk.dataset.stop === id;
      tk.classList.toggle('is-active', on);
      if (on && !same) {
        tk.querySelector('[data-from]').textContent = fromName;
        tk.classList.remove('is-arrived');
      }
    });
    $$('span', dots).forEach((d, i) => d.classList.toggle('is-on', ids[i] === id));
    Object.entries(signEls).forEach(([sid, el]) => el.classList.toggle('is-active', sid === id));
    if (same) return;
    live.textContent = `Next stop: ${byId[id].name}.`;
    if (scene) scene.travelTo(id);
    else arrive(id);
    if (mq.matches && from !== 'swipe') scrollToTicket(id);
  }

  function arrive(id) {
    const tk = $(`#ticket-${id}`);
    if (id === current) {
      tk?.classList.add('is-arrived');
      live.textContent = `Arrived at ${byId[id].name}.`;
    }
  }

  /* Tabs: click + arrow keys */
  line.addEventListener('click', (e) => {
    const t = e.target.closest('[role="tab"]');
    if (t) select(t.id.replace('line-', ''));
  });
  line.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let n = null;
    if (e.key in map) n = (i + map[e.key] + tabs.length) % tabs.length;
    if (e.key === 'Home') n = 0;
    if (e.key === 'End') n = tabs.length - 1;
    if (n !== null) { e.preventDefault(); select(ids[n], { focusTab: true }); }
  });
  ticketsBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    select(b.dataset.go);
    if (!mq.matches) $(`#ticket-${b.dataset.go}`).focus({ preventScroll: true });
  });

  /* Mobile: swipeable ticket cards */
  let programmatic = 0;
  function scrollToTicket(id) {
    const tk = $(`#ticket-${id}`);
    programmatic = Date.now();
    ticketsBox.scrollTo({ left: tk.offsetLeft - (ticketsBox.clientWidth - tk.clientWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
  }
  let swipeTimer = 0;
  ticketsBox.addEventListener('scroll', () => {
    if (!mq.matches) return;
    clearTimeout(swipeTimer);
    swipeTimer = setTimeout(() => {
      if (Date.now() - programmatic < 900) return;
      const mid = ticketsBox.scrollLeft + ticketsBox.clientWidth / 2;
      let best = tickets[0], bestD = Infinity;
      tickets.forEach((tk) => {
        const d = Math.abs(tk.offsetLeft + tk.clientWidth / 2 - mid);
        if (d < bestD) { bestD = d; best = tk; }
      });
      select(best.dataset.stop, { from: 'swipe' });
    }, 120);
  }, { passive: true });
  const step = (dir) => select(ids[(ids.indexOf(current) + dir + ids.length) % ids.length]);
  $('[data-ticket-prev]', root).addEventListener('click', () => step(-1));
  $('[data-ticket-next]', root).addEventListener('click', () => step(1));
  ticketsBox.addEventListener('keydown', (e) => {
    if (!mq.matches) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  mq.addEventListener('change', () => mq.matches && scrollToTicket(current));

  /* Signposts (HTML labels positioned over the 3D posts) */
  function buildSigns() {
    signsBox.innerHTML = stops.map((s) => `
      <button type="button" class="hotspot${s.id === current ? ' is-active' : ''}" data-sign="${s.id}" tabindex="-1">
        <span class="hotspot__dot"></span>
        <span class="hotspot__tip"><b>${escapeHTML(s.name)}</b><small>${escapeHTML(s.kicker)}</small></span>
      </button>`).join('');
    $$('[data-sign]', signsBox).forEach((b) => { signEls[b.dataset.sign] = b; });
    let tipTimer = 0;
    signsBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sign]');
      if (!b) return;
      select(b.dataset.sign, { from: 'sign' });
      Object.values(signEls).forEach((el) => el.classList.toggle('show-tip', el === b));
      clearTimeout(tipTimer);
      tipTimer = setTimeout(() => b.classList.remove('show-tip'), 2600);
    });
  }

  /* 3D scene, loaded only when the section approaches */
  function boot3D() {
    root.classList.add('is-3d');
    buildSigns();
    import('../scene/express.js')
      .then(({ createExpress }) => {
        scene = createExpress(stage, {
          stops,
          mobile: window.matchMedia('(max-width: 760px), (pointer: coarse)').matches,
          onArrive: arrive,
          onPick: (id) => select(id, { from: 'sign' }),
        });
        scene.setSigns(signEls);
        stage.classList.add('is-ready');
        window.__express = scene;
        let visible = false;
        const sync = () => (visible && !document.hidden ? scene.start() : scene.stop());
        new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }).observe(stage);
        document.addEventListener('visibilitychange', sync);
        new ResizeObserver(() => scene.resize()).observe(stage);
        arrive(current);
      })
      .catch((err) => {
        console.warn('Express globe unavailable, showing illustration.', err);
        root.classList.remove('is-3d');
        root.classList.add('is-static');
        signsBox.innerHTML = '';
        arrive(current);
      });
  }

  if (!reduced && webgl()) {
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { io.disconnect(); boot3D(); }
    }, { rootMargin: '600px 0px' });
    io.observe(root);
  } else {
    root.classList.add('is-static');
    arrive(current);
  }
  $$('span', dots)[0]?.classList.add('is-on');
}
