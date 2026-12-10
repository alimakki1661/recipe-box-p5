import { useEffect, useState } from 'react';
import AuthBox from './AuthBox.jsx';
import RecipeBox from './RecipeBox.jsx';
import { supabase } from './supabase.js';

export default function App() {
  const [session, setSession] = useState(null);
  // Starts true so the app never flashes the signed-out view while the
  // saved session is still being read.
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    // On load, restore whatever session supabase-js has in localStorage.
    // This is what keeps you signed in across a refresh.
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setChecking(false);
    });

    // Then stay in sync: sign in, sign out, and token refreshes all
    // arrive here, including from another tab.
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!active) return;
        setSession(nextSession);
        setChecking(false);
      }
    );

    return () => {
      active = false;
      // onAuthStateChange returns { data: { subscription } }, so the
      // handle to unsubscribe is one level inside what it hands back.
      listener.subscription.unsubscribe();
    };
  }, []);

  if (checking) {
    return (
      <main>
        <p className="muted">Loading…</p>
      </main>
    );
  }

  return (
    <main>
      <header className="row">
        <h1>Recipe Box</h1>
        {session && (
          <div className="row">
            <span className="muted">Signed in as {session.user.email}</span>
            <button type="button" onClick={() => supabase.auth.signOut()}>
              Sign out
            </button>
          </div>
        )}
      </header>

      {/* The recipe box is the feature that needs a login. Visitors get
          the sign-in form and an explanation, not a blank page. */}
      {session ? <RecipeBox /> : <AuthBox />}
    </main>
  );
}
