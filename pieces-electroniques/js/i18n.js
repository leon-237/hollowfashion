// Langue de l'interface : français (par défaut) ou anglais.
// La langue est détectée depuis le navigateur du client, et peut être changée dans l'en-tête.
const STORE_KEY = 'elecpieces.lang';
const LOCALES = { fr: 'fr-FR', en: 'en-GB' };

const DICT = {
  fr: {
    'nav.catalogue': 'Catalogue',
    'nav.cart': 'Panier',
    'lang.label': 'Langue',
    'footer.credits': 'Crédits photos',
    'footer.rights': 'Tous droits réservés.',

    'index.title': 'Catalogue — pièces auto',
    'index.metaDescription': 'Pièces de rechange automobiles : freinage, filtration, allumage, électricité et plus.',
    'index.h1': 'Pièces de rechange auto',
    'index.tagline': 'Pièces de rechange pour véhicules particuliers. Paiement par virement bancaire avec référence de commande.',
    'index.search': 'Rechercher : plaquettes, batterie, alternateur…',
    'index.searchLabel': 'Rechercher',
    'index.allCategories': 'Toutes les catégories',
    'index.categoryLabel': 'Catégorie',
    'index.empty': 'Aucun produit ne correspond à votre recherche.',
    'index.loadError': 'Impossible de charger le catalogue ({msg}).',

    'card.add': 'Ajouter',
    'card.toast': '« {name} » ajouté au panier',
    'card.article': 'Article',
    'card.perUnit': "l'unité",
    'card.noPhoto': 'Photo à venir',

    'stock.out': 'Rupture de stock',
    'stock.low': 'Plus que {n} en stock',
    'stock.ok': 'En stock',

    'cart.title': 'Panier',
    'cart.docTitle': 'Panier et commande',
    'cart.docPrefix': 'Panier',
    'cart.empty': 'Votre panier est vide.',
    'cart.browse': 'Voir le catalogue',
    'cart.loadError': 'Impossible de charger le panier ({msg}).',
    'cart.decrease': 'Diminuer',
    'cart.increase': 'Augmenter',
    'cart.quantity': 'Quantité',
    'cart.remove': 'Retirer',
    'cart.subtotal': 'Sous-total',
    'cart.shipping': 'Livraison',
    'cart.free': 'Offerte / retrait',
    'cart.total': 'Total',
    'cart.contact': 'Vos coordonnées',
    'cart.name': 'Nom complet',
    'cart.email': 'E-mail',
    'cart.phone': 'Téléphone',
    'cart.deliveryTitle': 'Livraison',
    'cart.delivery': 'Livraison à domicile',
    'cart.freeOver': "Offerte dès {min} d'achat, sinon {price}",
    'cart.pickup': 'Retrait',
    'cart.pickupNote': 'Gratuit, sur rendez-vous après confirmation',
    'cart.address': 'Adresse',
    'cart.city': 'Ville',
    'cart.postcode': 'Code postal',
    'cart.paymentTitle': 'Paiement',
    'cart.bankTransfer': 'Virement bancaire',
    'cart.bankNote': 'Vous recevez les coordonnées et une référence de commande à indiquer dans le libellé. La commande est confirmée à réception du virement.',
    'cart.submit': 'Valider la commande',
    'cart.hint': 'Votre commande est enregistrée sur cet appareil. Envoyez-la ensuite par e-mail à la boutique depuis la page suivante.',
    'err.name': 'Le nom est obligatoire.',
    'err.email': 'Adresse e-mail invalide.',
    'err.phone': 'Numéro de téléphone invalide.',
    'err.address': "L'adresse de livraison est incomplète.",

    'order.title': 'Ma commande',
    'order.heading': 'Commande {ref}',
    'order.notFound': "Commande {ref} introuvable sur cet appareil. Si vous l'avez passée depuis un autre appareil, contactez la boutique avec votre référence.",
    'order.error': 'Erreur : {msg}',
    'order.status': 'En attente de paiement',
    'order.placedOn': 'Passée le {date}',
    'order.step1': '1. Envoyez votre commande à la boutique',
    'order.step1Text': "Cliquez sur le bouton ci-dessous pour envoyer la commande par e-mail. Si rien ne s'ouvre, écrivez à {email} en indiquant la référence.",
    'order.sendEmail': 'Envoyer la commande par e-mail',
    'order.step2': '2. Effectuez le virement',
    'order.exactAmount': 'Montant exact à virer :',
    'order.holder': 'Titulaire',
    'order.amount': 'Montant',
    'order.copy': 'Copier',
    'order.noBank': 'Les coordonnées bancaires ne sont pas encore renseignées. Contactez la boutique avant de payer.',
    'order.refLabel': 'Référence à indiquer dans le libellé du virement',
    'order.refNotice': 'Sans la référence, le virement ne peut pas être rattaché à votre commande. La commande est confirmée à réception du virement.',
    'order.summary': 'Récapitulatif',
    'order.copied': 'Copié dans le presse-papiers',
    'order.copyFailed': 'Copie impossible : sélectionnez le texte manuellement',

    'credits.title': 'Crédits photos',
    'credits.intro': 'Certaines photos sont fournies par la boutique ; les autres proviennent de Wikimedia Commons, sous leur licence libre respective.',
    'credits.product': 'Produit',
    'credits.author': 'Auteur',
    'credits.license': 'Licence',
    'credits.source': 'Source',
    'credits.sourceLink': 'Source',
    'credits.pending': 'Photo à venir',
    'credits.ownAuthor': 'Auto Exchange (photo fournie)',
    'credits.ownLicense': 'Photo fournie par la boutique',

    'cat.Freinage': 'Freinage',
    'cat.Entretien': 'Entretien',
    'cat.Allumage': 'Allumage',
    'cat.Électricité': 'Électricité',
    'cat.Suspension': 'Suspension',
    'cat.Moteur': 'Moteur',
    'cat.Refroidissement': 'Refroidissement',
    'cat.Visibilité': 'Visibilité',
    'cat.Éclairage': 'Éclairage',
    'cat.Pneumatiques': 'Pneumatiques',
    'cat.Transmission': 'Transmission',
    'cat.Roulements': 'Roulements',
  },
  en: {
    'nav.catalogue': 'Catalogue',
    'nav.cart': 'Basket',
    'lang.label': 'Language',
    'footer.credits': 'Photo credits',
    'footer.rights': 'All rights reserved.',

    'index.title': 'Catalogue — car parts',
    'index.metaDescription': 'Replacement car parts: braking, filtration, ignition, electrical and more.',
    'index.h1': 'Replacement car parts',
    'index.tagline': 'Replacement parts for private cars. Payment by bank transfer with an order reference.',
    'index.search': 'Search: brake pads, battery, alternator…',
    'index.searchLabel': 'Search',
    'index.allCategories': 'All categories',
    'index.categoryLabel': 'Category',
    'index.empty': 'No product matches your search.',
    'index.loadError': 'Unable to load the catalogue ({msg}).',

    'card.add': 'Add',
    'card.toast': '“{name}” added to your basket',
    'card.article': 'Item',
    'card.perUnit': 'each',
    'card.noPhoto': 'Photo coming soon',

    'stock.out': 'Out of stock',
    'stock.low': 'Only {n} left',
    'stock.ok': 'In stock',

    'cart.title': 'Basket',
    'cart.docTitle': 'Basket and checkout',
    'cart.docPrefix': 'Basket',
    'cart.empty': 'Your basket is empty.',
    'cart.browse': 'Browse the catalogue',
    'cart.loadError': 'Unable to load the basket ({msg}).',
    'cart.decrease': 'Decrease',
    'cart.increase': 'Increase',
    'cart.quantity': 'Quantity',
    'cart.remove': 'Remove',
    'cart.subtotal': 'Subtotal',
    'cart.shipping': 'Shipping',
    'cart.free': 'Free / collection',
    'cart.total': 'Total',
    'cart.contact': 'Your details',
    'cart.name': 'Full name',
    'cart.email': 'Email',
    'cart.phone': 'Phone',
    'cart.deliveryTitle': 'Delivery',
    'cart.delivery': 'Home delivery',
    'cart.freeOver': 'Free from {min} spent, otherwise {price}',
    'cart.pickup': 'Collection',
    'cart.pickupNote': 'Free, by appointment after confirmation',
    'cart.address': 'Address',
    'cart.city': 'Town / city',
    'cart.postcode': 'Postcode',
    'cart.paymentTitle': 'Payment',
    'cart.bankTransfer': 'Bank transfer',
    'cart.bankNote': 'You will receive the bank details and an order reference to quote in the transfer. The order is confirmed when the transfer is received.',
    'cart.submit': 'Place order',
    'cart.hint': 'Your order is saved on this device. Then send it to the shop by email from the next page.',
    'err.name': 'Name is required.',
    'err.email': 'Invalid email address.',
    'err.phone': 'Invalid phone number.',
    'err.address': 'The delivery address is incomplete.',

    'order.title': 'My order',
    'order.heading': 'Order {ref}',
    'order.notFound': 'Order {ref} was not found on this device. If you placed it from another device, contact the shop with your reference.',
    'order.error': 'Error: {msg}',
    'order.status': 'Awaiting payment',
    'order.placedOn': 'Placed on {date}',
    'order.step1': '1. Send your order to the shop',
    'order.step1Text': 'Click the button below to send the order by email. If nothing opens, write to {email} and quote the reference.',
    'order.sendEmail': 'Send order by email',
    'order.step2': '2. Make the bank transfer',
    'order.exactAmount': 'Exact amount to transfer:',
    'order.holder': 'Account holder',
    'order.amount': 'Amount',
    'order.copy': 'Copy',
    'order.noBank': 'Bank details are not available yet. Contact the shop before paying.',
    'order.refLabel': 'Reference to quote in the transfer',
    'order.refNotice': 'Without the reference, the transfer cannot be matched to your order. The order is confirmed when the transfer is received.',
    'order.summary': 'Summary',
    'order.copied': 'Copied to clipboard',
    'order.copyFailed': 'Copy failed: select the text manually',

    'credits.title': 'Photo credits',
    'credits.intro': 'Some photos are supplied by the shop; the others come from Wikimedia Commons under their respective free licences.',
    'credits.product': 'Product',
    'credits.author': 'Author',
    'credits.license': 'Licence',
    'credits.source': 'Source',
    'credits.sourceLink': 'Source',
    'credits.pending': 'Photo coming soon',
    'credits.ownAuthor': 'Auto Exchange (supplied photo)',
    'credits.ownLicense': 'Photo supplied by the shop',

    'cat.Freinage': 'Braking',
    'cat.Entretien': 'Maintenance',
    'cat.Allumage': 'Ignition',
    'cat.Électricité': 'Electrical',
    'cat.Suspension': 'Suspension',
    'cat.Moteur': 'Engine',
    'cat.Refroidissement': 'Cooling',
    'cat.Visibilité': 'Visibility',
    'cat.Éclairage': 'Lighting',
    'cat.Pneumatiques': 'Tyres',
    'cat.Transmission': 'Transmission',
    'cat.Roulements': 'Bearings',
  },
};

export function currentLang() {
  const saved = localStorage.getItem(STORE_KEY);
  if (saved === 'fr' || saved === 'en') return saved;
  return (navigator.language || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr';
}

export const localeFor = () => LOCALES[currentLang()];

export function t(key, vars = {}) {
  const lang = currentLang();
  let text = DICT[lang][key] ?? DICT.fr[key] ?? key;
  for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, value);
  return text;
}

// Nom ou description d'un produit dans la langue choisie (repli sur le français).
export function productText(product, field) {
  if (currentLang() !== 'fr' && product.en?.[field]) return product.en[field];
  return product[field];
}

export function categoryLabel(category) {
  const key = `cat.${category}`;
  const label = t(key);
  return label === key ? category : label;
}

// Traduit les éléments statiques de la page (data-i18n...) et ajoute le sélecteur de langue.
export function applyLanguage() {
  document.documentElement.lang = currentLang();
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.querySelectorAll('[data-i18n-content]').forEach((el) => { el.setAttribute('content', t(el.dataset.i18nContent)); });

  const nav = document.querySelector('.site-header nav');
  if (nav && !nav.querySelector('.lang-switch')) {
    const select = document.createElement('select');
    select.className = 'lang-switch';
    select.setAttribute('aria-label', t('lang.label'));
    select.innerHTML = '<option value="fr">Français</option><option value="en">English</option>';
    select.value = currentLang();
    select.addEventListener('change', () => {
      localStorage.setItem(STORE_KEY, select.value);
      window.location.reload();
    });
    nav.appendChild(select);
  }
}
