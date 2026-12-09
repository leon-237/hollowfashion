// Back-office : produits (avec photos), commandes, rapprochement Wise.
// Protégé par authentification HTTP Basic.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { config, reconciliationEnabled } from './config.js';
import { db } from './db.js';
import { changeOrderStatus, listOrders } from './orders.js';
import { reconcileWiseTransfers } from './wise.js';

const adminPassword = config.admin.password || crypto.randomBytes(12).toString('base64url');
if (!config.admin.password) {
  console.warn(`⚠️  ADMIN_PASSWORD absent : mot de passe temporaire du back-office → ${adminPassword}`);
}

const digest = (value) => crypto.createHash('sha256').update(String(value)).digest();
const safeEqual = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));

const requireAuth = (req, res, next) => {
  const [scheme, encoded] = (req.headers.authorization || '').split(' ');
  if (scheme === 'Basic' && encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const idx = decoded.indexOf(':');
    const user = decoded.slice(0, idx);
    const pass = decoded.slice(idx + 1);
    if (idx > -1 && safeEqual(user, config.admin.user) && safeEqual(pass, adminPassword)) {
      return next();
    }
  }
  res.set('WWW-Authenticate', 'Basic realm="Back-office", charset="UTF-8"');
  return res.status(401).json({ error: 'Authentification requise.' });
};

export const adminRouter = Router();
adminRouter.use(requireAuth);

const slugify = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || 'produit';

const uniqueSlug = (base, ignoreId = null) => {
  let slug = base;
  let n = 2;
  while (db.prepare('SELECT 1 FROM products WHERE slug = ? AND id IS NOT ?').get(slug, ignoreId)) {
    slug = `${base}-${n++}`;
  }
  return slug;
};

const parseProduct = (body, { partial = false } = {}) => {
  const out = {};
  if (!partial || body.name !== undefined) {
    const name = String(body.name ?? '').trim();
    if (!name) throw Object.assign(new Error('Le nom est obligatoire.'), { status: 400 });
    out.name = name.slice(0, 160);
  }
  if (!partial || body.category !== undefined) {
    out.category = String(body.category ?? '').trim().slice(0, 80) || 'Divers';
  }
  if (!partial || body.description !== undefined) {
    out.description = String(body.description ?? '').trim().slice(0, 2000);
  }
  if (!partial || body.price !== undefined) {
    const price = Number(String(body.price).replace(',', '.'));
    if (!Number.isFinite(price) || price < 0) {
      throw Object.assign(new Error('Prix invalide.'), { status: 400 });
    }
    out.price_minor = Math.round(price * 100);
  }
  if (!partial || body.stock !== undefined) {
    const stock = Number.parseInt(body.stock, 10);
    if (!Number.isInteger(stock) || stock < 0) {
      throw Object.assign(new Error('Stock invalide.'), { status: 400 });
    }
    out.stock = stock;
  }
  if (!partial || body.active !== undefined) {
    out.active = body.active === false || body.active === 0 ? 0 : 1;
  }
  return out;
};

const updateProduct = (id, fields) => {
  const keys = Object.keys(fields);
  if (keys.length === 0) return;
  const sql = `UPDATE products SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`;
  db.prepare(sql).run(...keys.map((k) => fields[k]), id);
};

adminRouter.get('/products', (_req, res) => {
  res.json(db.prepare('SELECT * FROM products ORDER BY category, name').all().map(adminProduct));
});

const adminProduct = (p) => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  category: p.category,
  description: p.description,
  price: p.price_minor / 100,
  stock: p.stock,
  image: p.image,
  active: Boolean(p.active),
});

adminRouter.post('/products', (req, res, next) => {
  try {
    const fields = parseProduct(req.body || {});
    const slug = uniqueSlug(slugify(fields.name));
    const { lastInsertRowid } = db
      .prepare(`INSERT INTO products (slug, name, category, description, price_minor, stock, active, image)
                VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`)
      .run(slug, fields.name, fields.category, fields.description ?? '', fields.price_minor, fields.stock, fields.active ?? 1);
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(lastInsertRowid));
    res.status(201).json(adminProduct(row));
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/products/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Produit introuvable.' });
    const fields = parseProduct(req.body || {}, { partial: true });
    updateProduct(id, fields);
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    res.json(adminProduct(row));
  } catch (err) {
    next(err);
  }
});

// Photo envoyée en data URL (JPEG, PNG ou WebP, 3 Mo maximum).
adminRouter.post('/products/:id/image', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Produit introuvable.' });

    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(req.body?.dataUrl || '');
    if (!match) return res.status(400).json({ error: 'Image invalide (JPEG, PNG ou WebP attendu).' });

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
      return res.status(400).json({ error: "L'image doit faire moins de 3 Mo." });
    }

    fs.mkdirSync(config.uploadsDir, { recursive: true });
    const fileName = `${existing.slug}-${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(config.uploadsDir, fileName), buffer);
    const image = `/uploads/products/${fileName}`;
    updateProduct(id, { image });
    res.json(adminProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(id)));
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const used = db.prepare('SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1').get(id);
  if (used) {
    // Produit déjà commandé : on le désactive pour conserver l'historique.
    updateProduct(id, { active: 0 });
    return res.json({ archived: true });
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  return res.json({ deleted: true });
});

adminRouter.get('/orders', (req, res) => {
  res.json(listOrders(String(req.query.status || '')).map(adminOrder));
});

const adminOrder = (o) => ({
  id: o.id,
  reference: o.reference,
  status: o.status,
  createdAt: o.created_at,
  paidAt: o.paid_at,
  shippedAt: o.shipped_at,
  paymentRef: o.payment_ref,
  customer: {
    name: o.customer_name,
    email: o.customer_email,
    phone: o.customer_phone,
    address: o.address,
    city: o.city,
    postcode: o.postcode,
  },
  shippingMethod: o.shipping_method,
  paymentMethod: o.payment_method,
  currency: o.currency,
  subtotalMinor: o.subtotal_minor,
  shippingMinor: o.shipping_minor,
  totalMinor: o.total_minor,
  items: o.items.map((i) => ({
    name: i.product_name,
    quantity: i.quantity,
    unitPriceMinor: i.unit_price_minor,
  })),
});

adminRouter.post('/orders/:id/status', (req, res, next) => {
  try {
    const order = changeOrderStatus(Number(req.params.id), String(req.body?.status || ''));
    res.json(adminOrder(order));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/reconcile', async (_req, res, next) => {
  try {
    if (!reconciliationEnabled()) {
      return res.status(400).json({ error: 'Rapprochement Wise non configuré.' });
    }
    res.json(await reconcileWiseTransfers());
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/status', (_req, res) => {
  res.json({ reconciliationEnabled: reconciliationEnabled() });
});
