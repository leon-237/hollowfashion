// Langue de l'interface. Chaque langue est un fichier data/i18n/<code>.json
// (textes de l'interface et fiches produits). Repli sur l'anglais si une clé manque.
export const LANGUAGES = [
  ['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['de', 'Deutsch'], ['it', 'Italiano'],
  ['pt', 'Português'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['ru', 'Русский'], ['uk', 'Українська'],
  ['tr', 'Türkçe'], ['ar', 'العربية'], ['he', 'עברית'], ['fa', 'فارسی'], ['hi', 'हिन्दी'],
  ['bn', 'বাংলা'], ['ta', 'தமிழ்'], ['zh', '中文'], ['ja', '日本語'], ['ko', '한국어'],
  ['vi', 'Tiếng Việt'], ['th', 'ไทย'], ['id', 'Bahasa Indonesia'], ['ms', 'Bahasa Melayu'], ['sv', 'Svenska'],
  ['da', 'Dansk'], ['nb', 'Norsk'], ['fi', 'Suomi'], ['cs', 'Čeština'], ['sk', 'Slovenčina'],
  ['hu', 'Magyar'], ['ro', 'Română'], ['el', 'Ελληνικά'], ['bg', 'Български'], ['hr', 'Hrvatski'],
  ['sw', 'Kiswahili'],
];
const CODES = new Set(LANGUAGES.map(([code]) => code));
const RTL = new Set(['ar', 'he', 'fa']);
const STORE_KEY = 'elecpieces.lang';

let lang = 'en';
let ui = {};
let fallbackUi = {};
let productTr = {};

function detectLang() {
  const saved = localStorage.getItem(STORE_KEY);
  if (CODES.has(saved)) return saved;
  for (const tag of navigator.languages?.length ? navigator.languages : [navigator.language || '']) {
    const base = tag.toLowerCase().split('-')[0];
    if (CODES.has(base)) return base;
  }
  return 'en';
}

async function loadPack(code) {
  const res = await fetch(`data/i18n/${code}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Langue introuvable : ${code}`);
  return res.json();
}

export async function initLanguage() {
  lang = detectLang();
  const pack = await loadPack(lang);
  ui = pack.ui;
  productTr = pack.products || {};
  fallbackUi = lang === 'en' ? ui : (await loadPack('en')).ui;
  document.documentElement.lang = lang;
  document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr';
  applyStatic();
  mountSwitch();
}

export const currentLang = () => lang;
export const localeFor = () => lang;

export function t(key, vars = {}) {
  let text = ui[key] ?? fallbackUi[key] ?? key;
  for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, value);
  return text;
}

// Nom ou description d'un produit dans la langue choisie (repli sur le français).
export function productText(product, field) {
  return productTr[product.slug]?.[field] ?? product[field];
}

export function categoryLabel(category) {
  const key = `cat.${category}`;
  const label = t(key);
  return label === key ? category : label;
}

function applyStatic() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.querySelectorAll('[data-i18n-content]').forEach((el) => { el.setAttribute('content', t(el.dataset.i18nContent)); });
}

function mountSwitch() {
  const nav = document.querySelector('.site-header nav');
  if (!nav || nav.querySelector('.lang-switch')) return;
  const select = document.createElement('select');
  select.className = 'lang-switch';
  select.setAttribute('aria-label', t('lang.label'));
  select.innerHTML = LANGUAGES.map(([code, name]) => `<option value="${code}">${name}</option>`).join('');
  select.value = lang;
  select.addEventListener('change', () => {
    localStorage.setItem(STORE_KEY, select.value);
    window.location.reload();
  });
  nav.appendChild(select);
}
