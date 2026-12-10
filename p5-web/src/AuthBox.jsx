import { useState } from 'react';
import { supabase } from './supabase.js';

export default function AuthBox() {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setProblem('');
    setNotice('');
    setBusy(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;

        // With "Confirm email" switched on, sign up succeeds but returns
        // no session, so nothing appears to happen. Say so plainly.
        if (!data.session) {
          setNotice('Account created. Check your email to confirm it, then sign in.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      // On success onAuthStateChange in App fires and swaps this view out.
    } catch (error) {
      setProblem(error.message ?? 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card auth">
      <h2>{mode === 'signup' ? 'Create an account' : 'Sign in'}</h2>
      <p className="muted">
        Your recipe box is private. Sign in to see and add your own recipes.
      </p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={6}
          required
        />

        <button type="submit" disabled={busy}>
          {busy ? 'Working…' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
      </form>

      {problem && <p className="problem" role="alert">{problem}</p>}
      {notice && <p className="notice">{notice}</p>}

      <button
        type="button"
        className="link"
        onClick={() => {
          setMode(mode === 'signup' ? 'signin' : 'signup');
          setProblem('');
          setNotice('');
        }}
      >
        {mode === 'signup'
          ? 'Already have an account? Sign in'
          : 'New here? Create an account'}
      </button>
    </div>
  );
}
