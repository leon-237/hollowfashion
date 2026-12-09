# Auto Exchange — boutique de pièces de rechange automobiles

Boutique statique (HTML, CSS, JavaScript sans framework), publiable sur **GitHub Pages**.
Pas de serveur ni de base de données : le catalogue vit dans un fichier JSON, le panier dans le
navigateur, et la commande part par e-mail avec une référence à indiquer dans le virement.

URL une fois publié : `https://hollowfashion.com/pieces-electroniques/` (dossier du dépôt `leon-237/hollowfashion`).

## Structure

```
index.html            catalogue (recherche, catégories, ajout au panier)
cart.html             panier et formulaire de commande
order.html            confirmation : référence, coordonnées bancaires, envoi par e-mail
credits.html          crédits photos (auteurs et licences)
css/app.css           styles
js/                   logique côté navigateur
data/config.json      nom de la boutique, e-mail, frais de livraison, coordonnées Wise
data/products.json    catalogue : nom, catégorie, prix, stock, description, photo
data/photo-credits.json  auteur et licence de chaque photo (généré)
images/products/      photos des produits
scripts/fetch-photos.mjs  récupère des photos libres de droits sur Wikimedia Commons
```

## Modifier le catalogue

Éditez `data/products.json` (directement sur GitHub, bouton crayon) :

```json
{ "slug": "filtre-huile", "name": "Filtre à huile moteur", "category": "Entretien",
  "price": 8.5, "stock": 80, "description": "…", "image": "images/products/filtre-huile.jpg" }
```

- `price` est en unités principales (8.5 = 8,50 £).
- `slug` doit rester unique : c'est l'identifiant utilisé par le panier.
- `stock` est indicatif : le site n'empêche pas une commande au-delà du stock. Vérifiez à réception de l'e-mail.
- Pour remplacer une photo, déposez le fichier dans `images/products/` et mettez son chemin dans `image`.

## Configurer la boutique

Éditez `data/config.json` :

- `shopEmail` : adresse qui reçoit les commandes (bouton « Envoyer la commande par e-mail »).
- `shipping` : frais de livraison et seuil de livraison offerte.
- `wise` : titulaire, IBAN, BIC, numéro de compte et sort code affichés au client.
  Tant que ces champs contiennent « A RENSEIGNER », la page de commande affiche un avertissement.

## Parcours de paiement

1. Le client remplit son panier puis le formulaire. Une référence `PE-XXXX-XXXX` est créée.
2. La page de confirmation affiche le montant exact, vos coordonnées Wise et la référence.
3. Le client envoie la commande par e-mail (bouton prérempli) et fait le virement avec la référence.
4. Vous confirmez le virement dans Wise, puis vous préparez la commande.

Le paiement est donc un virement avec référence, pas un paiement par carte sur le site :
Wise ne propose pas d'encaissement de cartes sur un site marchand. Pour les cartes, il faudra un
prestataire dédié (PayPal, Mollie, Adyen…).

## Langue

Le site est en français ou en anglais. La langue est détectée depuis le navigateur du client (anglais si `en`, français sinon), et peut être changée dans l’en-tête. Les textes sont dans `js/i18n.js` ; les noms et descriptions anglais des produits sont dans `data/products.json` (champ `en`). Les e-mails envoyés à la boutique restent en français.

## Photos et licences

Les photos viennent de Wikimedia Commons, sous licences libres (Creative Commons ou domaine public).
Chaque auteur et licence est listé sur `credits.html`. Pour regénérer ou remplacer une photo :

```bash
node scripts/fetch-photos.mjs            # tous les produits
node scripts/fetch-photos.mjs <slug>     # un seul produit
```

Vérifiez toujours qu'une photo montre bien le produit vendu : Wikimedia donne des équivalents,
pas forcément le modèle exact. Une photo de votre propre produit est préférable.

Les pièces sans photo affichent le visuel `images/placeholder.svg` « Photo à venir ». Pour l’ajouter : déposez la photo dans `images/products/`, mettez son chemin dans `image` de `data/products.json` et ajoutez l’auteur et la licence dans `data/photo-credits.json`.

## Publier sur GitHub Pages

Le dépôt publie déjà son contenu via GitHub Pages. Une fois la branche fusionnée sur la branche
publiée, la boutique est disponible à `/pieces-electroniques/`. Les fichiers sont servis tels quels
(le code source est donc lisible publiquement, ce qui n'expose aucun secret : il n'y en a pas dans ce projet).

## Limites connues

- Pas de stock automatique ni de confirmation de virement automatique (pas de serveur pour appeler l'API Wise sans exposer de secret).
- Pas d'e-mail de confirmation automatique : c'est la boutique qui répond manuellement.
- Pas de pages légales (mentions légales, CGV, retours) : à ajouter avant l'ouverture.
- Les prix sont saisis TTC, sans calcul de TVA automatique.
