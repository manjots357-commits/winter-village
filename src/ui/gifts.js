import { $, $$, icon, escapeHTML, store, openDialog, wireDialog } from './utils.js';

/**
 * Gift shop: filterable product grid, detail dialog, wishlist and a cart.
 * Orders are placed by email to SITE.contactEmail (the visitor's own mail
 * app opens with the order written out); the cart can also be copied.
 */
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const formatINR = (n) => inr.format(n);

export function initGifts(gifts, filtersData, email = '') {
  const grid = $('[data-gift-grid]');
  const filters = $('[data-gift-filters]');
  const status = $('[data-gift-status]');
  const detail = $('[data-gift-dialog]');
  const detailBody = $('[data-gift-dialog-body]');
  const wishDrawer = $('[data-wishlist-dialog]');
  const wishBody = $('[data-wishlist-body]');
  const cartDrawer = $('[data-cart-dialog]');
  const cartBody = $('[data-cart-body]');
  [detail, wishDrawer, cartDrawer].forEach(wireDialog);

  const byId = new Map(gifts.map((g) => [g.id, g]));
  const wish = new Set(store.get('wishlist', []).filter((id) => byId.has(id)));
  const cart = new Map(Object.entries(store.get('cart', {})).filter(([id, q]) => byId.has(id) && q > 0));
  let active = 'all';
  const label = (id) => filtersData.find((f) => f.id === id)?.label || id;
  const saveCart = () => store.set('cart', Object.fromEntries(cart));

  filters.innerHTML = filtersData
    .map((f) => `<button type="button" class="filter" data-filter="${f.id}" aria-pressed="${f.id === active}">${escapeHTML(f.label)}</button>`)
    .join('');

  const heart = (g) => {
    const on = wish.has(g.id);
    return `<button type="button" class="icon-btn heart-btn" data-wish="${g.id}" aria-pressed="${on}" aria-label="Save ${escapeHTML(g.name)} to wishlist">${icon(on ? 'i-heart-fill' : 'i-heart')}</button>`;
  };

  function renderGrid() {
    const shown = active === 'all' ? gifts : gifts.filter((g) => g.tag === active);
    grid.innerHTML = shown
      .map((g, i) => `
        <li class="gift" style="--i:${i}">
          <div class="gift__media">
            <img src="${g.image}" alt="${escapeHTML(g.name)}, studio photograph" loading="lazy" decoding="async" width="900" height="900" />
            ${heart(g)}
          </div>
          <div class="gift__body">
            <p class="gift__tag">${escapeHTML(label(g.tag))}</p>
            <h3 class="gift__name">${escapeHTML(g.name)}</h3>
            <p class="gift__short">${escapeHTML(g.short)}</p>
            <p class="gift__price">${formatINR(g.price)}</p>
            <div class="gift__foot">
              <button type="button" class="btn btn--ghost btn--sm" data-detail="${g.id}">View Details<span class="sr-only">: ${escapeHTML(g.name)}</span></button>
              <button type="button" class="btn btn--gold btn--sm" data-add="${g.id}">${icon('i-bag')} Add to Cart<span class="sr-only">: ${escapeHTML(g.name)}</span></button>
            </div>
          </div>
        </li>`)
      .join('');
    status.textContent = `Showing ${shown.length} gifts${active === 'all' ? '' : ' — ' + label(active)}.`;
  }

  function syncCounts() {
    $$('[data-wish]').forEach((b) => {
      const on = wish.has(b.dataset.wish);
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('use')?.setAttribute('href', on ? '#i-heart-fill' : '#i-heart');
    });
    $$('[data-wishlist-count]').forEach((el) => (el.textContent = wish.size));
    const items = [...cart.values()].reduce((a, b) => a + b, 0);
    $$('[data-cart-count]').forEach((el) => { el.textContent = items; el.classList.toggle('has-items', items > 0); });
    $$('[data-open-cart].cart-btn').forEach((b) => b.setAttribute('aria-label', `Open cart, ${items} ${items === 1 ? 'item' : 'items'}`));
  }

  function toast(msg) {
    let t = $('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.remove('is-on');
    void t.offsetWidth;
    t.classList.add('is-on');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('is-on'), 2400);
  }

  function addToCart(id, qty = 1) {
    cart.set(id, Math.min(20, (cart.get(id) || 0) + qty));
    saveCart();
    syncCounts();
    toast(`${byId.get(id).name} added to your cart`);
    if (cartDrawer.open) renderCart();
  }

  function orderText() {
    const lines = [...cart].map(([id, q]) => { const g = byId.get(id); return `• ${q} × ${g.name} — ${formatINR(g.price * q)}`; });
    const total = [...cart].reduce((s, [id, q]) => s + byId.get(id).price * q, 0);
    return { text: `Winter Village gift order\n\n${lines.join('\n')}\n\nSubtotal: ${formatINR(total)}`, total };
  }

  function renderCart() {
    if (!cart.size) {
      cartBody.innerHTML = `<div class="wishlist__empty">${icon('i-bag')}<p>Your cart is empty.</p><p class="fine-print">Add a gift from the Gift Shop to begin.</p></div>`;
      return;
    }
    const { total } = orderText();
    cartBody.innerHTML = `
      <ul class="cart">${[...cart].map(([id, q]) => { const g = byId.get(id); return `
        <li class="cart__item">
          <img src="${g.image}" alt="" width="72" height="72" />
          <div class="cart__info"><p class="cart__name">${escapeHTML(g.name)}</p><p class="cart__price">${formatINR(g.price)}</p></div>
          <div class="qty" role="group" aria-label="Quantity of ${escapeHTML(g.name)}">
            <button type="button" class="qty__btn" data-dec="${id}" aria-label="One less">${icon('i-minus')}</button>
            <span class="qty__n" aria-live="polite">${q}</span>
            <button type="button" class="qty__btn" data-inc="${id}" aria-label="One more">${icon('i-plus')}</button>
          </div>
        </li>`; }).join('')}
      </ul>
      <div class="cart__summary">
        <p><span>Subtotal</span><strong>${formatINR(total)}</strong></p>
        <p class="fine-print">Gift wrapping included. Delivery and payment are confirmed with you by email.</p>
        <div class="cart__actions">
          ${email ? `<button type="button" class="btn btn--gold" data-place-order>Place Order</button>` : ''}
          <button type="button" class="btn ${email ? 'btn--ghost' : 'btn--gold'}" data-copy-order>Copy order details</button>
        </div>
        <p class="fine-print" data-cart-out aria-live="polite"></p>
      </div>`;
  }

  function openDetail(id, opener) {
    const g = byId.get(id);
    const on = wish.has(id);
    detailBody.innerHTML = `
      <div class="gift-detail__media"><img src="${g.image}" alt="${escapeHTML(g.name)}, studio photograph" width="900" height="900" /></div>
      <button class="icon-btn gift-detail__close" type="button" data-close aria-label="Close details">${icon('i-close')}</button>
      <div class="gift-detail__body">
        <p class="eyebrow">${escapeHTML(label(g.tag))}</p>
        <h2 class="h3" id="gift-dialog-title">${escapeHTML(g.name)}</h2>
        <p class="gift-detail__price">${formatINR(g.price)}</p>
        <p>${escapeHTML(g.body)}</p>
        <p class="gift-detail__meta">Made by ${escapeHTML(g.maker)} · Gift-wrapped by hand</p>
        <div class="actions">
          <button type="button" class="btn btn--gold" data-add="${g.id}" data-autofocus>${icon('i-bag')} Add to Cart</button>
          <button type="button" class="btn btn--ghost" data-wish="${g.id}" aria-pressed="${on}">${icon(on ? 'i-heart-fill' : 'i-heart')} Wishlist</button>
        </div>
      </div>`;
    openDialog(detail, opener);
  }

  function renderWish() {
    const items = [...wish].map((id) => byId.get(id));
    wishBody.innerHTML = items.length
      ? `<ul class="wishlist">${items.map((g) => `
          <li class="wishlist__item">
            <img class="wishlist__thumb" src="${g.image}" alt="" width="52" height="52" />
            <div><p class="wishlist__name">${escapeHTML(g.name)}</p><p class="wishlist__price">${formatINR(g.price)}</p></div>
            <button type="button" class="icon-btn" data-add="${g.id}" aria-label="Add ${escapeHTML(g.name)} to cart">${icon('i-bag')}</button>
            <button type="button" class="icon-btn" data-remove="${g.id}" aria-label="Remove ${escapeHTML(g.name)}">${icon('i-close')}</button>
          </li>`).join('')}</ul>`
      : `<div class="wishlist__empty">${icon('i-heart')}<p>Your wishlist is empty.</p><p class="fine-print">Tap the heart on any gift to keep it here.</p></div>`;
  }

  filters.addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (!b) return;
    active = b.dataset.filter;
    $$('[data-filter]', filters).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderGrid();
    syncCounts();
  });

  document.addEventListener('click', async (e) => {
    const t = e.target;
    const w = t.closest('[data-wish]');
    if (w) {
      const id = w.dataset.wish;
      if (wish.has(id)) wish.delete(id); else wish.add(id);
      store.set('wishlist', [...wish]);
      syncCounts();
      if (wishDrawer.open) renderWish();
      return;
    }
    const a = t.closest('[data-add]');
    if (a) return addToCart(a.dataset.add);
    const d = t.closest('[data-detail]');
    if (d) return openDetail(d.dataset.detail, d);
    const oc = t.closest('[data-open-cart]');
    if (oc) { renderCart(); return openDialog(cartDrawer, oc); }
    const ow = t.closest('[data-open-wishlist]');
    if (ow) { renderWish(); return openDialog(wishDrawer, ow); }
    if (wishDrawer.contains(t)) {
      const r = t.closest('[data-remove]');
      if (r) { wish.delete(r.dataset.remove); store.set('wishlist', [...wish]); syncCounts(); renderWish(); }
      return;
    }
    if (cartDrawer.contains(t)) {
      const inc = t.closest('[data-inc]');
      const dec = t.closest('[data-dec]');
      if (inc || dec) {
        const id = (inc || dec).dataset[inc ? 'inc' : 'dec'];
        const q = (cart.get(id) || 0) + (inc ? 1 : -1);
        if (q <= 0) cart.delete(id); else cart.set(id, Math.min(20, q));
        saveCart(); syncCounts(); renderCart();
        cartBody.querySelector(`[data-${inc ? 'inc' : 'dec'}="${id}"]`)?.focus();
        return;
      }
      const out = cartBody.querySelector('[data-cart-out]');
      if (t.closest('[data-place-order]')) {
        const { text } = orderText();
        location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('Winter Village gift order')}&body=${encodeURIComponent(text + '\n\nName:\nPhone:\nDelivery address:\n')}`;
        out.textContent = 'Your order is ready in your email app — add your details and press send. We reply to confirm delivery and payment.';
      }
      if (t.closest('[data-copy-order]')) {
        try { await navigator.clipboard.writeText(orderText().text); out.textContent = 'Order details copied.'; }
        catch { out.textContent = 'Copy isn’t available in this browser.'; }
      }
    }
  });

  renderGrid();
  syncCounts();
}
