import { api, loadConfig, money, getCart, saveCart, renderHeader, escapeHtml } from './common.js';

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
  return subtotal >= config.shipping.freeOverMinor ? 0 : config.shipping.standardMinor;
};

// Lignes du panier enrichies avec les données du catalogue (prix serveur).
const enrichedLines = () =>
  getCart()
    .map((line) => ({ ...line, product: catalogue.get(line.productId) }))
    .filter((l) => l.product);

const selectedShipping = () => form.elements.shippingMethod.value;

function renderCart() {
  const lines = enrichedLines();
  // Retire du panier les produits devenus indisponibles.
  if (lines.length !== getCart().length) saveCart(lines.map(({ productId, quantity }) => ({ productId, quantity })));

  if (lines.length === 0) {
    linesEl.innerHTML = `<p class="muted">Votre panier est vide.</p><a class="btn secondary" href="/">Voir le catalogue</a>`;
    totalsEl.innerHTML = '';
    submitBtn.disabled = true;
    return;
  }
  submitBtn.disabled = false;

  linesEl.innerHTML = lines
    .map(({ productId, quantity, product }) => `
      <div class="cart-line">
        <img src="${escapeHtml(product.image || '/images/placeholder.svg')}" alt="">
        <div>
          <strong>${escapeHtml(product.name)}</strong>
          <div class="muted">${money(product.priceMinor)} l'unité</div>
          <div class="qty">
            <button class="secondary small" data-act="dec" data-id="${productId}" aria-label="Diminuer">−</button>
            <input type="number" min="1" max="${Math.min(99, product.stock)}" value="${quantity}" data-id="${productId}" aria-label="Quantité">
            <button class="secondary small" data-act="inc" data-id="${productId}" aria-label="Augmenter">+</button>
          </div>
        </div>
        <div style="text-align:right">
          <strong>${money(product.priceMinor * quantity)}</strong><br>
          <button class="secondary small" data-act="remove" data-id="${productId}" style="margin-top:.4rem">Retirer</button>
        </div>
      </div>`)
    .join('');

  renderTotals();
}

function renderTotals() {
  const lines = enrichedLines();
  const subtotal = lines.reduce((sum, l) => sum + l.product.priceMinor * l.quantity, 0);
  const shipping = shippingFor(subtotal, selectedShipping());
  totalsEl.innerHTML = `
    <div><span>Sous-total</span><span>${money(subtotal)}</span></div>
    <div><span>Livraison</span><span>${shipping === 0 ? 'Offerte' : money(shipping)}</span></div>
    <div class="grand"><span>Total</span><span>${money(subtotal + shipping)}</span></div>`;
}

linesEl.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-act]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const cart = getCart();
  const line = cart.find((l) => l.productId === id);
  if (!line) return;
  const product = catalogue.get(id);
  if (btn.dataset.act === 'inc') line.quantity = Math.min(99, Math.min(product.stock, line.quantity + 1));
  if (btn.dataset.act === 'dec') line.quantity = Math.max(1, line.quantity - 1);
  if (btn.dataset.act === 'remove') cart.splice(cart.indexOf(line), 1);
  saveCart(cart);
  renderCart();
});

linesEl.addEventListener('change', (event) => {
  if (event.target.matches('input[type=number]')) {
    const id = Number(event.target.dataset.id);
    const product = catalogue.get(id);
    const cart = getCart();
    const line = cart.find((l) => l.productId === id);
    const qty = Math.max(1, Math.min(product.stock, Math.min(99, Number.parseInt(event.target.value, 10) || 1)));
    if (line) line.quantity = qty;
    saveCart(cart);
    renderCart();
  }
});

form.addEventListener('change', (event) => {
  if (event.target.name === 'shippingMethod') {
    addressFields.style.display = selectedShipping() === 'pickup' ? 'none' : '';
    renderTotals();
  }
});

function renderOptions() {
  const shippingHtml = `
    <label class="radio-row"><input type="radio" name="shippingMethod" value="delivery" checked>
      <span><b>Livraison à domicile</b>
        <span class="muted">${config.shipping.freeOverMinor ? `Offerte dès ${money(config.shipping.freeOverMinor)} d'achat, sinon ${money(config.shipping.standardMinor)}` : money(config.shipping.standardMinor)}</span>
      </span></label>
    <label class="radio-row"><input type="radio" name="shippingMethod" value="pickup">
      <span><b>Retrait sur place</b><span class="muted">Gratuit, après confirmation de la commande</span></span></label>`;
  document.getElementById('shipping-options').innerHTML = shippingHtml;

  const payments = config.paymentMethods;
  document.getElementById('payment-options').innerHTML = payments.length === 0
    ? '<div class="error">Aucun moyen de paiement n’est disponible pour le moment.</div>'
    : payments
        .map((m, i) => `
          <label class="radio-row"><input type="radio" name="paymentMethod" value="${m.id}" ${i === 0 ? 'checked' : ''}>
            <span><b>${escapeHtml(m.label)}</b><span class="muted">${escapeHtml(m.description)}</span></span></label>`)
        .join('');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorEl.innerHTML = '';
  const data = Object.fromEntries(new FormData(form).entries());
  const payload = {
    customer: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      address: data.address,
      city: data.city,
      postcode: data.postcode,
    },
    shippingMethod: data.shippingMethod,
    paymentMethod: data.paymentMethod,
    items: getCart().map(({ productId, quantity }) => ({ productId, quantity })),
  };

  submitBtn.disabled = true;
  submitBtn.textContent = 'Enregistrement…';
  try {
    const order = await api('/orders', { method: 'POST', body: payload });
    saveCart([]);
    window.location.href = `/order.html?ref=${encodeURIComponent(order.reference)}`;
  } catch (err) {
    errorEl.innerHTML = `<div class="error">${escapeHtml(err.message)}</div>`;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Valider la commande';
    if (err.message.includes('Stock') || err.message.includes('indisponible')) await loadCatalogue();
  }
});

async function loadCatalogue() {
  const list = await api('/products');
  catalogue = new Map(list.map((p) => [p.id, p]));
  renderCart();
}

async function init() {
  config = await loadConfig();
  renderHeader();
  renderOptions();
  await loadCatalogue();
  renderTotals();
  window.addEventListener('cart-changed', () => renderTotals());
}

init().catch((err) => {
  linesEl.innerHTML = `<div class="error">Impossible de charger le panier (${escapeHtml(err.message)}).</div>`;
});
