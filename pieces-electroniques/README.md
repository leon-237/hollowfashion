# ElecPièces — boutique de pièces électroniques

Boutique en ligne complète : catalogue avec photos, descriptions et prix, panier,
commande, paiement par virement Wise avec référence de commande, et back-office
pour gérer produits, photos, commandes et stock.

Stack : Node.js 22.13+ · Express · SQLite (module intégré `node:sqlite`) · HTML/CSS/JS sans framework.
Aucune dépendance native à compiler.

---

## 1. Lancer en local

```bash
cd pieces-electroniques
cp .env.example .env        # puis renseignez vos coordonnées Wise et ADMIN_PASSWORD
npm install
npm run images              # (optionnel) régénère les illustrations de départ
npm start                   # http://localhost:3000
```

- Site : `http://localhost:3000/`
- Back-office : `http://localhost:3000/admin.html` (identifiants `ADMIN_USER` / `ADMIN_PASSWORD`)

Si `ADMIN_PASSWORD` n'est pas défini, un mot de passe temporaire est affiché dans la console au démarrage.

## 2. Paiement : ce qui est en place

Le client valide sa commande sur le site ; il voit alors :

- le montant exact à virer,
- vos coordonnées bancaires Wise (titulaire, IBAN, BIC…),
- une **référence de commande unique** (ex. `PE-FU5E-MPSJ`) à mettre dans le libellé du virement.

La commande passe à **« Payée »** de deux façons :

| Mode | Quand l'utiliser | Comment |
|---|---|---|
| **Automatique (Wise API)** | Recommandé | Renseignez `WISE_API_TOKEN` et `WISE_PROFILE_ID`. Le bouton « Rapprocher les virements Wise » du back-office lit les crédits des 30 derniers jours et confirme les commandes dont la référence et le montant correspondent. |
| **Manuel** | Toujours disponible | Vous voyez le virement dans Wise, puis vous cliquez sur « Marquer payée » dans le back-office. |

### Ce que Wise ne permet pas

Wise n'est pas un processeur de cartes bancaires pour sites marchands : il ne permet pas
de saisir une carte directement sur votre site pour encaisser un client. La solution proposée
est donc le **virement avec référence**, qui fonctionne bien pour une boutique de composants
à panier moyen, mais impose au client de faire un virement.

Pour accepter les **cartes bancaires directement sur le site** sans Stripe, il faut un autre
prestataire (PayPal, Mollie, Adyen, ou un agrégateur local selon votre pays comme CinetPay ou
Flutterwave). Le code est prévu pour l'accueillir : ajoutez un fournisseur dans `src/payments.js`
(méthode `paymentMethods`), sans toucher au reste de la boutique.

## 3. Configuration (.env)

| Variable | Rôle |
|---|---|
| `SHOP_NAME`, `CURRENCY`, `LOCALE` | Nom affiché, devise (`GBP`, `EUR`…), format des montants |
| `DB_PATH` | Fichier SQLite. En production, placez-le sur un disque persistant |
| `ADMIN_USER`, `ADMIN_PASSWORD` | Accès au back-office (obligatoire en production) |
| `SHIPPING_STANDARD_PENCE`, `SHIPPING_FREE_OVER_PENCE` | Frais de livraison et seuil de livraison offerte, en centimes (350 = 3,50) |
| `WISE_ACCOUNT_HOLDER`, `WISE_IBAN`, `WISE_BIC`, `WISE_ACCOUNT_NUMBER`, `WISE_SORT_CODE` | Coordonnées affichées au client (renseignez celles qui existent sur votre compte) |
| `WISE_API_TOKEN`, `WISE_PROFILE_ID` | Rapprochement automatique (optionnel) |
| `WISE_API_BASE` | `https://api.wise.com` en production, `https://api.sandbox.transferwise.tech` pour tester |

Créer le token : Wise → Settings → Integrations and tools → API tokens (token personnel).
Récupérez le profil ID avec `GET /v1/profiles` (l'`id` de votre profil).

> ⚠️ Le rapprochement Wise est implémenté d'après la documentation de l'API
> (`/v4/profiles/{id}/balances` et `/v1/profiles/{id}/balance-statements/{balanceId}/statement.json`).
> Testez-le d'abord avec `WISE_API_BASE` sur le sandbox avant de l'utiliser en production.

## 4. Catalogue et photos

- Le catalogue de départ contient 15 produits d'exemple (prix et stock fictifs). Modifiez-les
  ou supprimez-les depuis le back-office.
- Les illustrations SVG de départ sont générées par `npm run images` (source : `src/catalog-seed.js`).
  **Remplacez-les par de vraies photos** via le back-office (Produits → Modifier → Photo).
  Les photos sont enregistrées dans `public/uploads/products/`.
- Quand un produit a déjà été commandé, « Supprimer » le **désactive** au lieu de le supprimer,
  pour conserver l'historique des commandes.

## 5. Cycle de vie d'une commande

```
En attente de paiement ──► Payée ──► Expédiée
          │                  │
          └────► Annulée ◄───┘
```

- Le stock est décrémenté à la commande et restitué si la commande est annulée.
- Une commande expédiée ne peut plus être annulée.
- Un remboursement éventuel se fait manuellement dans votre banque : l'application ne gère pas les remboursements.

## 6. Mise en production

Hébergement : tout service qui fait tourner un processus Node (Render, Railway, Fly.io, un VPS…).
**GitHub Pages ne convient pas** : il ne sert que des fichiers statiques, et cette application a besoin
d'un serveur pour enregistrer les commandes et protéger le back-office.

Étapes minimales :

1. Définir toutes les variables du `.env` dans l'hébergeur (jamais dans le dépôt Git).
2. Définir `ADMIN_PASSWORD` avec un mot de passe long et unique.
3. Monter un disque persistant et pointer `DB_PATH` dessus (sinon commandes et photos disparaissent au redéploiement).
4. Commande de démarrage : `npm start`. Node 22.13 ou plus récent est requis.
5. Activer HTTPS (la plupart des hébergeurs le font automatiquement).

## 7. Structure du projet

```
server.js                 point d'entrée Express
src/config.js             lecture des variables d'environnement
src/db.js                 schéma SQLite et catalogue de départ
src/catalog-seed.js       liste des produits d'exemple
src/orders.js             création de commande, stock, statuts
src/payments.js           moyens de paiement et instructions affichées
src/wise.js               rapprochement automatique des virements Wise
src/api.js                API publique (catalogue, commandes)
src/admin.js              API du back-office (protégée)
scripts/generate-images.js  génère les illustrations SVG de départ
public/                   pages (catalogue, panier, commande, back-office)
```

## 8. Limites connues / à prévoir

- Pas encore d'e-mails automatiques (confirmation de commande, expédition). À ajouter via Resend ou SMTP.
- Pas de comptes clients : le suivi se fait par la référence de commande.
- Pas de pages légales (mentions légales, CGV, politique de retour) : à ajouter avant l'ouverture.
- Les prix sont saisis TTC et sans calcul de TVA automatique.
