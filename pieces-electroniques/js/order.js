import { loadConfig, money, renderHeader, escapeHtml, toast, getOrder, languageReady } from './common.js';
import { t, localeFor } from './i18n.js';

const root = document.getElementById('order');
const ref = new URLSearchParams(window.location.search).get('ref') || '';

const bankRows = (wise) => [
  [t('order.holder'), wise.accountHolder],
  ['IBAN', wise.iban],
  ['BIC / SWIFT', wise.bic],
];

const copyButton = (value) => `<button class="secondary small copy" data-copy="${escapeHtml(value)}">${escapeHtml(t('order.copy'))}</button>`;

// Corps de l'e-mail envoyé à la boutique : rédigé en français, langue de la boutique.
function mailtoLink(config, order) {
  const lines = [
    `Commande ${order.reference}`,
    '',
    `Nom : ${order.customer.name}`,
    `E-mail : ${order.customer.email}`,
    `Téléphone : ${order.customer.phone}`,
    `Livraison : ${order.shippingMethod === 'pickup' ? 'retrait' : order.customer.address}`,
    '',
    'Articles :',
    ...order.items.map((i) => `- ${i.quantity} x ${i.name} : ${money(i.unitPriceMinor * i.quantity)}`),
    '',
    `Sous-total : ${money(order.subtotalMinor)}`,
    `Livraison : ${order.shippingMinor === 0 ? 'offerte' : money(order.shippingMinor)}`,
    `Total : ${money(order.totalMinor)}`,
    '',
    'Je paierai par virement avec la référence ci-dessus.',
  ];
  const subject = `Commande ${order.reference}`;
  return `mailto:${config.shopEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

function render(config, order) {
  const configured = !Object.values(config.wise).some((v) => /A RENSEIGNER/.test(v));
  const bank = configured
    ? `<table class="bank">
         ${bankRows(config.wise).map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)} ${copyButton(value)}</td></tr>`).join('')}
         <tr><td>${escapeHtml(t('order.amount'))}</td><td>${money(order.totalMinor)} ${copyButton((order.totalMinor / 100).toFixed(2))}</td></tr>
       </table>`
    : `<div class="error">${escapeHtml(t('order.noBank'))}</div>`;

  root.innerHTML = `
    <section class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem">
        <h1 style="margin:0">${escapeHtml(t('order.heading', { ref: order.reference }))}</h1>
        <span class="status pending_payment">${escapeHtml(t('order.status'))}</span>
      </div>
      <p class="muted">${escapeHtml(t('order.placedOn', { date: new Date(order.createdAt).toLocaleString(localeFor()) }))}</p>

      <h2>${escapeHtml(t('order.step1'))}</h2>
      <p>${escapeHtml(t('order.step1Text', { email: config.shopEmail }))}</p>
      <a class="btn" href="${escapeHtml(mailtoLink(config, order))}">${escapeHtml(t('order.sendEmail'))}</a>

      <h2 style="margin-top:1.5rem">${escapeHtml(t('order.step2'))}</h2>
      <p class="muted">${escapeHtml(t('order.exactAmount'))} <strong>${money(order.totalMinor)}</strong></p>
      ${bank}
      <div class="ref-box">
        <div>${escapeHtml(t('order.refLabel'))}</div>
        <strong>${escapeHtml(order.reference)}</strong>
        <div style="margin-top:.5rem">${copyButton(order.reference)}</div>
      </div>
      <div class="notice">${escapeHtml(t('order.refNotice'))}</div>
    </section>

    <section class="panel" style="margin-top:1rem">
      <h2>${escapeHtml(t('order.summary'))}</h2>
      <ul class="items">
        ${order.items.map((i) => `<li><span>${escapeHtml(i.name)} × ${i.quantity}</span><span>${money(i.unitPriceMinor * i.quantity)}</span></li>`).join('')}
      </ul>
      <div class="totals">
        <div><span>${escapeHtml(t('cart.subtotal'))}</span><span>${money(order.subtotalMinor)}</span></div>
        <div><span>${escapeHtml(t('cart.shipping'))}</span><span>${order.shippingMinor === 0 ? escapeHtml(t('cart.free')) : money(order.shippingMinor)}</span></div>
        <div class="grand"><span>${escapeHtml(t('cart.total'))}</span><span>${money(order.totalMinor)}</span></div>
      </div>
    </section>`;
}

root.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-copy]');
  if (!btn) return;
  try {
    await navigator.clipboard.writeText(btn.dataset.copy);
    toast(t('order.copied'));
  } catch {
    toast(t('order.copyFailed'));
  }
});

async function init() {
  await languageReady;
  const config = await loadConfig();
  renderHeader(config);
  const order = ref ? getOrder(ref) : null;
  if (!order) {
    root.innerHTML = `<div class="empty">${escapeHtml(t('order.notFound', { ref }))}</div>`;
    return;
  }
  document.title = `${t('order.title')} ${order.reference}`;
  render(config, order);
}

init().catch((err) => {
  root.innerHTML = `<div class="error">${escapeHtml(t('order.error', { msg: err.message }))}</div>`;
});
