// Télécharge une photo libre de droits (Wikimedia Commons) pour chaque produit.
// Garde l'auteur, la licence et le lien source dans data/photo-credits.json.
// Usage : node scripts/fetch-photos.mjs [slug] (sans argument : tous les produits)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const products = JSON.parse(fs.readFileSync(path.join(root, 'data/products.json'), 'utf8')).products;
const creditsFile = path.join(root, 'data/photo-credits.json');
const credits = fs.existsSync(creditsFile) ? JSON.parse(fs.readFileSync(creditsFile, 'utf8')) : {};

// Requêtes en anglais (Wikimedia Commons est en anglais). `file` force un fichier précis si besoin.
const queries = {
  'plaquettes-frein-avant': 'brake pads',
  'disque-frein-avant': 'brake disc rotor',
  'filtre-huile': 'oil filter car',
  'filtre-air': 'air filter car engine',
  'bougies-allumage': 'spark plugs',
  'batterie-12v-60ah': 'car battery',
  'alternateur': 'alternator car',
  'demarreur': 'starter motor',
  'amortisseur-avant': 'shock absorber car',
  'kit-distribution': 'timing belt',
  'radiateur': 'car radiator',
  'essuie-glace': 'windshield wiper blade',
  'feu-avant': 'car headlight',
  'pneu-ete-205-55-r16': 'car tire',
  'kit-embrayage': 'clutch disc',
};

const UA = 'ElecPieces-catalogue-script/1.0 (static shop; photo fetch)';
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const curl = (args, retries = 15) => {
  for (let attempt = 0; ; attempt++) {
    try {
      return execFileSync('curl', ['-sSf', '-m', '60', '-A', UA, ...args], { encoding: 'utf8' });
    } catch (err) {
      if (attempt >= retries || !String(err.stderr).includes('429')) throw err;
      sleep(Math.min(30000, 4000 * (attempt + 1)));
    }
  }
};
// Fichiers choisis à la main quand la recherche automatique donne des résultats hors sujet.
// Pour les pièces absentes de cette liste et sans bonne photo libre, la boutique affiche « Photo à venir ».
const pinnedFiles = {
  'alternateur': 'File:Automotive alternator.jpg',
  'essuie-glace': 'File:Used Michelin 8019 windshield wiper blade tip.jpg',
  'radiateur': 'File:Honeycomb radiator tubes.jpg',
};
// Pièces pour lesquelles aucune photo libre fiable n'a été trouvée : pas de recherche automatique.
const noPhoto = new Set(['plaquettes-frein-avant', 'disque-frein-avant', 'amortisseur-avant', 'kit-embrayage', 'pneu-ete-205-55-r16']);

const curlJson = (url) => {
  sleep(1500); // limite de débit Wikimedia
  return JSON.parse(curl([url]));
};
const strip = (html = '') => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
const freeLicense = (license = '') => /CC|Public domain|PD-/i.test(license);

const search = (q) => {
  const params = new URLSearchParams({
    action: 'query', generator: 'search', gsrsearch: `filetype:bitmap ${q}`, gsrnamespace: '6', gsrlimit: '12',
    prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: '800', format: 'json',
  });
  const data = curlJson(`https://commons.wikimedia.org/w/api.php?${params}`);
  return Object.values(data.query?.pages || {}).sort((a, b) => a.index - b.index);
};

const byTitle = (title) => {
  const params = new URLSearchParams({ action: 'query', titles: title, prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: '800', format: 'json' });
  const data = curlJson(`https://commons.wikimedia.org/w/api.php?${params}`);
  return Object.values(data.query?.pages || {});
};

const usedTitles = new Set(Object.values(credits).map((c) => c.title));
const only = process.argv[2];

for (const product of products) {
  if (only && product.slug !== only) continue;
  const q = queries[product.slug];
  if (!q) { console.warn(`• ${product.slug} : pas de requête définie`); continue; }
  if (noPhoto.has(product.slug)) { delete credits[product.slug]; console.log(`• ${product.slug} : pas de photo fiable, « Photo à venir »`); continue; }
  try {
  const candidates = pinnedFiles[product.slug] ? byTitle(pinnedFiles[product.slug]) : search(q);
  const pick = (pinnedFiles[product.slug] ? candidates : candidates).find((page) => {
    const info = page.imageinfo?.[0];
    if (!info || !['image/jpeg', 'image/png'].includes(info.mime)) return false;
    if (!pinnedFiles[product.slug] && (info.width < 500 || info.height < 400)) return false;
    if (!freeLicense(info.extmetadata?.LicenseShortName?.value)) return false;
    return pinnedFiles[product.slug] ? true : !usedTitles.has(page.title);
  });
  if (!pick) { console.warn(`• ${product.slug} : aucune photo libre trouvée pour « ${q} »`); continue; }

  const info = pick.imageinfo[0];
  const ext = info.mime === 'image/png' ? 'png' : 'jpg';
  const target = path.join(root, 'images/products', `${product.slug}.${ext}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const imageUrl = info.thumburl.replace('https://thumb.wikimedia.org/', 'https://upload.wikimedia.org/').split('?')[0];
  sleep(1500);
  curl(['-o', target, imageUrl]);

  const meta = info.extmetadata;
  credits[product.slug] = {
    title: pick.title,
    file: `images/products/${product.slug}.${ext}`,
    author: strip(meta.Artist?.value) || 'Auteur inconnu',
    license: meta.LicenseShortName?.value || '',
    licenseUrl: meta.LicenseUrl?.value || '',
    source: info.descriptionurl,
  };
  usedTitles.add(pick.title);
  console.log(`✓ ${product.slug} ← ${pick.title} (${credits[product.slug].license})`);
  } catch (err) {
    console.warn(`• ${product.slug} : échec (${String(err.message).split('\n')[0]})`);
  }
}

fs.writeFileSync(creditsFile, JSON.stringify(credits, null, 2) + '\n');
