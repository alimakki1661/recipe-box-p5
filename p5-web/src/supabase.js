import { createClient } from '@supabase/supabase-js';

// Both values are VITE_ variables, so Vite pastes them into the built
// JavaScript and anyone can read them in DevTools. That is fine here:
// the publishable key is meant to be public. The secret key must never
// appear in this file, or in any VITE_ variable.
const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. ' +
    'Set them in .env.local for development, or in the site\'s Vercel ' +
    'project and redeploy so Vite builds again.'
  );
}

// supabase-js saves the session in localStorage and refreshes the access
// token on its own. That is what lets a page refresh keep you signed in.
export const supabase = createClient(url, publishableKey);
