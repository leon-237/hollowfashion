import { initLanguage, localeFor } from './i18n.js';

// Outils partagés : chargement des données, formatage, panier (localStorage).
const CART_KEY = 'elecpieces.cart.v1';
const ORDER_PREFIX = 'elecpieces.order.v1.';
const cache = {};

export async function getJSON(path) {
  if (!cache[path]) {
    cache[path] = fetch(path, { cache: 'no-cache' }).then((res) => {
      if (!res.ok) throw new Error(`Impossible de charger ${path} (${res.status})`);
      return res.json();
    });
  }
  return cache[path];
}

let currency = 'GBP';

export const loadConfig = async () => {
  const config = await getJSON('data/config.json');
  currency = config.currency;
  return config;
};
export const loadProducts = async () => (await getJSON('data/products.json')).products;
export const loadCredits = () => getJSON('data/photo-credits.json');

// Montants internes en centimes (entiers) pour éviter les erreurs d'arrondi.
export const toMinor = (amount) => Math.round(Number(amount) * 100);

export function money(minor) {
  return new Intl.NumberFormat(localeFor(), {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  }).format(minor / 100);
}

export const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const getCart = () => {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; }
};

export function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  renderCartBadge();
  window.dispatchEvent(new Event('cart-changed'));
}

export const cartCount = () => getCart().reduce((n, l) => n + l.quantity, 0);

export function addToCart(slug, quantity = 1) {
  const cart = getCart();
  const line = cart.find((l) => l.slug === slug);
  if (line) line.quantity = Math.min(99, line.quantity + quantity);
  else cart.push({ slug, quantity });
  saveCart(cart);
}

export function renderCartBadge() {
  const el = document.getElementById('cart-count');
  if (el) el.textContent = cartCount() || '';
}

// Chargement de la langue du client ; les pages attendent cette promesse avant d'afficher.
export const languageReady = initLanguage();

export function renderHeader(config) {
  document.querySelectorAll('.brand').forEach((el) => { el.textContent = config.shopName; });
  renderCartBadge();
}

export function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// Commandes enregistrées sur cet appareil, pour la page de confirmation.
export const saveOrder = (order) => localStorage.setItem(ORDER_PREFIX + order.reference, JSON.stringify(order));
export const getOrder = (ref) => {
  try { return JSON.parse(localStorage.getItem(ORDER_PREFIX + ref)); } catch { return null; }
};

// Référence lisible sans caractères ambigus : PE-XXXX-XXXX.
export function makeReference() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let code = '';
  for (const b of bytes) code += chars[b % chars.length];
  return `PE-${code.slice(0, 4)}-${code.slice(4)}`;
}
