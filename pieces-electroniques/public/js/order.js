import { api, loadConfig, money, renderHeader, escapeHtml, toast } from './common.js';

const root = document.getElementById('order');
const ref = new URLSearchParams(window.location.search).get('ref') || '';

const STATUS_LABEL = {
  pending_payment: 'En attente de paiement',
  paid: 'Payée',
  shipped: 'Expédiée',
  cancelled: 'Annulée',
};

const copyButton = (value) =>
  `<button class="secondary small copy" data-copy="${escapeHtml(value)}">Copier</button>`;

function render(order) {
  const pending = order.status === 'pending_payment';
  const payment = order.payment;

  const bank = payment
    ? `<h2>Effectuez votre virement</h2>
       <p class="muted">Montant exact à virer : <strong>${money(payment.amountMinor)}</strong></p>
       <table class="bank">
         ${payment.details
           .map((d) => `<tr><td>${escapeHtml(d.label)}</td><td>${escapeHtml(d.value)} ${copyButton(d.value)}</td></tr>`)
           .join('')}
         <tr><td>Montant</td><td>${money(payment.amountMinor)} ${copyButton(String(payment.amountMinor / 100))}</td></tr>
       </table>
       <div class="ref-box">
         <div>Référence à indiquer dans le libellé</div>
         <strong>${escapeHtml(order.reference)}</strong>
         <div style="margin-top:.5rem">${copyButton(order.reference)}</div>
       </div>
       <div class="notice">${escapeHtml(payment.note)} Sans la référence, le virement ne peut pas être rattaché à votre commande.</div>`
    : '';

  root.innerHTML = `
    <section class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem">
        <h1 style="margin:0">Commande ${escapeHtml(order.reference)}</h1>
        <span class="status ${order.status}">${STATUS_LABEL[order.status] || order.status}</span>
      </div>
      <p class="muted">Passée le ${escapeHtml(new Date(order.createdAt.replace(' ', 'T') + 'Z').toLocaleString(loadedConfig.locale))}</p>

      ${pending ? bank : ''}
      ${order.status === 'paid' ? '<div class="notice">Paiement bien reçu. Votre commande est en préparation.</div>' : ''}
      ${order.status === 'shipped' ? '<div class="notice">Votre commande a été expédiée.</div>' : ''}
      ${order.status === 'cancelled' ? '<div class="error">Cette commande a été annulée.</div>' : ''}
    </section>

    <section class="panel" style="margin-top:1rem">
      <h2>Récapitulatif</h2>
      <ul class="items">
        ${order.items
          .map((i) => `<li><span>${escapeHtml(i.name)} × ${i.quantity}</span><span>${money(i.unitPriceMinor * i.quantity)}</span></li>`)
          .join('')}
      </ul>
      <div class="totals">
        <div><span>Sous-total</span><span>${money(order.subtotalMinor)}</span></div>
        <div><span>Livraison</span><span>${order.shippingMinor === 0 ? 'Offerte' : money(order.shippingMinor)}</span></div>
        <div class="grand"><span>Total</span><span>${money(order.totalMinor)}</span></div>
      </div>
    </section>`;
}

let loadedConfig;

async function load() {
  const order = await api(`/orders/${encodeURIComponent(ref)}`);
  render(order);
  return order;
}

root.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-copy]');
  if (!btn) return;
  try {
    await navigator.clipboard.writeText(btn.dataset.copy);
    toast('Copié dans le presse-papiers');
  } catch {
    toast('Copie impossible, sélectionnez le texte manuellement');
  }
});

async function init() {
  if (!ref) {
    root.innerHTML = '<div class="empty">Aucune commande indiquée. Vérifiez le lien reçu.</div>';
    return;
  }
  loadedConfig = await loadConfig();
  renderHeader();
  document.title = `Commande ${ref}`;
  const order = await load();
  // Actualise le statut toutes les 30 s tant que le paiement n'est pas reçu.
  if (order.status === 'pending_payment') {
    const timer = setInterval(async () => {
      try {
        const current = await load();
        if (current.status !== 'pending_payment') clearInterval(timer);
      } catch { /* on réessaiera au prochain tour */ }
    }, 30000);
  }
}

init().catch(() => {
  root.innerHTML = '<div class="empty">Commande introuvable. Vérifiez la référence reçue.</div>';
});
