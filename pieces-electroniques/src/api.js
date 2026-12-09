// API publique : catalogue, commandes et suivi de commande.
import { Router } from 'express';
import { config } from './config.js';
import { db } from './db.js';
import { createOrder, getOrderByReference, publicOrder } from './orders.js';
import { listAvailablePaymentMethods } from './payments.js';

export const apiRouter = Router();

const toProduct = (p) => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  category: p.category,
  description: p.description,
  priceMinor: p.price_minor,
  stock: p.stock,
  image: p.image,
});

apiRouter.get('/config', (_req, res) => {
  res.json({
    shopName: config.shopName,
    currency: config.currency,
    locale: config.locale,
    shipping: {
      standardMinor: config.shipping.standardPence,
      freeOverMinor: config.shipping.freeOverPence,
    },
    paymentMethods: listAvailablePaymentMethods(),
  });
});

apiRouter.get('/categories', (_req, res) => {
  const rows = db
    .prepare('SELECT DISTINCT category FROM products WHERE active = 1 ORDER BY category')
    .all();
  res.json(rows.map((r) => r.category));
});

apiRouter.get('/products', (req, res) => {
  const q = `%${String(req.query.q || '').trim()}%`;
  const category = String(req.query.category || '');
  const rows = db
    .prepare(`SELECT * FROM products
              WHERE active = 1
                AND (name LIKE ? OR description LIKE ?)
                AND (? = '' OR category = ?)
              ORDER BY category, name`)
    .all(q, q, category, category);
  res.json(rows.map(toProduct));
});

apiRouter.get('/products/:slug', (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE slug = ? AND active = 1').get(req.params.slug);
  if (!p) return res.status(404).json({ error: 'Produit introuvable.' });
  res.json(toProduct(p));
});

apiRouter.post('/orders', (req, res, next) => {
  try {
    const order = createOrder(req.body || {});
    res.status(201).json(publicOrder(order));
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/orders/:reference', (req, res) => {
  const order = getOrderByReference(req.params.reference);
  if (!order) return res.status(404).json({ error: 'Commande introuvable.' });
  res.json(publicOrder(order));
});
