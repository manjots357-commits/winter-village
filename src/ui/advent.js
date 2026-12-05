import { $, icon, store, escapeHTML } from './utils.js';
import { now, safeZone, zonedTime, formatInZone } from './time.js';

/**
 * Lucky Window Christmas Draw.
 * 24 shuttered windows; one hides the prize. A visitor picks a number,
 * then comments it on the organiser's post (the site never collects it).
 * On reveal day the winning window opens. If a sealed fingerprint is
 * configured, the page proves the number was fixed in advance.
 *
 * Owner preview of the reveal look:  ?drawpreview=7
 */
const TONES = ['cranberry', 'evergreen', 'midnight', 'gold'];
const N = 24;

async function sha256(text) {
  if (!crypto?.subtle) return '';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function initDraw(draw, tzSetting) {
  const tz = safeZone(tzSetting);
  const grid = $('[data-advent]');
  const card = $('[data-advent-card]');
  const status = $('[data-draw-status]');
  const sealEl = $('[data-draw-seal]');

  const preview = Number(new URLSearchParams(location.search).get('drawpreview'));
  const previewing = Number.isInteger(preview) && preview >= 1 && preview <= N;
  const winning = previewing ? preview : Number.isInteger(draw.winningNumber) ? draw.winningNumber : null;

  const t = now();
  const closesAt = zonedTime(draw.closes, tz);
  const revealAt = zonedTime(draw.reveal, tz);
  const revealed = previewing || (winning !== null && t >= revealAt);
  const closed = revealed || t >= closesAt;
  let pick = store.get('lucky', null);
  if (!(pick >= 1 && pick <= N)) pick = null;

  const when = (ms) => formatInZone(ms, tz);
  const commentLink = draw.commentOn?.url
    ? `<a href="${escapeHTML(draw.commentOn.url)}" target="_blank" rel="noopener">${escapeHTML(draw.commentOn.label)}</a>`
    : `<strong>${escapeHTML(draw.commentOn?.label || 'our post')}</strong>`;

  /* Prize, steps, rules */
  $('[data-draw-prize]').innerHTML = `
    <span class="prize__icon">${icon('i-gift')}</span>
    <div>
      <p class="prize__label">The prize</p>
      <h3 class="prize__title">${escapeHTML(draw.prize.title)}</h3>
      <p class="prize__desc">${escapeHTML(draw.prize.description)}</p>
    </div>`;
  $('[data-draw-steps]').innerHTML = [
    `Tap a window to choose your lucky number, from 1 to 24.`,
    `Comment that number on ${commentLink}${draw.hashtag ? ` with <strong>${escapeHTML(draw.hashtag)}</strong>` : ''} before <strong>${escapeHTML(when(closesAt))}</strong>.`,
    `On <strong>${escapeHTML(when(revealAt))}</strong> the winning window opens. If it’s your number, the prize is yours.`,
  ].map((html, i) => `<li><span>${i + 1}</span><p>${html}</p></li>`).join('');
  $('[data-draw-rules]').innerHTML = draw.rules.map((r) => `<li>${escapeHTML(r)}</li>`).join('');

  /* Board */
  function doorClass(n) {
    const c = ['door', `door--${TONES[(n * 7) % TONES.length]}`];
    if (revealed) c.push('is-open', n === winning ? 'is-winner' : 'is-empty');
    if (n === pick) c.push('is-picked');
    if (closed && !revealed) c.push('is-closed');
    return c.join(' ');
  }
  function doorLabel(n) {
    let l = `Window ${n}`;
    if (revealed) l += n === winning ? ', the winning window' : ', no prize';
    if (n === pick) l += ', your pick';
    return l;
  }
  grid.innerHTML = Array.from({ length: N }, (_, i) => {
    const n = i + 1;
    return `<li>
      <button type="button" class="${doorClass(n)}" data-day="${n}" aria-pressed="${n === pick}" aria-label="${doorLabel(n)}">
        <span class="door__inside" aria-hidden="true">${n === winning && revealed ? icon('i-gift') : icon('i-snow')}</span>
        <span class="door__leaf door__leaf--l" aria-hidden="true"></span>
        <span class="door__leaf door__leaf--r" aria-hidden="true"></span>
        <span class="door__num" aria-hidden="true">${n}</span>
        <span class="door__tag" aria-hidden="true">${n === winning && revealed ? 'Winner' : 'Your pick'}</span>
      </button>
    </li>`;
  }).join('');

  function refreshDoors() {
    grid.querySelectorAll('[data-day]').forEach((b) => {
      const n = +b.dataset.day;
      b.className = doorClass(n);
      b.setAttribute('aria-pressed', String(n === pick));
      b.setAttribute('aria-label', doorLabel(n));
    });
  }

  /* Status line above the board */
  function renderStatus() {
    if (previewing) status.innerHTML = `${icon('i-star')} <span><strong>Preview of the reveal</strong> — not a real result. Remove <code>?drawpreview</code> to go back.</span>`;
    else if (revealed) status.innerHTML = `${icon('i-star')} <span>The draw is complete. Window <strong>${winning}</strong> held the prize.</span>`;
    else if (closed) status.innerHTML = `${icon('i-lock')} <span>Entries are closed. The winning window opens on <strong>${escapeHTML(when(revealAt))}</strong>.</span>`;
    else {
      const days = Math.ceil((closesAt - t) / 86400000);
      status.innerHTML = `${icon('i-clock')} <span>Entries open — <strong>${days} ${days === 1 ? 'day' : 'days'}</strong> left to pick your number.</span>`;
    }
  }

  /* The card under the steps */
  function renderCard({ fresh = false } = {}) {
    card.classList.toggle('is-fresh', fresh);
    if (revealed) {
      const won = pick === winning;
      card.className = `advent__card is-filled${won ? ' is-win' : ''}`;
      card.innerHTML = `
        <span class="advent__card-icon is-num">${winning}</span>
        <div>
          <p class="advent__card-day">${previewing ? 'Preview' : 'The winning window'}</p>
          <h3 class="advent__card-title">${won ? 'That’s your number!' : `Window ${winning} wins`}</h3>
          <p class="advent__card-text">${won
            ? `If you commented ${winning} on the post, watch your messages — we’ll reach out there. We will never ask for payment or passwords.`
            : `The winner is announced on ${commentLink}. Thank you for playing — Merry Christmas from the village.`}</p>
        </div>`;
      return;
    }
    if (!pick) {
      card.className = 'advent__card';
      card.innerHTML = `<p class="advent__card-hint">${icon('i-star')} ${closed ? 'Entries are closed for this year — the reveal is coming soon.' : 'Choose a window on the board to pick your lucky number.'}</p>`;
      return;
    }
    const entry = `My lucky window is ${pick}${draw.hashtag ? ' ' + draw.hashtag : ''}`;
    card.className = `advent__card is-filled${fresh ? ' is-fresh' : ''}`;
    card.innerHTML = `
      <span class="advent__card-icon is-num">${pick}</span>
      <div>
        <p class="advent__card-day">Your lucky number</p>
        <h3 class="advent__card-title">Window ${pick}</h3>
        <p class="advent__card-text">${closed
          ? 'Entries are closed. Fingers crossed for reveal day!'
          : `Now comment <strong>${pick}</strong> on ${commentLink} to enter. Picking it here alone doesn’t enter you.`}</p>
        ${closed ? '' : `<div class="advent__card-actions">
          <button type="button" class="btn btn--gold btn--sm" data-copy-entry>Copy “${escapeHTML(entry)}”</button>
          ${draw.commentOn?.url ? `<a class="btn btn--ghost btn--sm" href="${escapeHTML(draw.commentOn.url)}" target="_blank" rel="noopener">Go to the post</a>` : ''}
        </div>
        <p class="advent__card-note" data-copy-out aria-live="polite"></p>`}
      </div>`;
    card.querySelector('[data-copy-entry]')?.addEventListener('click', async () => {
      const out = card.querySelector('[data-copy-out]');
      try {
        await navigator.clipboard.writeText(entry);
        out.textContent = 'Copied — paste it as your comment.';
      } catch {
        out.textContent = `Copy isn’t available here — just type ${pick} in your comment.`;
      }
    });
  }

  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]');
    if (!b) return;
    const n = +b.dataset.day;
    if (revealed) {
      b.classList.remove('is-shake'); void b.offsetWidth; b.classList.add('is-shake');
      return;
    }
    if (closed) {
      card.className = 'advent__card';
      card.innerHTML = `<p class="advent__card-hint">${icon('i-lock')} Entries are closed — the winning window opens on <strong>${escapeHTML(when(revealAt))}</strong>.</p>`;
      return;
    }
    pick = n;
    store.set('lucky', n);
    refreshDoors();
    renderCard({ fresh: true });
    if (window.matchMedia('(max-width: 900px)').matches) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });

  /* Sealed-draw fingerprint and verification */
  if (draw.sealedFingerprint && !previewing) {
    const fp = draw.sealedFingerprint.toLowerCase();
    const short = `${fp.slice(0, 10)}…${fp.slice(-6)}`;
    sealEl.hidden = false;
    sealEl.innerHTML = `${icon('i-lock')} <span>Sealed draw · fingerprint <code title="${escapeHTML(fp)}">${short}</code>. The winning number was locked in before entries opened.</span>`;
    if (revealed && draw.secretPhrase) {
      sha256(`${winning}:${draw.secretPhrase}`).then((h) => {
        sealEl.innerHTML = h === fp
          ? `${icon('i-star')} <span><strong>Verified.</strong> Number ${winning} + the published phrase match the fingerprint <code>${short}</code> shown before the draw.</span>`
          : `${icon('i-lock')} <span>Fingerprint <code>${short}</code> could not be verified with the published phrase.</span>`;
        sealEl.classList.toggle('is-verified', h === fp);
      });
    }
  }

  renderStatus();
  renderCard();
}
