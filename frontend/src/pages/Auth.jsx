import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth, useToast } from '../store';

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
