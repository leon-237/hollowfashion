import { loadConfig, loadProducts, money, toMinor, getCart, saveCart, renderHeader, escapeHtml, makeReference, saveOrder, languageReady } from './common.js';
import { t, productText } from './i18n.js';
import { getSupabase } from './supabase.js';

// Si le client est connecté, la commande est aussi enregistrée sur son compte.
// Un échec n'empêche pas la commande : elle reste enregistrée sur l'appareil.
async function saveOrderForAccount(order) {
  try {
    const sb = await getSupabase();
    if (!sb) return;
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    const { error } = await sb.from('orders').insert({
      reference: order.reference,
      total_minor: order.totalMinor,
      currency: config.currency,
      payload: order,
    });
    if (error) console.warn('Commande non enregistrée sur le compte :', error.message);
  } catch (error) {
    console.warn('Commande non enregistrée sur le compte :', error);
  }
}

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
    <div><span>${escapeHtml(t('cart.subtotal'))}</span><span>${money(subtotal)}</span></div>
    <div><span>${escapeHtml(t('cart.shipping'))}</span><span>${shipping === 0 ? escapeHtml(t('cart.free')) : money(shipping)}</span></div>
    <div class="grand"><span>${escapeHtml(t('cart.total'))}</span><span>${money(subtotal + shipping)}</span></div>`;
}

function renderCart() {
  const lines = enrichedLines();
  // Retire du panier les produits qui n'existent plus dans le catalogue.
  if (lines.length !== getCart().length) saveCart(lines.map(({ slug, quantity }) => ({ slug, quantity })));

  if (lines.length === 0) {
    linesEl.innerHTML = `<p class="muted">${escapeHtml(t('cart.empty'))}</p><a class="btn secondary" href="index.html">${escapeHtml(t('cart.browse'))}</a>`;
    totalsEl.innerHTML = '';
    submitBtn.disabled = true;
    return;
  }
  submitBtn.disabled = false;

  linesEl.innerHTML = lines.map(({ slug, quantity, product }) => `
    <div class="cart-line">
      <img src="${escapeHtml(product.image || 'images/placeholder.svg')}" alt="">
      <div>
        <strong>${escapeHtml(productText(product, 'name'))}</strong>
        <div class="muted">${money(toMinor(product.price))} ${escapeHtml(t('card.perUnit'))}</div>
        <div class="qty">
          <button class="secondary small" data-act="dec" data-slug="${escapeHtml(slug)}" aria-label="${escapeHtml(t('cart.decrease'))}">−</button>
          <input type="number" min="1" max="${Math.max(1, Math.min(99, product.stock))}" value="${quantity}" data-slug="${escapeHtml(slug)}" aria-label="${escapeHtml(t('cart.quantity'))}">
          <button class="secondary small" data-act="inc" data-slug="${escapeHtml(slug)}" aria-label="${escapeHtml(t('cart.increase'))}">+</button>
        </div>
      </div>
      <div style="text-align:right">
        <strong>${money(toMinor(product.price) * quantity)}</strong><br>
        <button class="secondary small" data-act="remove" data-slug="${escapeHtml(slug)}" style="margin-top:.4rem">${escapeHtml(t('cart.remove'))}</button>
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
    ? t('cart.freeOver', { min: money(free), price: money(toMinor(config.shipping.standardPrice)) })
    : money(toMinor(config.shipping.standardPrice));
  document.getElementById('shipping-options').innerHTML = `
    <label class="radio-row"><input type="radio" name="shippingMethod" value="delivery" checked>
      <span><b>${escapeHtml(t('cart.delivery'))}</b><span class="muted">${escapeHtml(delivery)}</span></span></label>
    <label class="radio-row"><input type="radio" name="shippingMethod" value="pickup">
      <span><b>${escapeHtml(t('cart.pickup'))}</b><span class="muted">${escapeHtml(t('cart.pickupNote'))}</span></span></label>`;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorEl.innerHTML = '';
  const data = Object.fromEntries(new FormData(form).entries());
  const lines = enrichedLines();
  const fail = (message) => { errorEl.innerHTML = `<div class="error">${escapeHtml(message)}</div>`; };

  if (!data.name?.trim()) return fail(t('err.name'));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || '')) return fail(t('err.email'));
  if ((data.phone || '').trim().length < 6) return fail(t('err.phone'));
  if (data.shippingMethod === 'delivery' && !(data.address?.trim() && data.city?.trim() && data.postcode?.trim())) {
    return fail(t('err.address'));
  }
  if (lines.length === 0) return fail(t('cart.empty'));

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
    // Nom du produit dans le français de la boutique, pour l'e-mail envoyé au vendeur.
    items: lines.map((l) => ({ name: l.product.name, quantity: l.quantity, unitPriceMinor: toMinor(l.product.price) })),
    subtotalMinor: subtotal,
    shippingMinor: shipping,
    totalMinor: subtotal + shipping,
  };

  saveOrder(order);
  await saveOrderForAccount(order);
  saveCart([]);
  window.location.href = `order.html?ref=${encodeURIComponent(order.reference)}`;
});

async function init() {
  await languageReady;
  config = await loadConfig();
  renderHeader(config);
  document.title = `${t('cart.docPrefix')} — ${config.shopName}`;
  catalogue = new Map((await loadProducts()).map((p) => [p.slug, p]));
  renderShipping();
  renderCart();
  window.addEventListener('cart-changed', () => { if (catalogue.size) renderTotals(); });
}

init().catch((err) => {
  linesEl.innerHTML = `<div class="error">${escapeHtml(t('cart.loadError', { msg: err.message }))}</div>`;
});
