import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types.js';

export type Db = SupabaseClient<Database>;

let adminClient: Db | undefined;

/**
 * The SECRET key. Postgres sees it as service_role, which skips every RLS
 * policy. Used only to verify tokens — never to read or write recipes,
 * because a master key would make the policies irrelevant.
 */
export function getSupabase(): Db {
  if (!adminClient) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
    }

    adminClient = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return adminClient;
}

/**
 * The PUBLISHABLE key plus one user's token. Postgres sees it as
 * `authenticated` with auth.uid() set to that user, so every RLS policy
 * applies. A fresh client per request — never shared between users.
 *
 * This is what makes Track A real: the database decides, not the API.
 */
export function supabaseAs(token: string): Db {
  const url = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.');
  }

  return createClient<Database>(url, publishableKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
