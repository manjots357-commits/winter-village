import { $, icon, escapeHTML, openDialog, wireDialog } from './utils.js';

/**
 * Festival events with category filters and a ticket-request dialog.
 * Requests open in the visitor's email app addressed to SITE.contactEmail.
 * Every event can also be added to the visitor's calendar (.ics).
 */
export function initSchedule(events, categories, { email = '', year = new Date().getFullYear() } = {}) {
  const filters = $('[data-event-filters]');
  const list = $('[data-event-list]');
  const status = $('[data-event-status]');
  const dialog = $('[data-reserve-dialog]');
  const body = $('[data-reserve-body]');
  wireDialog(dialog);
  let active = 'all';

  const count = (id) => (id === 'all' ? events.length : events.filter((e) => e.category === id).length);
  filters.innerHTML = categories
    .map((c) => `<button type="button" class="filter" data-filter="${c.id}" aria-pressed="${c.id === active}">${escapeHTML(c.label)}<span class="count">${count(c.id)}</span></button>`)
    .join('');

  const minutes = (e) => {
    const [, h = '0', m = '0', ap = 'am'] = e.time.match(/(\d+):(\d+)\s*(am|pm)/i) || [];
    return ((+h % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0)) * 60 + +m;
  };
  const dayNum = (e) => parseInt(e.day.match(/\d+/)?.[0] || '0', 10);
  const key = (e) => dayNum(e) * 1440 + minutes(e);

  function render() {
    const shown = (active === 'all' ? [...events] : events.filter((e) => e.category === active)).sort((a, b) => key(a) - key(b));
    list.innerHTML = shown
      .map((e, i) => `
        <li class="event" style="--i:${i}">
          <p class="event__when"><span class="event__day">${escapeHTML(e.day)}</span><span class="event__time">${escapeHTML(e.time)}</span></p>
          <div class="event__main">
            <h3>${escapeHTML(e.title)}</h3>
            <p>${escapeHTML(e.body)}</p>
            <div class="event__meta">
              <span>${icon('i-pin')} ${escapeHTML(e.place)}</span>
              <span class="tag tag--${e.category}">${escapeHTML(e.category)}</span>
            </div>
            <button type="button" class="btn btn--outline-gold btn--sm event__cta" data-reserve="${e.id}">
              ${icon('i-ticket')} ${email ? 'Reserve Tickets' : 'Add to Calendar'}<span class="sr-only">: ${escapeHTML(e.title)}</span>
            </button>
          </div>
        </li>`)
      .join('');
    const label = categories.find((c) => c.id === active)?.label.toLowerCase();
    status.textContent = `Showing ${shown.length} ${active === 'all' ? '' : label + ' '}events.`;
  }

  function ics(e) {
    const pad = (n) => String(n).padStart(2, '0');
    const m = minutes(e);
    const d = dayNum(e);
    const start = `${year}12${pad(d)}T${pad(Math.floor(m / 60))}${pad(m % 60)}00`;
    const endM = m + 90;
    const end = `${year}12${pad(d)}T${pad(Math.floor(endM / 60) % 24)}${pad(endM % 60)}00`;
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Winter Village//Festival//EN', 'BEGIN:VEVENT',
      `UID:${e.id}-${year}@winter-village`, `DTSTART;TZID=Asia/Kolkata:${start}`, `DTEND;TZID=Asia/Kolkata:${end}`,
      `SUMMARY:${e.title} — Winter Village`, `LOCATION:${e.place}, Winter Village`, `DESCRIPTION:${e.body}`,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  function openReserve(id, opener) {
    const e = events.find((x) => x.id === id);
    body.innerHTML = `
      <div class="modal__head">
        <h2 class="h3" id="reserve-title">${escapeHTML(e.title)}</h2>
        <button class="icon-btn" type="button" data-close aria-label="Close">${icon('i-close')}</button>
      </div>
      <form class="reserve" data-reserve-form>
        <p class="reserve__when">${icon('i-clock')} ${escapeHTML(e.day)} · ${escapeHTML(e.time)} · ${escapeHTML(e.place)}</p>
        <p>${escapeHTML(e.body)}</p>
        ${email ? `
        <div class="field">
          <label for="r-party">Number of guests</label>
          <div class="qty qty--lg">
            <button type="button" class="qty__btn" data-step="-1" aria-label="One fewer guest">${icon('i-minus')}</button>
            <input id="r-party" class="qty__input" name="party" type="number" min="1" max="12" value="2" inputmode="numeric" />
            <button type="button" class="qty__btn" data-step="1" aria-label="One more guest">${icon('i-plus')}</button>
          </div>
        </div>
        <div class="field"><label for="r-name">Your name</label><input id="r-name" name="name" autocomplete="name" required /></div>` : ''}
        <div class="reserve__actions">
          ${email ? `<button type="submit" class="btn btn--gold">${icon('i-ticket')} Request Tickets</button>` : ''}
          <button type="button" class="btn ${email ? 'btn--ghost' : 'btn--gold'}" data-ics>Add to Calendar</button>
        </div>
        <p class="field__hint" data-reserve-out aria-live="polite"></p>
      </form>`;
    const form = $('[data-reserve-form]', body);
    const out = $('[data-reserve-out]', body);
    form.addEventListener('click', (ev) => {
      const s = ev.target.closest('[data-step]');
      if (s) {
        const inp = form.elements.party;
        inp.value = Math.min(12, Math.max(1, (+inp.value || 1) + +s.dataset.step));
      }
      if (ev.target.closest('[data-ics]')) {
        const url = URL.createObjectURL(new Blob([ics(e)], { type: 'text/calendar' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${e.id}-winter-village.ics`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        out.textContent = 'Added — open the downloaded file to save it to your calendar.';
      }
    });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const name = form.elements.name.value.trim();
      if (!name) { out.textContent = 'Please add your name.'; form.elements.name.focus(); return; }
      const party = Math.min(12, Math.max(1, +form.elements.party.value || 1));
      const text = `Ticket request — ${e.title}\n${e.day}, ${e.time} · ${e.place}\nGuests: ${party}\nName: ${name}\n\nPhone:`;
      location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Tickets: ${e.title} (${e.day})`)}&body=${encodeURIComponent(text)}`;
      out.textContent = `Your request for ${party} ${party === 1 ? 'guest' : 'guests'} is ready in your email app. Press send and we’ll confirm your tickets by reply.`;
    });
    openDialog(dialog, opener);
  }

  filters.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-filter]');
    if (!b) return;
    active = b.dataset.filter;
    filters.querySelectorAll('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
  });
  list.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-reserve]');
    if (b) openReserve(b.dataset.reserve, b);
  });
  render();
}
