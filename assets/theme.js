/* ============================================================
   House of Yeshua — theme.js
   Cart Drawer · Mobile Menu · Quick View · Qty Updates
   ============================================================ */

(function () {
  'use strict';

  /* ── Helpers ─────────────────────────────────────────────── */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const on = (el, ev, fn) => el && el.addEventListener(ev, fn);

  /* ── Cart state ──────────────────────────────────────────── */
  let cartOpen = false;

  function updateCartCount(count) {
    $$('[data-cart-count]').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? '' : 'none';
    });
  }

  async function fetchCart() {
    try {
      const res = await fetch('/cart.js');
      return await res.json();
    } catch { return null; }
  }

  async function refreshCartDrawer() {
    const cart = await fetchCart();
    if (!cart) return;
    updateCartCount(cart.item_count);
    renderCartItems(cart);
    updateCartTotals(cart);
  }

  function renderCartItems(cart) {
    const list = $('[data-cart-items]');
    const empty = $('[data-cart-empty]');
    const footer = $('[data-cart-footer]');
    if (!list) return;

    if (cart.item_count === 0) {
      list.innerHTML = '';
      if (empty) empty.hidden = false;
      if (footer) footer.hidden = true;
      return;
    }

    if (empty) empty.hidden = true;
    if (footer) footer.hidden = false;

    list.innerHTML = cart.items.map(item => `
      <div class="cart-item" data-key="${item.key}">
        <img src="${item.image}" alt="${item.title}" width="80" height="80" loading="lazy">
        <div class="cart-item__details">
          <p class="cart-item__title">${item.product_title}</p>
          ${item.variant_title !== 'Default Title' ? `<p class="cart-item__variant">${item.variant_title}</p>` : ''}
          <div class="cart-item__qty">
            <button class="qty-btn" data-change="-1" data-key="${item.key}" aria-label="Decrease">−</button>
            <span class="qty-num">${item.quantity}</span>
            <button class="qty-btn" data-change="1" data-key="${item.key}" aria-label="Increase">+</button>
          </div>
        </div>
        <div class="cart-item__right">
          <p class="cart-item__price">${formatMoney(item.final_line_price)}</p>
          <button class="cart-item__remove" data-key="${item.key}" aria-label="Remove">✕</button>
        </div>
      </div>
    `).join('');

    // wire qty + remove buttons
    $$('.qty-btn', list).forEach(btn => {
      on(btn, 'click', () => changeQty(btn.dataset.key, parseInt(btn.dataset.change, 10)));
    });
    $$('.cart-item__remove', list).forEach(btn => {
      on(btn, 'click', () => removeItem(btn.dataset.key));
    });
  }

  function updateCartTotals(cart) {
    const total = $('[data-cart-total]');
    if (total) total.textContent = formatMoney(cart.total_price);
  }

  function formatMoney(cents) {
    return '£' + (cents / 100).toFixed(2);
  }

  async function changeQty(key, delta) {
    const list = $('[data-cart-items]');
    const item = list && list.querySelector(`[data-key="${key}"] .qty-num`);
    const currentQty = item ? parseInt(item.textContent, 10) : 1;
    const newQty = Math.max(0, currentQty + delta);
    await updateCartItem(key, newQty);
  }

  async function removeItem(key) {
    await updateCartItem(key, 0);
  }

  async function updateCartItem(key, quantity) {
    try {
      const res = await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key, quantity })
      });
      const cart = await res.json();
      updateCartCount(cart.item_count);
      renderCartItems(cart);
      updateCartTotals(cart);
    } catch (e) { console.error('Cart update failed', e); }
  }

  async function addToCart(variantId, quantity = 1) {
    try {
      const res = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: variantId, quantity })
      });
      if (!res.ok) throw new Error('Add to cart failed');
      await refreshCartDrawer();
      openCart();
    } catch (e) { console.error(e); }
  }

  /* ── Cart drawer open / close ────────────────────────────── */
  function openCart() {
    const drawer = $('[data-cart-drawer]');
    const overlay = $('[data-cart-overlay]');
    if (!drawer) return;
    drawer.classList.add('open');
    if (overlay) overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    cartOpen = true;
    refreshCartDrawer();
  }

  function closeCart() {
    const drawer = $('[data-cart-drawer]');
    const overlay = $('[data-cart-overlay]');
    if (drawer) drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
    cartOpen = false;
  }

  /* ── Mobile menu ─────────────────────────────────────────── */
  function initMobileMenu() {
    const toggle = $('[data-menu-toggle]');
    const nav = $('[data-mobile-nav]');
    if (!toggle || !nav) return;

    on(toggle, 'click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });

    // close on outside tap
    on(document, 'click', e => {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

  /* ── Quick view ──────────────────────────────────────────── */
  function initQuickView() {
    const modal = $('[data-qv-modal]');
    const overlay = $('[data-qv-overlay]');
    if (!modal) return;

    function openQV() {
      modal.classList.add('show');
      if (overlay) overlay.classList.add('show');
      document.body.style.overflow = 'hidden';
    }

    function closeQV() {
      modal.classList.remove('show');
      if (overlay) overlay.classList.remove('show');
      document.body.style.overflow = '';
    }

    on($('[data-qv-close]', modal), 'click', closeQV);
    on(overlay, 'click', closeQV);
    on(document, 'keydown', e => { if (e.key === 'Escape') closeQV(); });

    // wire quick-view trigger buttons
    document.addEventListener('click', async e => {
      const btn = e.target.closest('[data-quick-view]');
      if (!btn) return;
      const productId = btn.dataset.productId;
      if (!productId) return;

      const body = $('[data-qv-body]', modal);
      if (body) body.innerHTML = '<p style="padding:40px;text-align:center">Loading…</p>';
      openQV();

      try {
        const res = await fetch(`/products/${productId}.js`);
        const product = await res.json();
        const variant = product.variants[0];

        body.innerHTML = `
          <div class="qv-layout">
            <div class="qv-image">
              <img src="${product.featured_image}" alt="${product.title}" width="300" height="300" style="width:100%;object-fit:cover;">
            </div>
            <div class="qv-info">
              <h2 class="qv-title">${product.title}</h2>
              <p class="qv-price">${formatMoney(variant.price)}</p>
              ${product.variants.length > 1 ? `
                <label for="qv-variant" class="sr-only">Variant</label>
                <select id="qv-variant" class="qv-select">
                  ${product.variants.map(v => `<option value="${v.id}">${v.title}</option>`).join('')}
                </select>
              ` : `<input type="hidden" id="qv-variant" value="${variant.id}">`}
              <button class="btn btn--primary qv-atc" data-product-id="${productId}">Add to Bag</button>
              <a href="/products/${product.handle}" class="qv-full-link">View full details →</a>
            </div>
          </div>
        `;

        on($('.qv-atc', body), 'click', async () => {
          const sel = $('#qv-variant', body);
          await addToCart(sel.value, 1);
          closeQV();
        });
      } catch (err) {
        body.innerHTML = '<p style="padding:40px;text-align:center">Could not load product.</p>';
      }
    });
  }

  /* ── Announcement bar ticker ─────────────────────────────── */
  function initTicker() {
    const tickers = $$('[data-ticker-track]');
    tickers.forEach(track => {
      const clone = track.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.parentElement.appendChild(clone);
    });
  }

  /* ── Sticky header shadow ────────────────────────────────── */
  function initStickyHeader() {
    const header = $('[data-site-header]');
    if (!header) return;
    const obs = new IntersectionObserver(([e]) => {
      header.classList.toggle('scrolled', !e.isIntersecting);
    }, { rootMargin: '-1px 0px 0px 0px', threshold: [1] });

    const sentinel = document.createElement('div');
    sentinel.style.height = '1px';
    document.body.prepend(sentinel);
    obs.observe(sentinel);
  }

  /* ── Add-to-cart buttons on product pages ────────────────── */
  function initProductForms() {
    $$('[data-atc-form]').forEach(form => {
      on(form, 'submit', async e => {
        e.preventDefault();
        const variantInput = form.querySelector('[name="id"]');
        if (!variantInput) return;
        const btn = form.querySelector('[type="submit"]');
        if (btn) { btn.disabled = true; btn.textContent = 'Adding…'; }
        await addToCart(variantInput.value, 1);
        if (btn) { btn.disabled = false; btn.textContent = 'Add to Bag'; }
      });
    });
  }

  /* ── Init ────────────────────────────────────────────────── */
  function init() {
    // Cart toggle
    on($('[data-cart-toggle]'), 'click', () => cartOpen ? closeCart() : openCart());
    on($('[data-cart-close]'), 'click', closeCart);
    on($('[data-cart-overlay]'), 'click', closeCart);
    on(document, 'keydown', e => { if (e.key === 'Escape' && cartOpen) closeCart(); });

    initMobileMenu();
    initQuickView();
    initTicker();
    initStickyHeader();
    initProductForms();
    refreshCartDrawer(); // sync count on load
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // expose addToCart globally for inline buttons
  window.HOY = { addToCart, openCart, closeCart };
})();
