import { loadConfig, loadProducts, loadCredits, renderHeader, escapeHtml } from './common.js';

async function init() {
  renderHeader(await loadConfig());
  const [products, credits] = await Promise.all([loadProducts(), loadCredits()]);
  const rows = products.map((p) => {
    const c = credits[p.slug];
    if (!c) return `<tr><td>${escapeHtml(p.name)}</td><td colspan="3" class="muted">Illustration de la boutique</td></tr>`;
    const license = c.licenseUrl
      ? `<a href="${escapeHtml(c.licenseUrl)}" target="_blank" rel="noopener">${escapeHtml(c.license)}</a>`
      : escapeHtml(c.license);
    return `<tr>
      <td>${escapeHtml(p.name)}</td>
      <td>${escapeHtml(c.author)}</td>
      <td>${license}</td>
      <td><a href="${escapeHtml(c.source)}" target="_blank" rel="noopener">Source</a></td>
    </tr>`;
  });
  document.getElementById('credits').innerHTML = `
    <table class="data">
      <thead><tr><th>Produit</th><th>Auteur</th><th>Licence</th><th>Source</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>`;
}

init().catch((err) => {
  document.getElementById('credits').innerHTML = `<div class="error">${escapeHtml(err.message)}</div>`;
});
