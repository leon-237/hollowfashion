import { loadConfig, loadProducts, money, toMinor, getCart, saveCart, renderHeader, escapeHtml, makeReference, saveOrder } from './common.js';

const linesEl = document.getElementById('cart-lines');
const totalsEl = document.getElementById('totals');
const form = document.getElementById('checkout');
const errorEl = document.getElementById('form-error');
const submitBtn = document.getElementById('submit');
const addressFields = document.getElementById('address-fields');

let config;
let catalogue = new Map();

const shippingFor = (subtotal, method) => {
  if (method === 'pickup') return 0;
  return subtotal >= toMinor(config.shipping.freeOverPrice) ? 0 : toMinor(config.shipping.standardPrice);
};

// Lignes du panier avec les données du catalogue (prix et stock lus dans data/products.json).
const enrichedLines = () =>
  getCart()
    .map((line) => ({ ...line, product: catalogue.get(line.slug) }))
    .filter((l) => l.product);

const selectedShipping = () => form.elements.shippingMethod.value;

function renderTotals() {
  const lines = enrichedLines();
  const subtotal = lines.reduce((sum, l) => sum + toMinor(l.product.price) * l.quantity, 0);
  const shipping = shippingFor(subtotal, selectedShipping());
  totalsEl.innerHTML = `
    <div><span>Sous-total</span><span>${money(subtotal, config)}</span></div>
    <div><span>Livraison</span><span>${shipping === 0 ? 'Offerte / retrait' : money(shipping, config)}</span></div>
    <div class="grand"><span>Total</span><span>${money(subtotal + shipping, config)}</span></div>`;
}

function renderCart() {
  const lines = enrichedLines();
  // Retire du panier les produits qui n'existent plus dans le catalogue.
  if (lines.length !== getCart().length) saveCart(lines.map(({ slug, quantity }) => ({ slug, quantity })));

  if (lines.length === 0) {
    linesEl.innerHTML = '<p class="muted">Votre panier est vide.</p><a class="btn secondary" href="index.html">Voir le catalogue</a>';
    totalsEl.innerHTML = '';
    submitBtn.disabled = true;
    return;
  }
  submitBtn.disabled = false;

  linesEl.innerHTML = lines.map(({ slug, quantity, product }) => `
    <div class="cart-line">
      <img src="${escapeHtml(product.image || 'images/placeholder.svg')}" alt="">
      <div>
        <strong>${escapeHtml(product.name)}</strong>
        <div class="muted">${money(toMinor(product.price), config)} l'unité</div>
        <div class="qty">
          <button class="secondary small" data-act="dec" data-slug="${escapeHtml(slug)}" aria-label="Diminuer">−</button>
          <input type="number" min="1" max="${Math.max(1, Math.min(99, product.stock))}" value="${quantity}" data-slug="${escapeHtml(slug)}" aria-label="Quantité">
          <button class="secondary small" data-act="inc" data-slug="${escapeHtml(slug)}" aria-label="Augmenter">+</button>
        </div>
      </div>
      <div style="text-align:right">
        <strong>${money(toMinor(product.price) * quantity, config)}</strong><br>
        <button class="secondary small" data-act="remove" data-slug="${escapeHtml(slug)}" style="margin-top:.4rem">Retirer</button>
      </div>
    </div>`).join('');
  renderTotals();
}

function updateLine(slug, change) {
  const cart = getCart();
  const line = cart.find((l) => l.slug === slug);
  if (!line) return;
  if (change === 'remove') cart.splice(cart.indexOf(line), 1);
  else line.quantity = change;
  saveCart(cart);
  renderCart();
}

linesEl.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-act]');
  if (!btn) return;
  const slug = btn.dataset.slug;
  const line = getCart().find((l) => l.slug === slug);
  const stock = catalogue.get(slug)?.stock ?? 99;
  if (!line) return;
  if (btn.dataset.act === 'inc') updateLine(slug, Math.min(99, stock, line.quantity + 1));
  if (btn.dataset.act === 'dec') updateLine(slug, Math.max(1, line.quantity - 1));
  if (btn.dataset.act === 'remove') updateLine(slug, 'remove');
});

linesEl.addEventListener('change', (event) => {
  if (!event.target.matches('input[type=number]')) return;
  const slug = event.target.dataset.slug;
  const stock = catalogue.get(slug)?.stock ?? 99;
  const qty = Math.max(1, Math.min(99, stock, Number.parseInt(event.target.value, 10) || 1));
  updateLine(slug, qty);
});

form.addEventListener('change', (event) => {
  if (event.target.name === 'shippingMethod') {
    addressFields.style.display = selectedShipping() === 'pickup' ? 'none' : '';
    renderTotals();
  }
});

function renderShipping() {
  const free = toMinor(config.shipping.freeOverPrice);
  const delivery = free
    ? `Offerte dès ${money(free, config)} d'achat, sinon ${money(toMinor(config.shipping.standardPrice), config)}`
    : money(toMinor(config.shipping.standardPrice), config);
  document.getElementById('shipping-options').innerHTML = `
    <label class="radio-row"><input type="radio" name="shippingMethod" value="delivery" checked>
      <span><b>Livraison à domicile</b><span class="muted">${delivery}</span></span></label>
    <label class="radio-row"><input type="radio" name="shippingMethod" value="pickup">
      <span><b>Retrait</b><span class="muted">Gratuit, sur rendez-vous après confirmation</span></span></label>`;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  errorEl.innerHTML = '';
  const data = Object.fromEntries(new FormData(form).entries());
  const lines = enrichedLines();
  const fail = (message) => { errorEl.innerHTML = `<div class="error">${escapeHtml(message)}</div>`; };

  if (!data.name?.trim()) return fail('Le nom est obligatoire.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || '')) return fail('Adresse e-mail invalide.');
  if ((data.phone || '').trim().length < 6) return fail('Numéro de téléphone invalide.');
  if (data.shippingMethod === 'delivery' && !(data.address?.trim() && data.city?.trim() && data.postcode?.trim())) {
    return fail("L'adresse de livraison est incomplète.");
  }
  if (lines.length === 0) return fail('Votre panier est vide.');

  const subtotal = lines.reduce((sum, l) => sum + toMinor(l.product.price) * l.quantity, 0);
  const shipping = shippingFor(subtotal, data.shippingMethod);
  const order = {
    reference: makeReference(),
    createdAt: new Date().toISOString(),
    status: 'pending_payment',
    customer: {
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      address: data.shippingMethod === 'delivery' ? `${data.address.trim()}, ${data.postcode.trim()} ${data.city.trim()}` : 'Retrait',
    },
    shippingMethod: data.shippingMethod,
    items: lines.map((l) => ({ name: l.product.name, quantity: l.quantity, unitPriceMinor: toMinor(l.product.price) })),
    subtotalMinor: subtotal,
    shippingMinor: shipping,
    totalMinor: subtotal + shipping,
  };

  saveOrder(order);
  saveCart([]);
  window.location.href = `order.html?ref=${encodeURIComponent(order.reference)}`;
});

async function init() {
  config = await loadConfig();
  renderHeader(config);
  document.title = `Panier — ${config.shopName}`;
  catalogue = new Map((await loadProducts()).map((p) => [p.slug, p]));
  renderShipping();
  renderCart();
  window.addEventListener('cart-changed', () => { if (catalogue.size) renderTotals(); });
}

init().catch((err) => {
  linesEl.innerHTML = `<div class="error">Impossible de charger le panier (${escapeHtml(err.message)}).</div>`;
});
