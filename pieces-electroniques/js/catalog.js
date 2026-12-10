import { loadConfig, loadProducts, money, toMinor, addToCart, toast, renderHeader, escapeHtml, languageReady } from './common.js';
import { t, productText, categoryLabel } from './i18n.js';

const grid = document.getElementById('grid');
const search = document.getElementById('search');
const category = document.getElementById('category');
let config;
let all = [];

const stockBadge = (stock) => {
  if (stock <= 0) return `<span class="stock out">${escapeHtml(t('stock.out'))}</span>`;
  if (stock <= 5) return `<span class="stock low">${escapeHtml(t('stock.low', { n: stock }))}</span>`;
  return `<span class="stock ok">${escapeHtml(t('stock.ok'))}</span>`;
};

function render() {
  const q = search.value.trim().toLowerCase();
  const cat = category.value;
  const list = all.filter((p) =>
    (!cat || p.category === cat) &&
    (!q || `${productText(p, 'name')} ${productText(p, 'description')}`.toLowerCase().includes(q))
  );
  if (list.length === 0) {
    grid.innerHTML = `<div class="empty">${escapeHtml(t('index.empty'))}</div>`;
    return;
  }
  grid.innerHTML = list.map((p) => {
    const name = productText(p, 'name');
    return `
    <article class="card">
      <img src="${escapeHtml(p.image || 'images/placeholder.svg')}" alt="${escapeHtml(name)}" loading="lazy">
      <div class="card-body">
        <span class="card-category">${escapeHtml(categoryLabel(p.category))}</span>
        <h3>${escapeHtml(name)}</h3>
        <p class="card-desc">${escapeHtml(productText(p, 'description'))}</p>
        <div class="card-foot">
          <div>
            <div class="price">${money(toMinor(p.price), config)}</div>
            ${stockBadge(p.stock)}
          </div>
          <button data-slug="${escapeHtml(p.slug)}" ${p.stock <= 0 ? 'disabled' : ''}>${escapeHtml(t('card.add'))}</button>
        </div>
      </div>
    </article>`;
  }).join('');
}

grid.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-slug]');
  if (!button) return;
  const product = all.find((p) => p.slug === button.dataset.slug);
  addToCart(button.dataset.slug, 1);
  toast(t('card.toast', { name: product ? productText(product, 'name') : t('card.article') }));
});

search.addEventListener('input', render);
category.addEventListener('change', render);

async function init() {
  await languageReady;
  config = await loadConfig();
  renderHeader(config);
  document.getElementById('footer-text').textContent =
    `© ${new Date().getFullYear()} ${config.shopName} — ${t('footer.rights')}`;
  all = await loadProducts();
  const cats = [...new Set(all.map((p) => p.category))].sort();
  category.insertAdjacentHTML('beforeend', cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(categoryLabel(c))}</option>`).join(''));
  render();
}

init().catch((err) => {
  grid.innerHTML = `<div class="empty">${escapeHtml(t('index.loadError', { msg: err.message }))}</div>`;
});
