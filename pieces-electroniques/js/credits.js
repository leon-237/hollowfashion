import { loadConfig, loadProducts, loadCredits, renderHeader, escapeHtml, languageReady } from './common.js';
import { t, productText } from './i18n.js';

async function init() {
  await languageReady;
  renderHeader(await loadConfig());
  const [products, credits] = await Promise.all([loadProducts(), loadCredits()]);
  const rows = products.map((p) => {
    const c = credits[p.slug];
    const name = escapeHtml(productText(p, 'name'));
    if (!c) return `<tr><td>${name}</td><td colspan="3" class="muted">${escapeHtml(t('credits.pending'))}</td></tr>`;
    // Les photos fournies par la boutique ont des libellés traduits ; les autres gardent leurs données d'origine.
    const own = c.author.startsWith('Auto Exchange');
    const author = own ? t('credits.ownAuthor') : c.author;
    const licenseText = own ? t('credits.ownLicense') : c.license;
    const license = c.licenseUrl
      ? `<a href="${escapeHtml(c.licenseUrl)}" target="_blank" rel="noopener">${escapeHtml(licenseText)}</a>`
      : escapeHtml(licenseText);
    const source = own ? '' : `<a href="${escapeHtml(c.source)}" target="_blank" rel="noopener">${escapeHtml(t('credits.sourceLink'))}</a>`;
    return `<tr>
      <td>${name}</td>
      <td>${escapeHtml(author)}</td>
      <td>${license}</td>
      <td>${source}</td>
    </tr>`;
  });
  document.getElementById('credits').innerHTML = `
    <table class="data">
      <thead><tr><th>${escapeHtml(t('credits.product'))}</th><th>${escapeHtml(t('credits.author'))}</th><th>${escapeHtml(t('credits.license'))}</th><th>${escapeHtml(t('credits.source'))}</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>`;
}

init().catch((err) => {
  document.getElementById('credits').innerHTML = `<div class="error">${escapeHtml(err.message)}</div>`;
});
