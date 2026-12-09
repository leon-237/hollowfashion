// Outils partagés : API, formatage des montants, panier (localStorage), en-tête.
const CART_KEY = 'elecpieces.cart.v1';

export const state = { config: null };

export async function api(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* réponse vide */ }
  if (!res.ok) {
    const error = new Error(data?.error || `Erreur ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return data;
}

export async function loadConfig() {
  if (!state.config) state.config = await api('/config');
  return state.config;
}

export function money(minor, currency = state.config?.currency || 'GBP') {
  return new Intl.NumberFormat(state.config?.locale || 'fr-FR', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(minor / 100);
}

export const getCart = () => {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; }
};
export const saveCart = (cart) => {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  renderCartBadge();
  window.dispatchEvent(new Event('cart-changed'));
};
export const cartCount = () => getCart().reduce((n, l) => n + l.quantity, 0);

export function addToCart(productId, quantity = 1) {
  const cart = getCart();
  const line = cart.find((l) => l.productId === productId);
  if (line) line.quantity = Math.min(99, line.quantity + quantity);
  else cart.push({ productId, quantity });
  saveCart(cart);
}

export function renderCartBadge() {
  const el = document.getElementById('cart-count');
  if (el) el.textContent = cartCount() || '';
}

export function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

export function renderHeader() {
  const name = state.config?.shopName || 'ElecPièces';
  document.querySelectorAll('.brand').forEach((el) => { el.textContent = name; });
  renderCartBadge();
}

export const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

window.addEventListener('storage', (e) => { if (e.key === CART_KEY) renderCartBadge(); });
