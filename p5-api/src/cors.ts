import type { RequestHandler } from 'express';

/**
 * CORS_ORIGINS is a comma-separated allow list, e.g.
 *   https://my-site.vercel.app,http://localhost:5173
 * Trailing slashes are trimmed because a browser's Origin header never
 * has one, so "https://site.app/" would silently never match.
 */
const allowList = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

export const cors: RequestHandler = (req, res, next) => {
  const origin = req.get('origin');

  // No Origin header means it is not a browser cross-origin request
  // (curl, a health check). Nothing to negotiate; let it through.
  if (origin && allowList.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
    // Caches keyed on the URL alone would otherwise serve one origin's
    // CORS headers to another.
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Authorization,Content-Type');
    res.set('Access-Control-Max-Age', '86400');
  }

  // Answer the preflight here; it must not fall through to a route.
  if (req.method === 'OPTIONS') {
    res.sendStatus(origin && allowList.includes(origin) ? 204 : 403);
    return;
  }

  next();
};

export const corsAllowList = allowList;
