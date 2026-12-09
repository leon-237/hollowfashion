import { api, loadConfig, money, addToCart, toast, renderHeader, escapeHtml } from './common.js';

const grid = document.getElementById('grid');
const search = document.getElementById('search');
const category = document.getElementById('category');
let products = [];
let timer = null;

const stockBadge = (stock) => {
  if (stock === 0) return '<span class="stock out">Rupture de stock</span>';
  if (stock <= 5) return `<span class="stock low">Plus que ${stock} en stock</span>`;
  return '<span class="stock ok">En stock</span>';
};

const render = () => {
  if (products.length === 0) {
    grid.innerHTML = '<div class="empty">Aucun produit ne correspond à votre recherche.</div>';
    return;
  }
  grid.innerHTML = products
    .map(
      (p) => `
    <article class="card">
      <img src="${escapeHtml(p.image || '/images/placeholder.svg')}" alt="${escapeHtml(p.name)}" loading="lazy">
      <div class="card-body">
        <span class="card-category">${escapeHtml(p.category)}</span>
        <h3>${escapeHtml(p.name)}</h3>
        <p class="card-desc">${escapeHtml(p.description)}</p>
        <div class="card-foot">
          <div>
            <div class="price">${money(p.priceMinor)}</div>
            ${stockBadge(p.stock)}
          </div>
          <button data-id="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>Ajouter</button>
        </div>
      </div>
    </article>`
    )
    .join('');
};

const refresh = async () => {
  const params = new URLSearchParams();
  if (search.value.trim()) params.set('q', search.value.trim());
  if (category.value) params.set('category', category.value);
  products = await api(`/products?${params}`);
  render();
};

grid.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  const id = Number(button.dataset.id);
  const product = products.find((p) => p.id === id);
  addToCart(id, 1);
  toast(`« ${product?.name ?? 'Article'} » ajouté au panier`);
});

search.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(refresh, 250);
});
category.addEventListener('change', refresh);

async function init() {
  const config = await loadConfig();
  renderHeader();
  document.getElementById('footer-text').textContent =
    `© ${new Date().getFullYear()} ${config.shopName} — Tous droits réservés.`;
  const categories = await api('/categories');
  category.insertAdjacentHTML(
    'beforeend',
    categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')
  );
  await refresh();
}

init().catch((err) => {
  grid.innerHTML = `<div class="empty">Impossible de charger le catalogue (${escapeHtml(err.message)}).</div>`;
});
