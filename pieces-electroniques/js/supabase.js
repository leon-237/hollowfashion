// Client Supabase pour les comptes clients. La clé utilisée est la clé publique (publishable) :
// elle est faite pour le navigateur, la sécurité repose sur les règles RLS de la table orders.
import { createClient } from './vendor/supabase.esm.js';
import { loadConfig } from './common.js';

let clientPromise;

export function getSupabase() {
  clientPromise ??= loadConfig().then((config) => {
    if (!config.supabase?.url || !config.supabase?.publishableKey) return null;
    return createClient(config.supabase.url, config.supabase.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  });
  return clientPromise;
}
