import { api, loadConfig, money, toast, escapeHtml } from './common.js';

const STATUS_LABEL = {
  pending_payment: 'En attente de paiement',
  paid: 'Payée',
  shipped: 'Expédiée',
  cancelled: 'Annulée',
};

const ordersEl = document.getElementById('orders');
const productsEl = document.getElementById('products');
const filter = document.getElementById('order-filter');
const modal = document.getElementById('modal');
const form = document.getElementById('product-form');
const modalError = document.getElementById('modal-error');
let products = [];
let editingId = null;
let config;

// --- Onglets -------------------------------------------------------------
document.querySelectorAll('.admin-tabs button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-tabs button').forEach((b) => b.classList.toggle('active', b === btn));
    document.getElementById('tab-orders').hidden = btn.dataset.tab !== 'orders';
    document.getElementById('tab-products').hidden = btn.dataset.tab !== 'products';
  });
});

// --- Commandes -----------------------------------------------------------
const actionsFor = (o) => {
  const buttons = [];
  if (o.status === 'pending_payment') buttons.push(['paid', 'Marquer payée']);
  if (o.status === 'paid') buttons.push(['shipped', 'Marquer expédiée']);
  if (o.status === 'pending_payment' || o.status === 'paid') buttons.push(['cancelled', 'Annuler']);
  return buttons
    .map(([status, label]) => `<button class="small ${status === 'cancelled' ? 'danger' : ''}" data-order="${o.id}" data-status="${status}">${label}</button>`)
    .join(' ');
};

async function loadOrders() {
  const orders = await api(`/admin/orders${filter.value ? `?status=${filter.value}` : ''}`);
  if (orders.length === 0) {
    ordersEl.innerHTML = '<div class="empty">Aucune commande.</div>';
    return;
  }
  ordersEl.innerHTML = `
    <table class="data">
      <thead><tr><th>Date</th><th>Référence</th><th>Client</th><th>Articles</th><th>Total</th><th>Statut</th><th></th></tr></thead>
      <tbody>
        ${orders.map((o) => `
          <tr>
            <td>${escapeHtml(o.createdAt)}</td>
            <td><strong>${escapeHtml(o.reference)}</strong><div class="hint">${o.shippingMethod === 'pickup' ? 'Retrait' : 'Livraison'}</div></td>
            <td>${escapeHtml(o.customer.name)}<div class="hint">${escapeHtml(o.customer.email)} · ${escapeHtml(o.customer.phone)}</div>
              ${o.customer.address ? `<div class="hint">${escapeHtml(o.customer.address)}, ${escapeHtml(o.customer.postcode)} ${escapeHtml(o.customer.city)}</div>` : ''}</td>
            <td>${o.items.map((i) => `${i.quantity} × ${escapeHtml(i.name)}`).join('<br>')}</td>
            <td>${money(o.totalMinor, o.currency)}</td>
            <td><span class="status ${o.status}">${STATUS_LABEL[o.status]}</span>${o.paymentRef ? `<div class="hint">Réf. banque : ${escapeHtml(o.paymentRef)}</div>` : ''}</td>
            <td style="white-space:nowrap">${actionsFor(o)}</td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

ordersEl.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-order]');
  if (!btn) return;
  const status = btn.dataset.status;
  const label = btn.textContent.trim();
  if (status === 'cancelled' && !confirm('Annuler cette commande ? Le stock sera remis à disposition.')) return;
  try {
    await api(`/admin/orders/${btn.dataset.order}/status`, { method: 'POST', body: { status } });
    toast(`${label} : OK`);
    await loadOrders();
  } catch (err) {
    toast(err.message);
  }
});

filter.addEventListener('change', loadOrders);

document.getElementById('reconcile').addEventListener('click', async () => {
  const note = document.getElementById('reconcile-note');
  try {
    const result = await api('/admin/reconcile', { method: 'POST' });
    note.textContent = result.matched.length
      ? `${result.matched.length} commande(s) confirmée(s) : ${result.matched.join(', ')}`
      : `Aucun virement correspondant (${result.checked} commande(s) en attente vérifiée(s)).`;
    await loadOrders();
  } catch (err) {
    note.textContent = err.message;
  }
});

// --- Produits ------------------------------------------------------------
async function loadProducts() {
  products = await api('/admin/products');
  const cats = [...new Set(products.map((p) => p.category))].sort();
  document.getElementById('categories').innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}">`).join('');
  productsEl.innerHTML = `
    <table class="data">
      <thead><tr><th>Photo</th><th>Nom</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Visible</th><th></th></tr></thead>
      <tbody>
        ${products.map((p) => `
          <tr style="${p.active ? '' : 'opacity:.55'}">
            <td><img class="thumb" src="${escapeHtml(p.image || '/images/placeholder.svg')}" alt=""></td>
            <td><strong>${escapeHtml(p.name)}</strong><div class="hint">/${escapeHtml(p.slug)}</div></td>
            <td>${escapeHtml(p.category)}</td>
            <td>${money(Math.round(p.price * 100))}</td>
            <td>${p.stock}</td>
            <td>${p.active ? 'Oui' : 'Non'}</td>
            <td><button class="secondary small" data-edit="${p.id}">Modifier</button></td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

productsEl.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-edit]');
  if (btn) openModal(products.find((p) => p.id === Number(btn.dataset.edit)));
});

function openModal(product) {
  editingId = product?.id ?? null;
  modalError.innerHTML = '';
  form.reset();
  document.getElementById('modal-title').textContent = product ? `Modifier : ${product.name}` : 'Nouveau produit';
  const preview = document.getElementById('photo-preview');
  if (product) {
    form.name.value = product.name;
    form.category.value = product.category;
    form.price.value = product.price.toFixed(2);
    form.stock.value = product.stock;
    form.description.value = product.description;
    form.active.checked = product.active;
    preview.src = product.image || '/images/placeholder.svg';
    preview.style.display = 'block';
  } else {
    form.active.checked = true;
    form.stock.value = 0;
    preview.style.display = 'none';
  }
  modal.classList.add('open');
}

document.getElementById('new-product').addEventListener('click', () => openModal(null));
document.getElementById('modal-cancel').addEventListener('click', () => modal.classList.remove('open'));

form.photo.addEventListener('change', () => {
  const file = form.photo.files[0];
  const preview = document.getElementById('photo-preview');
  if (!file) return;
  preview.src = URL.createObjectURL(file);
  preview.style.display = 'block';
});

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Lecture de la photo impossible.'));
    reader.readAsDataURL(file);
  });

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  modalError.innerHTML = '';
  const body = {
    name: form.name.value,
    category: form.category.value,
    price: form.price.value,
    stock: form.stock.value,
    description: form.description.value,
    active: form.active.checked,
  };
  const file = form.photo.files[0];
  try {
    if (file && file.size > 3 * 1024 * 1024) throw new Error('La photo dépasse 3 Mo.');
    const saved = editingId
      ? await api(`/admin/products/${editingId}`, { method: 'PUT', body })
      : await api('/admin/products', { method: 'POST', body });
    if (file) {
      const dataUrl = await readAsDataUrl(file);
      await api(`/admin/products/${saved.id}/image`, { method: 'POST', body: { dataUrl } });
    }
    modal.classList.remove('open');
    toast('Produit enregistré');
    await loadProducts();
  } catch (err) {
    modalError.innerHTML = `<div class="error">${escapeHtml(err.message)}</div>`;
  }
});

// --- Démarrage -----------------------------------------------------------
async function init() {
  config = await loadConfig();
  await loadProducts();
  await loadOrders();
  const status = await api('/admin/status');
  if (!status.reconciliationEnabled) {
    document.getElementById('reconcile-note').textContent =
      'Rapprochement Wise désactivé : confirmez les virements manuellement.';
  }
}

init().catch((err) => toast(`Erreur : ${err.message}`));
