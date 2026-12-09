import crypto from 'node:crypto';
import { config } from './config.js';
import { db, transaction } from './db.js';
import { paymentMethods, paymentInstructions } from './payments.js';

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

const REFERENCE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans caractères ambigus (0/O, 1/I)
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUSES = ['pending_payment', 'paid', 'shipped', 'cancelled'];
const TRANSITIONS = {
  pending_payment: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: [],
  cancelled: [],
};

const clean = (value, max = 200) => String(value ?? '').trim().slice(0, max);

const makeReference = () => {
  let code = '';
  for (let i = 0; i < 8; i++) code += REFERENCE_CHARS[crypto.randomInt(REFERENCE_CHARS.length)];
  return `PE-${code.slice(0, 4)}-${code.slice(4)}`;
};

export const normalizeReference = (value) =>
  String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const withItems = (order) => {
  if (!order) return null;
  const items = db
    .prepare('SELECT product_id, product_name, unit_price_minor, quantity FROM order_items WHERE order_id = ? ORDER BY id')
    .all(order.id);
  return { ...order, items };
};

export const getOrderByReference = (reference) => {
  const row = db.prepare('SELECT * FROM orders WHERE reference = ?').get(normalizeReference(reference).replace(/^PE(\w{4})(\w{4})$/, 'PE-$1-$2'));
  return withItems(row);
};

export const getOrderById = (id) => withItems(db.prepare('SELECT * FROM orders WHERE id = ?').get(id));

export const createOrder = (body) => {
  const customer = body.customer || {};
  const name = clean(customer.name);
  const email = clean(customer.email, 254).toLowerCase();
  const phone = clean(customer.phone, 40);

  if (!name) throw new ValidationError('Le nom est obligatoire.');
  if (!EMAIL.test(email)) throw new ValidationError('Adresse e-mail invalide.');
  if (phone.length < 6) throw new ValidationError('Numéro de téléphone invalide.');

  const shippingMethod = body.shippingMethod;
  if (shippingMethod !== 'delivery' && shippingMethod !== 'pickup') {
    throw new ValidationError('Mode de livraison invalide.');
  }

  let address = null;
  let city = null;
  let postcode = null;
  if (shippingMethod === 'delivery') {
    address = clean(customer.address);
    city = clean(customer.city);
    postcode = clean(customer.postcode, 20);
    if (!address || !city || !postcode) {
      throw new ValidationError("L'adresse de livraison est incomplète.");
    }
  }

  const method = paymentMethods[body.paymentMethod];
  if (!method || !method.available()) throw new ValidationError('Moyen de paiement indisponible.');

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0 || rawItems.length > 50) throw new ValidationError('Panier invalide.');

  // Regroupe les quantités par produit ; les prix sont relus en base, jamais pris du client.
  const wanted = new Map();
  for (const item of rawItems) {
    const id = Number(item?.productId);
    const qty = Number(item?.quantity);
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new ValidationError('Article invalide dans le panier.');
    }
    wanted.set(id, (wanted.get(id) || 0) + qty);
  }

  return transaction(() => {
    const lines = [];
    for (const [id, qty] of wanted) {
      const product = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(id);
      if (!product) throw new ValidationError(`Produit indisponible (#${id}).`);
      if (product.stock < qty) {
        throw new ValidationError(`Stock insuffisant pour « ${product.name} » (disponible : ${product.stock}).`);
      }
      lines.push({ product, qty });
    }

    const subtotal = lines.reduce((sum, l) => sum + l.product.price_minor * l.qty, 0);
    const shipping =
      shippingMethod === 'pickup' || subtotal >= config.shipping.freeOverPence
        ? 0
        : config.shipping.standardPence;
    const total = subtotal + shipping;

    let reference;
    do {
      reference = makeReference();
    } while (db.prepare('SELECT 1 FROM orders WHERE reference = ?').get(reference));

    const { lastInsertRowid } = db
      .prepare(`INSERT INTO orders
        (reference, status, customer_name, customer_email, customer_phone, address, city, postcode,
         shipping_method, payment_method, subtotal_minor, shipping_minor, total_minor, currency)
        VALUES (?, 'pending_payment', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(reference, name, email, phone, address, city, postcode, shippingMethod, method.id, subtotal, shipping, total, config.currency);

    for (const { product, qty } of lines) {
      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(qty, product.id);
      db.prepare(`INSERT INTO order_items (order_id, product_id, product_name, unit_price_minor, quantity)
        VALUES (?, ?, ?, ?, ?)`).run(lastInsertRowid, product.id, product.name, product.price_minor, qty);
    }

    return getOrderById(Number(lastInsertRowid));
  });
};

// Vue publique : aucune donnée personnelle, seulement ce que le client doit voir ou payer.
export const publicOrder = (order) => ({
  reference: order.reference,
  status: order.status,
  createdAt: order.created_at,
  paidAt: order.paid_at,
  shippingMethod: order.shipping_method,
  paymentMethod: order.payment_method,
  currency: order.currency,
  subtotalMinor: order.subtotal_minor,
  shippingMinor: order.shipping_minor,
  totalMinor: order.total_minor,
  items: order.items.map((i) => ({
    name: i.product_name,
    quantity: i.quantity,
    unitPriceMinor: i.unit_price_minor,
  })),
  payment: order.status === 'pending_payment' ? paymentInstructions(order) : null,
});

export const setOrderPaid = (orderId, paymentRef = null) =>
  db
    .prepare(`UPDATE orders SET status = 'paid', paid_at = datetime('now'), payment_ref = ?
              WHERE id = ? AND status = 'pending_payment'`)
    .run(paymentRef, orderId).changes === 1;

export const changeOrderStatus = (orderId, nextStatus) => {
  if (!STATUSES.includes(nextStatus)) throw new ValidationError('Statut inconnu.');
  return transaction(() => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order) throw new ValidationError('Commande introuvable.');
    if (!TRANSITIONS[order.status].includes(nextStatus)) {
      throw new ValidationError(`Passage de « ${order.status} » à « ${nextStatus} » impossible.`);
    }

    if (nextStatus === 'cancelled') {
      // Remet le stock à disposition. Un éventuel remboursement reste à traiter manuellement.
      const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(orderId);
      for (const item of items) {
        db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(item.quantity, item.product_id);
      }
    }
    if (nextStatus === 'shipped') {
      db.prepare("UPDATE orders SET status = 'shipped', shipped_at = datetime('now') WHERE id = ?").run(orderId);
    } else if (nextStatus === 'paid') {
      db.prepare("UPDATE orders SET status = 'paid', paid_at = datetime('now') WHERE id = ?").run(orderId);
    } else {
      db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(nextStatus, orderId);
    }
    return getOrderById(orderId);
  });
};

export const listOrders = (status) => {
  const rows = status && STATUSES.includes(status)
    ? db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY id DESC LIMIT 200').all(status)
    : db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 200').all();
  return rows.map(withItems);
};
