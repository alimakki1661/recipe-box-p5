import express from 'express';
import { cors, corsAllowList } from './src/cors.js';
import { handleError, HttpError } from './src/errors.js';
import { recipes } from './src/recipes.js';

const app = express();

app.use((req, res, next) => {
  const startedAt = Date.now();
  res.once('finish', () => {
    console.info(JSON.stringify({
      method: req.method,
      path: req.originalUrl.split('?')[0],
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
    }));
  });
  next();
});

// CORS runs before the body parser and the routes so that a preflight is
// answered without touching either.
app.use(cors);
app.use(express.json({ limit: '32kb' }));

app.get('/', (_req, res) => {
  res.json({ name: 'Recipe API', health: '/api/health', recipes: '/api/recipes' });
});

// Public on purpose: it reports that the function booted and how it is
// configured, and names no secret. corsOrigins is the count, not the list.
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    time: new Date().toISOString(),
    database: process.env.SUPABASE_URL ? 'supabase' : 'not configured',
    // Track A: protected routes query the database as the signed-in user
    // (publishable key + their token), so RLS policies apply to the API.
    writesRunAs: process.env.SUPABASE_PUBLISHABLE_KEY ? 'the logged-in user' : 'MISCONFIGURED',
    corsOrigins: corsAllowList.length,
  });
});

app.use('/api/recipes', recipes);

app.use((_req, _res, next) => next(new HttpError(404, 'Route not found.')));
app.use(handleError);

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, () => console.info(`Recipe API listening on port ${port}`));
}

export default app;
