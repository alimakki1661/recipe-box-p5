import { supabase } from './supabase.js';

// The API address is configuration, never a hard-coded URL. Any trailing
// slash is trimmed so `${baseUrl}/api/recipes` can never become a double
// slash, which some hosts treat as a different path.
const baseUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

if (!baseUrl) {
  throw new Error(
    'Missing VITE_API_URL. Set it in .env.local for development, or in ' +
    'the site\'s Vercel project and redeploy so Vite builds again.'
  );
}

/**
 * Reads the current access token. supabase-js refreshes an expiring token
 * here, so the value is fresh at the moment of the request rather than
 * whatever was captured when the component rendered.
 */
async function authorizationHeader() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error('Could not read your session. Sign in again.');

  const token = data.session?.access_token;
  if (!token) throw new Error('You are signed out. Sign in again.');

  return { Authorization: `Bearer ${token}` };
}

async function request(path, options = {}) {
  const headers = {
    ...(await authorizationHeader()),
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers ?? {}),
  };

  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });

  // The API answers with JSON, but a crashed function or a proxy can
  // answer with HTML. Parsing defensively keeps the real status visible
  // instead of throwing a confusing SyntaxError.
  const text = await response.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired. Sign in again.');
    }
    throw new Error(body?.error ?? `Request failed (${response.status}).`);
  }

  return body;
}

export function listRecipes(category) {
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  return request(`/api/recipes${query}`);
}

export function createRecipe(recipe) {
  return request('/api/recipes', { method: 'POST', body: JSON.stringify(recipe) });
}

export function updateRecipe(id, recipe) {
  return request(`/api/recipes/${id}`, { method: 'PUT', body: JSON.stringify(recipe) });
}

export function deleteRecipe(id) {
  return request(`/api/recipes/${id}`, { method: 'DELETE' });
}
