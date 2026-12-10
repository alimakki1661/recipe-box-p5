import type { RequestHandler } from 'express';
import { HttpError } from './errors.js';
import { getSupabase, supabaseAs, type Db } from './supabase.js';

// Lets route handlers read req.user and req.db after requireAuth has run.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: { id: string; email?: string };
      db?: Db;
    }
  }
}

const SIGN_IN = 'Sign in to use this endpoint.';
const BAD_TOKEN = 'Your session is invalid or has expired. Sign in again.';

/**
 * The bouncer. Reads `Authorization: Bearer <token>`, asks Supabase whose
 * token it is, then opens a database door for that user.
 *
 * A missing, malformed or forged token always ends as 401 — never 500,
 * and never a 2xx.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const header = req.get('authorization');
    if (!header || !header.startsWith('Bearer ')) {
      throw new HttpError(401, SIGN_IN);
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) throw new HttpError(401, SIGN_IN);

    // A malformed token can make the client throw rather than return an
    // error, so the call is wrapped: either way the answer is 401.
    let user;
    try {
      const { data, error } = await getSupabase().auth.getUser(token);
      if (error) throw new HttpError(401, BAD_TOKEN);
      user = data.user;
    } catch (cause) {
      throw cause instanceof HttpError ? cause : new HttpError(401, BAD_TOKEN);
    }

    if (!user) throw new HttpError(401, BAD_TOKEN);

    req.user = { id: user.id, email: user.email };
    // Every query in a protected route runs through this client, so the
    // database applies that user's RLS policies to it.
    req.db = supabaseAs(token);
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * The signed-in user's id and their database door, for a route behind
 * requireAuth. Both throw rather than returning undefined: there is no
 * fallback to the master key, so forgetting the bouncer fails loudly
 * instead of quietly skipping every policy.
 */
export function requireUser(req: { user?: { id: string }; db?: Db }): {
  userId: string;
  db: Db;
} {
  const userId = req.user?.id;
  const db = req.db;
  if (!userId || !db) throw new HttpError(401, SIGN_IN);
  return { userId, db };
}
