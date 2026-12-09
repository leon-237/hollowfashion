import path from 'node:path';

const env = process.env;

const int = (value, fallback) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
};

export const config = {
  port: int(env.PORT, 3000),
  shopName: env.SHOP_NAME || 'ElecPièces',
  currency: (env.CURRENCY || 'GBP').toUpperCase(),
  locale: env.LOCALE || 'fr-FR',
  dbPath: path.resolve(env.DB_PATH || './data/shop.db'),
  uploadsDir: path.resolve('public/uploads/products'),

  admin: {
    user: env.ADMIN_USER || 'admin',
    // Si absent, un mot de passe aléatoire est généré au démarrage et affiché dans les logs.
    password: env.ADMIN_PASSWORD || null,
  },

  shipping: {
    standardPence: int(env.SHIPPING_STANDARD_PENCE, 350),
    freeOverPence: int(env.SHIPPING_FREE_OVER_PENCE, 5000),
  },

  wise: {
    accountHolder: env.WISE_ACCOUNT_HOLDER || '',
    iban: env.WISE_IBAN || '',
    bic: env.WISE_BIC || '',
    accountNumber: env.WISE_ACCOUNT_NUMBER || '',
    sortCode: env.WISE_SORT_CODE || '',
    apiToken: env.WISE_API_TOKEN || '',
    profileId: env.WISE_PROFILE_ID || '',
    apiBase: (env.WISE_API_BASE || 'https://api.wise.com').replace(/\/$/, ''),
  },
};

export const reconciliationEnabled = () =>
  Boolean(config.wise.apiToken && config.wise.profileId);
