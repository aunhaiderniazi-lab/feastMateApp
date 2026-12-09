import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { signInWithPopup } from 'firebase/auth';
import api, { errorMessage } from '../api';
import { useAuth, useToast } from '../store';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';

const firebaseMessage = (error) => {
  switch (error?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled in Firebase yet. Turn it on under Authentication > Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'This address is not authorized in Firebase. Add localhost and 127.0.0.1 under Authentication > Settings > Authorized domains.';
    case 'auth/invalid-api-key':
      return 'The Firebase API key looks wrong. Check frontend/.env.';
    default:
      return errorMessage(error);
  }
};

const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.3 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9.1h12.4c-.5 2.9-2.1 5.3-4.5 6.9l7.1 5.5c4.2-3.9 6.6-9.6 6.6-16.9z" />
    <path fill="#FBBC05" d="M10.4 28.7a14.6 14.6 0 0 1 0-9.4l-7.8-6.1a24 24 0 0 0 0 21.6l7.8-6.1z" />
    <path fill="#34A853" d="M24 48c6.2 0 11.5-2.1 15.3-5.7l-7.1-5.5c-2 1.4-4.6 2.2-8.2 2.2-6.3 0-11.7-3.8-13.6-9.1l-7.8 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

export default function Auth() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const toast = useToast();

  const [mode, setMode] = useState(location.pathname === '/register' ? 'register' : 'login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isRegister = mode === 'register';
  const redirectTo = location.state?.from || '/';

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const path = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegister
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };

      const { data } = await api.post(path, payload);
      signIn(data);
      toast(isRegister ? `Welcome, ${data.name.split(' ')[0]}.` : 'Signed in.', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const googleSignIn = async () => {
    setError('');
    if (!isFirebaseConfigured) {
      setError('Google sign-in is not configured yet. Add your Firebase keys to frontend/.env and restart the dev server.');
      return;
    }

    setBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const { data } = await api.post('/api/auth/google', { idToken });
      signIn(data);
      toast(`Welcome, ${String(data.name).split(' ')[0]}.`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message = firebaseMessage(err);
      if (message) setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth">
      <div className="auth__panel">
        <p className="eyebrow">{isRegister ? 'New here' : 'Welcome back'}</p>
        <h1 className="auth__title">{isRegister ? 'Create an account' : 'Sign in'}</h1>
        <p className="auth__sub">
          {isRegister
            ? 'You need an account to check out, track orders and join a group order.'
            : 'Your cart is saved either way. Sign in to check out.'}
        </p>

        <button
          type="button"
          className="btn btn--wide btn--google"
          onClick={googleSignIn}
          disabled={busy}
        >
          <GoogleMark />
          <span>Continue with Google</span>
        </button>

        <p className="auth__divider"><span>or use your email</span></p>

        <form className="form" onSubmit={submit}>
          {isRegister && (
            <label className="field">
              <span>Name</span>
              <input value={form.name} onChange={update('name')} required autoComplete="name" />
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={form.email}
              onChange={update('email')}
              required
              autoComplete="email"
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              required
              minLength={8}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
            {isRegister && <small>At least 8 characters.</small>}
          </label>

          {error && <p className="alert alert--error">{error}</p>}

          <button type="submit" className="btn btn--wide" disabled={busy}>
            {busy ? 'Working…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth__switch">
          {isRegister ? 'Already have an account?' : 'Need an account?'}{' '}
          <button
            type="button"
            className="linkish"
            onClick={() => {
              setMode(isRegister ? 'login' : 'register');
              setError('');
            }}
          >
            {isRegister ? 'Sign in' : 'Register'}
          </button>
        </p>

        <p className="auth__switch">
          <Link to="/" className="linkish">
            Back to the menu
          </Link>
        </p>
      </div>

      <aside className="auth__aside">
        <blockquote>
          “Split the bill without the group chat math.”
        </blockquote>
        <p className="auth__asideNote">
          Every order is re-priced on the server, so the total you see is the total the kitchen sees.
        </p>
      </aside>
    </section>
  );
}
