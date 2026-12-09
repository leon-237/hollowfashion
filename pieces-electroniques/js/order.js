import { loadConfig, money, renderHeader, escapeHtml, toast, getOrder } from './common.js';

const root = document.getElementById('order');
const ref = new URLSearchParams(window.location.search).get('ref') || '';

const bankRows = (wise) => [
  ['Titulaire', wise.accountHolder],
  ['IBAN', wise.iban],
  ['BIC / SWIFT', wise.bic],
  ['Numéro de compte', wise.accountNumber],
  ['Sort code', wise.sortCode],
];

const copyButton = (value) => `<button class="secondary small copy" data-copy="${escapeHtml(value)}">Copier</button>`;

// Corps de l'e-mail : tout ce dont la boutique a besoin pour confirmer la commande.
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
    ...order.items.map((i) => `- ${i.quantity} x ${i.name} : ${money(i.unitPriceMinor * i.quantity, config)}`),
    '',
    `Sous-total : ${money(order.subtotalMinor, config)}`,
    `Livraison : ${order.shippingMinor === 0 ? 'offerte' : money(order.shippingMinor, config)}`,
    `Total : ${money(order.totalMinor, config)}`,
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
         ${bankRows(config.wise).map(([label, value]) => `<tr><td>${label}</td><td>${escapeHtml(value)} ${copyButton(value)}</td></tr>`).join('')}
         <tr><td>Montant</td><td>${money(order.totalMinor, config)} ${copyButton((order.totalMinor / 100).toFixed(2))}</td></tr>
       </table>`
    : '<div class="error">Les coordonnées bancaires ne sont pas encore renseignées. Contactez la boutique avant de payer.</div>';

  root.innerHTML = `
    <section class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem">
        <h1 style="margin:0">Commande ${escapeHtml(order.reference)}</h1>
        <span class="status pending_payment">En attente de paiement</span>
      </div>
      <p class="muted">Passée le ${escapeHtml(new Date(order.createdAt).toLocaleString(config.locale))}</p>

      <h2>1. Envoyez votre commande à la boutique</h2>
      <p>Cliquez sur le bouton ci-dessous pour envoyer la commande par e-mail. Si rien ne s'ouvre, écrivez à <strong>${escapeHtml(config.shopEmail)}</strong> en indiquant la référence.</p>
      <a class="btn" href="${escapeHtml(mailtoLink(config, order))}">Envoyer la commande par e-mail</a>

      <h2 style="margin-top:1.5rem">2. Effectuez le virement</h2>
      <p class="muted">Montant exact à virer : <strong>${money(order.totalMinor, config)}</strong></p>
      ${bank}
      <div class="ref-box">
        <div>Référence à indiquer dans le libellé du virement</div>
        <strong>${escapeHtml(order.reference)}</strong>
        <div style="margin-top:.5rem">${copyButton(order.reference)}</div>
      </div>
      <div class="notice">Sans la référence, le virement ne peut pas être rattaché à votre commande. La commande est confirmée à réception du virement.</div>
    </section>

    <section class="panel" style="margin-top:1rem">
      <h2>Récapitulatif</h2>
      <ul class="items">
        ${order.items.map((i) => `<li><span>${escapeHtml(i.name)} × ${i.quantity}</span><span>${money(i.unitPriceMinor * i.quantity, config)}</span></li>`).join('')}
      </ul>
      <div class="totals">
        <div><span>Sous-total</span><span>${money(order.subtotalMinor, config)}</span></div>
        <div><span>Livraison</span><span>${order.shippingMinor === 0 ? 'Offerte / retrait' : money(order.shippingMinor, config)}</span></div>
        <div class="grand"><span>Total</span><span>${money(order.totalMinor, config)}</span></div>
      </div>
    </section>`;
}

root.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-copy]');
  if (!btn) return;
  try {
    await navigator.clipboard.writeText(btn.dataset.copy);
    toast('Copié dans le presse-papiers');
  } catch {
    toast('Copie impossible : sélectionnez le texte manuellement');
  }
});

async function init() {
  const config = await loadConfig();
  renderHeader(config);
  const order = ref ? getOrder(ref) : null;
  if (!order) {
    root.innerHTML = `<div class="empty">Commande ${escapeHtml(ref) || ''} introuvable sur cet appareil. Si vous l'avez passée depuis un autre appareil, contactez la boutique avec votre référence.</div>`;
    return;
  }
  document.title = `Commande ${order.reference}`;
  render(config, order);
}

init().catch((err) => {
  root.innerHTML = `<div class="error">Erreur : ${escapeHtml(err.message)}</div>`;
});
