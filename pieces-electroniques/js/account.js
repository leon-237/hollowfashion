import { renderHeader, loadConfig, escapeHtml, money, languageReady } from './common.js';
import { t, localeFor } from './i18n.js';
import { getSupabase } from './supabase.js';

const root = document.getElementById('account');
let sb;
let mode = 'signin';

const errorBox = (message) => `<div class="error">${escapeHtml(message)}</div>`;

function renderAuthForm(message = '') {
  const signup = mode === 'signup';
  root.innerHTML = `
    <h2>${escapeHtml(t(signup ? 'account.createTitle' : 'account.signinTitle'))}</h2>
    ${message}
    <form id="auth-form" novalidate>
      <label><span>${escapeHtml(t('cart.email'))}</span><input name="email" type="email" autocomplete="email" required></label>
      <label><span>${escapeHtml(t('account.password'))}</span><input name="password" type="password" minlength="8" autocomplete="${signup ? 'new-password' : 'current-password'}" required></label>
      <button class="btn" type="submit">${escapeHtml(t(signup ? 'account.createButton' : 'account.signinButton'))}</button>
    </form>
    <p class="muted" style="margin-top:1rem">
      <a href="#" id="switch-mode">${escapeHtml(t(signup ? 'account.haveAccount' : 'account.noAccount'))}</a>
    </p>`;

  document.getElementById('switch-mode').addEventListener('click', (e) => {
    e.preventDefault();
    mode = signup ? 'signin' : 'signup';
    renderAuthForm();
  });

  document.getElementById('auth-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.target).entries());
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return renderAuthForm(errorBox(t('err.email')));
    if (password.length < 8) return renderAuthForm(errorBox(t('account.passwordShort')));
    const button = event.target.querySelector('button');
    button.disabled = true;
    const result = signup
      ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href.split('?')[0] } })
      : await sb.auth.signInWithPassword({ email, password });
    button.disabled = false;
    if (result.error) return renderAuthForm(errorBox(result.error.message));
    if (signup && !result.data.session) {
      return renderAuthForm(`<div class="notice">${escapeHtml(t('account.checkEmail'))}</div>`);
    }
    await render();
  });
}

async function renderOrders(userId) {
  const { data, error } = await sb.from('orders').select('reference, total_minor, currency, payload, created_at').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) return `<div class="error">${escapeHtml(error.message)}</div>`;
  if (!data.length) return `<p class="muted">${escapeHtml(t('account.noOrders'))}</p>`;
  return `<table class="bank"><tbody>${data.map((o) => `
      <tr>
        <td><strong>${escapeHtml(o.reference)}</strong><br><span class="muted">${escapeHtml(new Date(o.created_at).toLocaleString(localeFor()))}</span></td>
        <td>${escapeHtml(t('order.status'))}</td>
        <td style="text-align:right">${money(o.total_minor)}</td>
      </tr>`).join('')}</tbody></table>`;
}

async function render() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return renderAuthForm();
  const orders = await renderOrders(session.user.id);
  root.innerHTML = `
    <p>${escapeHtml(t('account.signedInAs'))} <strong>${escapeHtml(session.user.email)}</strong></p>
    <h2>${escapeHtml(t('account.orders'))}</h2>
    ${orders}
    <p style="margin-top:1.5rem"><button class="secondary" id="signout" type="button">${escapeHtml(t('account.signout'))}</button></p>`;
  document.getElementById('signout').addEventListener('click', async () => {
    await sb.auth.signOut();
    mode = 'signin';
    await render();
  });
}

async function init() {
  await languageReady;
  renderHeader(await loadConfig());
  sb = await getSupabase();
  if (!sb) {
    root.innerHTML = errorBox(t('account.unavailable'));
    return;
  }
  await render();
}

init().catch((error) => {
  root.innerHTML = errorBox(t('account.loadError', { msg: error.message }));
});
