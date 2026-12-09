// Moyens de paiement proposés au client.
// Aujourd'hui : virement bancaire via Wise (référence de commande obligatoire).
// Pour accepter les cartes bancaires, il faut un processeur de paiement (acquéreur) : ajoutez-le ici
// comme un nouveau fournisseur, sans toucher au reste de la boutique.
import { config } from './config.js';

const hasBankDetails = () =>
  Boolean(config.wise.iban || config.wise.accountNumber);

export const paymentMethods = {
  wise_transfer: {
    id: 'wise_transfer',
    label: 'Virement bancaire (Wise)',
    description:
      'Effectuez un virement depuis votre banque avec la référence de commande. Votre commande est confirmée dès réception du virement.',
    available: hasBankDetails,
  },
};

export const listAvailablePaymentMethods = () =>
  Object.values(paymentMethods)
    .filter((m) => m.available())
    .map(({ id, label, description }) => ({ id, label, description }));

// Instructions affichées au client sur la page de commande.
export const paymentInstructions = (order) => {
  if (order.payment_method !== 'wise_transfer') return null;
  const w = config.wise;
  const details = [
    ['Titulaire', w.accountHolder],
    ['IBAN', w.iban],
    ['BIC / SWIFT', w.bic],
    ['Numéro de compte', w.accountNumber],
    ['Sort code', w.sortCode],
  ].filter(([, value]) => value);

  return {
    method: 'wise_transfer',
    amountMinor: order.total_minor,
    currency: order.currency,
    reference: order.reference,
    details: details.map(([label, value]) => ({ label, value })),
    note: `Indiquez impérativement la référence ${order.reference} dans le libellé du virement.`,
  };
};
