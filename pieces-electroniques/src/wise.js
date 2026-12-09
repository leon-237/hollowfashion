// Rapprochement automatique des virements entrants via l'API Wise.
// Nécessite WISE_API_TOKEN et WISE_PROFILE_ID. Sans ces variables, la confirmation
// se fait manuellement depuis le back-office.
import { config, reconciliationEnabled } from './config.js';
import { db } from './db.js';
import { normalizeReference, setOrderPaid } from './orders.js';

const wiseGet = async (pathname, params = {}) => {
  const url = new URL(config.wise.apiBase + pathname);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${config.wise.apiToken}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) throw new Error(`API Wise : erreur ${res.status} sur ${pathname}`);
  return res.json();
};

// Relit les crédits des 30 derniers jours et marque comme payées les commandes dont
// la référence figure dans le libellé du virement, pour un montant suffisant.
export const reconcileWiseTransfers = async () => {
  if (!reconciliationEnabled()) {
    throw new Error('Rapprochement Wise non configuré (WISE_API_TOKEN et WISE_PROFILE_ID requis).');
  }

  const pending = db
    .prepare("SELECT * FROM orders WHERE status = 'pending_payment' AND payment_method = 'wise_transfer'")
    .all();
  if (pending.length === 0) return { checked: 0, matched: [] };

  const profile = config.wise.profileId;
  const balances = await wiseGet(`/v4/profiles/${profile}/balances`, { types: 'STANDARD' });
  const balance = balances.find((b) => b.currency === config.currency);
  if (!balance) throw new Error(`Aucun solde ${config.currency} sur le profil Wise.`);

  const end = new Date();
  const start = new Date(end.getTime() - 30 * 24 * 3600 * 1000);
  const statement = await wiseGet(
    `/v1/profiles/${profile}/balance-statements/${balance.id}/statement.json`,
    {
      currency: config.currency,
      intervalStart: start.toISOString(),
      intervalEnd: end.toISOString(),
      type: 'COMPACT',
    }
  );

  const credits = (statement.transactions || []).filter(
    (t) => t.type === 'CREDIT' && t.amount?.currency === config.currency
  );

  const usedRefs = new Set(
    db.prepare('SELECT payment_ref FROM orders WHERE payment_ref IS NOT NULL').all().map((r) => r.payment_ref)
  );
  const matched = [];

  for (const order of pending) {
    const ref = normalizeReference(order.reference);
    const tx = credits.find((t) => {
      const txRef = t.referenceNumber || `${t.date}|${t.amount.value}|${t.details?.paymentReference}`;
      return (
        !usedRefs.has(txRef) &&
        normalizeReference(t.details?.paymentReference).includes(ref) &&
        Math.round(Number(t.amount.value) * 100) >= order.total_minor
      );
    });
    if (tx) {
      const txRef = tx.referenceNumber || `${tx.date}|${tx.amount.value}|${tx.details?.paymentReference}`;
      if (setOrderPaid(order.id, txRef)) {
        usedRefs.add(txRef);
        matched.push(order.reference);
      }
    }
  }

  return { checked: pending.length, matched };
};
