import { loadConfig, loadProducts, money, toMinor, addToCart, toast, renderHeader, escapeHtml } from './common.js';

const grid = document.getElementById('grid');
const search = document.getElementById('search');
const category = document.getElementById('category');
let config;
let all = [];

const stockBadge = (stock) => {
  if (stock <= 0) return '<span class="stock out">Rupture de stock</span>';
  if (stock <= 5) return `<span class="stock low">Plus que ${stock} en stock</span>`;
  return '<span class="stock ok">En stock</span>';
};

function render() {
  const q = search.value.trim().toLowerCase();
  const cat = category.value;
  const list = all.filter((p) =>
    (!cat || p.category === cat) &&
    (!q || `${p.name} ${p.description}`.toLowerCase().includes(q))
  );
  if (list.length === 0) {
    grid.innerHTML = '<div class="empty">Aucun produit ne correspond à votre recherche.</div>';
    return;
  }
  grid.innerHTML = list.map((p) => `
    <article class="card">
      <img src="${escapeHtml(p.image || 'images/placeholder.svg')}" alt="${escapeHtml(p.name)}" loading="lazy">
      <div class="card-body">
        <span class="card-category">${escapeHtml(p.category)}</span>
        <h3>${escapeHtml(p.name)}</h3>
        <p class="card-desc">${escapeHtml(p.description)}</p>
        <div class="card-foot">
          <div>
            <div class="price">${money(toMinor(p.price), config)}</div>
            ${stockBadge(p.stock)}
          </div>
          <button data-slug="${escapeHtml(p.slug)}" ${p.stock <= 0 ? 'disabled' : ''}>Ajouter</button>
        </div>
      </div>
    </article>`).join('');
}

grid.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-slug]');
  if (!button) return;
  const product = all.find((p) => p.slug === button.dataset.slug);
  addToCart(button.dataset.slug, 1);
  toast(`« ${product?.name ?? 'Article'} » ajouté au panier`);
});

search.addEventListener('input', render);
category.addEventListener('change', render);

async function init() {
  config = await loadConfig();
  renderHeader(config);
  document.getElementById('footer-text').textContent =
    `© ${new Date().getFullYear()} ${config.shopName} — Tous droits réservés.`;
  all = await loadProducts();
  const cats = [...new Set(all.map((p) => p.category))].sort();
  category.insertAdjacentHTML('beforeend', cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join(''));
  render();
}

init().catch((err) => {
  grid.innerHTML = `<div class="empty">Impossible de charger le catalogue (${escapeHtml(err.message)}).</div>`;
});
