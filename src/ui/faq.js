import { $, icon, escapeHTML } from './utils.js';

export function initFaq(faq) {
  const box = $('[data-faq]');
  box.innerHTML = faq
    .map((f, i) => `
      <div class="acc__item${i === 0 ? ' is-open' : ''}">
        <h3><button type="button" class="acc__btn" id="faq-btn-${i}" aria-expanded="${i === 0}" aria-controls="faq-panel-${i}">
          <span>${escapeHTML(f.q)}</span>${icon('i-down')}
        </button></h3>
        <div class="acc__panel" id="faq-panel-${i}" role="region" aria-labelledby="faq-btn-${i}">
          <div><p>${escapeHTML(f.a)}</p></div>
        </div>
      </div>`)
    .join('');
  // Collapsed panels are made inert so their text can't be tabbed into or read out
  const sync = (btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    const open = btn.getAttribute('aria-expanded') === 'true';
    panel.inert = !open;
    btn.closest('.acc__item').classList.toggle('is-open', open);
  };
  box.querySelectorAll('.acc__btn').forEach(sync);
  box.addEventListener('click', (e) => {
    const btn = e.target.closest('.acc__btn');
    if (!btn) return;
    btn.setAttribute('aria-expanded', String(btn.getAttribute('aria-expanded') !== 'true'));
    sync(btn);
  });
}

/**
 * Contact: the note opens in the visitor's own email app, addressed to
 * SITE.contactEmail. Without an address the contact card is not shown.
 */
export function initContact(email) {
  const box = $('[data-contact]');
  const card = box.closest('.contact');
  if (!email) {
    card.hidden = true;
    card.closest('.faq__layout')?.classList.add('is-solo');
    return;
  }
  box.innerHTML = `
    <p>Questions about the festival, a private evening for your group, or a gift order? Write to the lantern-keepers.</p>
    <form data-contact-form novalidate>
      <div class="field"><label for="c-name">Your name</label><input id="c-name" name="name" autocomplete="name" required /></div>
      <div class="field"><label for="c-msg">Your note</label><textarea id="c-msg" name="message" rows="4" required></textarea></div>
      <button class="btn btn--gold" type="submit">${icon('i-mail')} Send Note</button>
      <p class="field__hint" aria-live="polite" data-contact-out></p>
    </form>`;
  const form = $('[data-contact-form]', box);
  const out = $('[data-contact-out]', box);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    const msg = form.elements.message.value.trim();
    if (!name || !msg) {
      out.textContent = 'Please add your name and a note.';
      (name ? form.elements.message : form.elements.name).focus();
      return;
    }
    location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('A note for Winter Village')}&body=${encodeURIComponent(`${msg}\n\n— ${name}`)}`;
    out.innerHTML = `<span class="contact__success">Thank you, ${escapeHTML(name)}. Your note is ready in your email app — press send and it’s on its way. We usually reply within a day.</span>`;
  });
}
