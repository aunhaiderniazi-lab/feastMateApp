# FeastMate Frontend Source (single-file bundle)

This file contains the full frontend source code for the FeastMate app (React + Vite).
Secrets are NOT included. Use rontend/.env.example as the template for rontend/.env.

---

## File: frontend\package.json

```json
{
  "name": "feastmate-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "axios": "^1.7.2",
    "firebase": "^13.4.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.28.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.4",
    "vite": "^6.0.1"
  }
}
```

---

## File: frontend\vite.config.js

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173
  }
});
```

---

## File: frontend\index.html

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="FeastMate â€” food ordering with shared group carts, bill splitting and an NLP assistant." />
    <meta name="theme-color" content="#f6f1e7" />
    <title>FeastMate â€” order, split, eat</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

---

## File: frontend\.env.example

```text
# Point the web client at your running backend.
VITE_API_URL=http://localhost:5000

# Firebase Web config (copy from Firebase console > Project settings > General > Your apps)
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

---

## File: frontend\src\main.jsx

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AppProviders } from './store.jsx';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProviders>
        <App />
      </AppProviders>
    </BrowserRouter>
  </React.StrictMode>
);
```

---

## File: frontend\src\App.jsx

```jsx
import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Menu from './pages/Menu';
import Auth from './pages/Auth';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import GroupOrder from './pages/GroupOrder';
import Admin from './pages/Admin';
import { useAuth } from './store';

function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}

function RequireAdmin({ children }) {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (!isAdmin) {
    return (
      <div className="empty">
        <h1>Admins only</h1>
        <p>This account doesn't have kitchen access.</p>
      </div>
    );
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Menu />} />
        <Route path="login" element={<Auth />} />
        <Route path="register" element={<Auth />} />
        <Route path="cart" element={<Cart />} />
        <Route path="group" element={<GroupOrder />} />
        <Route
          path="orders"
          element={
            <RequireAuth>
              <Orders />
            </RequireAuth>
          }
        />
        <Route
          path="admin"
          element={
            <RequireAdmin>
              <Admin />
            </RequireAdmin>
          }
        />
        <Route
          path="*"
          element={
            <div className="empty">
              <h1>Page not found</h1>
              <p>That link doesn't go anywhere.</p>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
```

---

## File: frontend\src\api.js

```js
import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('feastmate.token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const errorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong.';

export default api;
```

---

## File: frontend\src\firebase.js

```js
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

/**
 * Firebase web config comes from Vite env vars (frontend/.env).
 * Copy the values from:
 *   Firebase console > Project settings > General > Your apps > Web app
 *
 * Only public, client-side keys belong here - never the service account.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);

let auth = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  // Always let people pick which Google account to use.
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { auth, googleProvider };
```

---

## File: frontend\src\store.jsx

```jsx
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* ------------------------------------------------------------------ */
/* Session                                                             */
/* ------------------------------------------------------------------ */

const AuthContext = createContext(null);

const readSession = () => {
  try {
    return JSON.parse(localStorage.getItem('feastmate.session') || 'null');
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const signIn = useCallback((data) => {
    const next = { token: data.token, user: { _id: data._id, name: data.name, email: data.email, role: data.role } };
    localStorage.setItem('feastmate.token', data.token);
    localStorage.setItem('feastmate.session', JSON.stringify(next));
    setSession(next);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem('feastmate.token');
    localStorage.removeItem('feastmate.session');
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ session, user: session?.user || null, isAdmin: session?.user?.role === 'admin', signIn, signOut }),
    [session, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/* ------------------------------------------------------------------ */
/* Cart (persisted, prices are display only - the API re-prices)       */
/* ------------------------------------------------------------------ */

const CartContext = createContext(null);
const CART_KEY = 'feastmate.cart';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const add = useCallback((food) => {
    setItems((prev) => {
      const existing = prev.find((item) => item._id === food._id);
      if (existing) {
        return prev.map((item) => (item._id === food._id ? { ...item, qty: item.qty + 1 } : item));
      }
      return [...prev, { _id: food._id, name: food.name, price: food.price, image: food.image, qty: 1 }];
    });
  }, []);

  const changeQty = useCallback((id, delta) => {
    setItems((prev) =>
      prev
        .map((item) => (item._id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  }, []);

  const remove = useCallback((id) => setItems((prev) => prev.filter((item) => item._id !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  const count = items.reduce((sum, item) => sum + item.qty, 0);
  const total = items.reduce((sum, item) => sum + item.qty * item.price, 0);

  const value = useMemo(
    () => ({ items, add, changeQty, remove, clear, count, total }),
    [items, add, changeQty, remove, clear, count, total]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, tone = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((item) => (
          <div key={item.id} className={`toast toast--${item.tone}`}>
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

export function AppProviders({ children }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>{children}</CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
```

---

## File: frontend\src\components\Layout.jsx

```jsx
import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth, useCart } from '../store';
import Chat from './Chat';

const linkClass = ({ isActive }) => (isActive ? 'navlink navlink--active' : 'navlink');

export default function Layout() {
  const { user, isAdmin, signOut } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate('/');
  };

  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand__mark">F</span>
          <span className="brand__name">FeastMate</span>
        </Link>

        <nav className="nav" aria-label="Main">
          <NavLink to="/" end className={linkClass}>
            Menu
          </NavLink>
          <NavLink to="/group" className={linkClass}>
            Group order
          </NavLink>
          {user && (
            <NavLink to="/orders" className={linkClass}>
              Orders
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="topbar__actions">
          <Link to="/cart" className="cartlink">
            Cart
            <span className="cartlink__count">{count}</span>
          </Link>

          {user ? (
            <div className="whoami">
              <span className="whoami__name">{user.name.split(' ')[0]}</span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleSignOut}>
                Sign out
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn btn--sm">
              Sign in
            </Link>
          )}
        </div>
      </header>

      <main className="page">
        <Outlet />
      </main>

      <footer className="footer">
        <p>FeastMate â€” React + Express + MongoDB + a small NLP assistant.</p>
        <p className="footer__muted">Prices are recalculated server-side on every order.</p>
      </footer>

      <Chat />
    </div>
  );
}
```

---

## File: frontend\src\components\Chat.jsx

```jsx
import React, { useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../api';

const OPENING = "Hi. Ask me about the menu, prices, or how ordering works.";

export default function Chat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ from: 'bot', text: OPENING }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scroller = useRef(null);

  useEffect(() => {
    if (scroller.current) {
      scroller.current.scrollTop = scroller.current.scrollHeight;
    }
  }, [messages, open]);

  const send = async (event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;

    setMessages((prev) => [...prev, { from: 'user', text }]);
    setInput('');
    setBusy(true);

    try {
      const { data } = await api.post('/api/chat/message', { message: text });
      setMessages((prev) => [...prev, { from: 'bot', text: data.reply }]);
    } catch (error) {
      setMessages((prev) => [...prev, { from: 'bot', text: `I'm offline right now. ${errorMessage(error)}`, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={open ? 'chatfab chatfab--open' : 'chatfab'}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        {open ? 'Close' : 'Ask'}
      </button>

      {open && (
        <section className="chatpanel" aria-label="Assistant">
          <header className="chatpanel__head">
            <strong>FeastMate assistant</strong>
            <span className="chatpanel__hint">TF-IDF intent classifier</span>
          </header>

          <div className="chatpanel__log" ref={scroller}>
            {messages.map((message, index) => (
              <p key={index} className={`bubble bubble--${message.from}${message.error ? ' bubble--error' : ''}`}>
                {message.text}
              </p>
            ))}
            {busy && <p className="bubble bubble--bot bubble--typing">â€¦</p>}
          </div>

          <form className="chatpanel__form" onSubmit={send}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="What's on the menu?"
              aria-label="Message"
            />
            <button type="submit" className="btn btn--sm" disabled={busy}>
              Send
            </button>
          </form>
        </section>
      )}
    </>
  );
}
```

---

## File: frontend\src\pages\Menu.jsx

```jsx
import React, { useEffect, useMemo, useState } from 'react';
import api, { errorMessage } from '../api';
import { useCart, useToast } from '../store';

const CATEGORIES = ['All', 'Burger', 'Pizza', 'Sides', 'Drinks'];

export default function Menu() {
  const [foods, setFoods] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [category, setCategory] = useState('All');
  const { add } = useCart();
  const toast = useToast();

  const load = async () => {
    setStatus('loading');
    setError('');
    try {
      const { data } = await api.get('/api/foods');
      const list = Array.isArray(data) ? data : data.foods || [];
      setFoods(list);
      setStatus('ready');
    } catch (err) {
      setError(errorMessage(err));
      setStatus('error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(
    () => (category === 'All' ? foods : foods.filter((food) => food.category === category)),
    [foods, category]
  );

  const handleAdd = (food) => {
    add(food);
    toast(`${food.name} added to your cart.`, 'success');
  };

  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">Rawalpindi Â· delivery in 35â€“45 min</p>
          <h1 className="hero__title">
            Food that arrives
            <br />
            still <em>angry</em> hot.
          </h1>
          <p className="hero__sub">
            Fourteen dishes, one kitchen, no cold fries. Build a cart, split it with friends, or ask the assistant
            what's good tonight.
          </p>
        </div>
        <div className="hero__plate" aria-hidden="true">
          <div className="hero__ring" />
          <div className="hero__price">
            <span>from</span>
            <strong>Rs. 250</strong>
          </div>
        </div>
      </section>

      <div className="sectionbar">
        <h2 className="sectionbar__title">The menu</h2>
        <div className="chips" role="tablist" aria-label="Categories">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={category === item}
              className={category === item ? 'chip chip--on' : 'chip'}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {status === 'loading' && (
        <div className="grid" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <div key={key} className="card card--skeleton" />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className="empty">
          <h3>The kitchen isn't answering</h3>
          <p>{error}</p>
          <p className="empty__hint">Is the API running on {api.defaults.baseURL}?</p>
          <button type="button" className="btn" onClick={load}>
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && visible.length === 0 && (
        <div className="empty">
          <h3>Nothing in this section yet</h3>
          <p>The menu may not be seeded. Run <code>npm run seed</code> in the backend.</p>
        </div>
      )}

      {status === 'ready' && visible.length > 0 && (
        <ul className="grid">
          {visible.map((food) => (
            <li key={food._id} className="card">
              <div className="card__media">
                <img src={food.image} alt="" loading="lazy" />
                <span className="card__tag">{food.category}</span>
              </div>
              <div className="card__body">
                <h3 className="card__title">{food.name}</h3>
                <p className="card__desc">{food.description}</p>
                <div className="card__foot">
                  <span className="price">
                    <span className="price__currency">Rs.</span>
                    {food.price}
                  </span>
                  <button type="button" className="btn btn--add" onClick={() => handleAdd(food)}>
                    Add
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
```

---

## File: frontend\src\pages\Auth.jsx

```jsx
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
            {busy ? 'Workingâ€¦' : isRegister ? 'Create account' : 'Sign in'}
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
          â€œSplit the bill without the group chat math.â€
        </blockquote>
        <p className="auth__asideNote">
          Every order is re-priced on the server, so the total you see is the total the kitchen sees.
        </p>
      </aside>
    </section>
  );
}
```

---

## File: frontend\src\pages\Cart.jsx

```jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth, useCart, useToast } from '../store';

const PAYMENT = ['Cash on Delivery', 'Credit / Debit Card'];

export default function Cart() {
  const { items, changeQty, remove, clear, total } = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const placeOrder = async (event) => {
    event.preventDefault();
    if (!address.trim()) {
      setError('Add a delivery address so the rider knows where to go.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      await api.post('/api/orders/place', {
        items: items.map((item) => ({ _id: item._id, qty: item.qty })),
        address: address.trim(),
        paymentMethod
      });
      clear();
      toast('Order placed. The kitchen has it.', 'success');
      navigate('/orders');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="empty">
        <h1>Your cart is empty</h1>
        <p>Nothing here yet â€” the menu is one tap away.</p>
        <Link to="/" className="btn">
          Browse the menu
        </Link>
      </div>
    );
  }

  return (
    <section className="checkout">
      <div className="checkout__main">
        <h1 className="page__title">Your cart</h1>

        <ul className="lines">
          {items.map((item) => (
            <li key={item._id} className="line">
              <img src={item.image} alt="" className="line__thumb" />
              <div className="line__info">
                <strong>{item.name}</strong>
                <span className="line__unit">Rs. {item.price} each</span>
              </div>

              <div className="stepper" aria-label={`Quantity for ${item.name}`}>
                <button type="button" onClick={() => changeQty(item._id, -1)} aria-label="Decrease">
                  âˆ’
                </button>
                <span>{item.qty}</span>
                <button type="button" onClick={() => changeQty(item._id, 1)} aria-label="Increase">
                  +
                </button>
              </div>

              <span className="line__price">Rs. {item.price * item.qty}</span>

              <button type="button" className="line__remove" onClick={() => remove(item._id)} aria-label="Remove">
                Ã—
              </button>
            </li>
          ))}
        </ul>

        <div className="ledger">
          <div className="ledger__row">
            <span>Subtotal</span>
            <span>Rs. {total}</span>
          </div>
          <div className="ledger__row">
            <span>Delivery</span>
            <span>Free</span>
          </div>
          <div className="ledger__row ledger__row--total">
            <span>Total</span>
            <span>Rs. {total}</span>
          </div>
        </div>
      </div>

      <aside className="checkout__aside">
        <h2 className="checkout__heading">Checkout</h2>

        {!user ? (
          <div className="empty empty--compact">
            <p>Sign in to place this order. Your cart stays put.</p>
            <Link to="/login" state={{ from: '/cart' }} className="btn btn--wide">
              Sign in to check out
            </Link>
          </div>
        ) : (
          <form className="form" onSubmit={placeOrder}>
            <label className="field">
              <span>Delivery address</span>
              <textarea
                rows={3}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="House, street, area, city"
                required
              />
            </label>

            <fieldset className="field">
              <legend>Payment</legend>
              <div className="radios">
                {PAYMENT.map((option) => (
                  <label key={option} className="radio">
                    <input
                      type="radio"
                      name="payment"
                      value={option}
                      checked={paymentMethod === option}
                      onChange={() => setPaymentMethod(option)}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {error && <p className="alert alert--error">{error}</p>}

            <button type="submit" className="btn btn--wide" disabled={busy}>
              {busy ? 'Placing orderâ€¦' : `Place order Â· Rs. ${total}`}
            </button>

            <p className="form__note">
              Final prices are calculated server-side, so a stale cart can never underpay.
            </p>
          </form>
        )}
      </aside>
    </section>
  );
}
```

---

## File: frontend\src\pages\Orders.jsx

```jsx
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../store';

const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    setStatus('loading');
    try {
      const { data } = await api.get(`/api/orders/user/${user._id}`);
      setOrders(data);
      setStatus('ready');
    } catch (err) {
      setError(errorMessage(err));
      setStatus('error');
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  if (status === 'loading') {
    return <div className="empty"><p>Loading your ordersâ€¦</p></div>;
  }

  if (status === 'error') {
    return (
      <div className="empty">
        <h1>Couldn't load orders</h1>
        <p>{error}</p>
        <button type="button" className="btn" onClick={load}>Try again</button>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="empty">
        <h1>No orders yet</h1>
        <p>Your first one is thirty seconds away.</p>
        <Link to="/" className="btn">Browse the menu</Link>
      </div>
    );
  }

  return (
    <section>
      <div className="sectionbar">
        <h1 className="page__title">Your orders</h1>
        <button type="button" className="btn btn--ghost btn--sm" onClick={load}>
          Refresh
        </button>
      </div>

      <ul className="tickets">
        {orders.map((order) => (
          <li key={order._id} className="ticket">
            <header className="ticket__head">
              <div>
                <span className="ticket__code">#{order._id.slice(-6).toUpperCase()}</span>
                <span className="ticket__meta">
                  {formatDate(order.createdAt)}
                  {order.isGroupOrder ? ' Â· group order' : ''}
                </span>
              </div>
              <span className={`pill pill--${order.status.toLowerCase().replace(/\s+/g, '-')}`}>
                {order.status}
              </span>
            </header>

            <ul className="ticket__items">
              {order.items.map((item, index) => (
                <li key={index}>
                  <span>{item.name}</span>
                  <span className="ticket__dots" aria-hidden="true" />
                  <span>Ã—{item.qty}</span>
                  <span className="ticket__amount">Rs. {item.price * item.qty}</span>
                </li>
              ))}
            </ul>

            <footer className="ticket__foot">
              <span className="ticket__addr">{order.address}</span>
              <span className="ticket__total">Rs. {order.totalAmount}</span>
            </footer>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

---

## File: frontend\src\pages\GroupOrder.jsx

```jsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth, useToast } from '../store';

const ROOM_KEY = 'feastmate.room';

export default function GroupOrder() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [code, setCode] = useState(() => localStorage.getItem(ROOM_KEY) || '');
  const [room, setRoom] = useState(null);
  const [foods, setFoods] = useState([]);
  const [joinCode, setJoinCode] = useState('');
  const [picked, setPicked] = useState('');
  const [qty, setQty] = useState(1);
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const remember = (nextCode) => {
    if (nextCode) localStorage.setItem(ROOM_KEY, nextCode);
    else localStorage.removeItem(ROOM_KEY);
    setCode(nextCode);
  };

  const loadRoom = useCallback(
    async (targetCode = code, { quiet = false } = {}) => {
      if (!targetCode) return;
      try {
        const { data } = await api.get(`/api/group-orders/rooms/${targetCode}`);
        setRoom(data);
      } catch (err) {
        if (!quiet) {
          toast(errorMessage(err), 'error');
          remember('');
          setRoom(null);
        }
      }
    },
    [code, toast]
  );

  useEffect(() => {
    if (!user) return;
    api
      .get('/api/foods')
      .then(({ data }) => {
        setFoods(Array.isArray(data) ? data : []);
        if (data.length) setPicked(data[0]._id);
      })
      .catch(() => setFoods([]));
  }, [user]);

  useEffect(() => {
    if (!user || !code) return;
    loadRoom(code);
    const timer = setInterval(() => loadRoom(code, { quiet: true }), 8000);
    return () => clearInterval(timer);
  }, [user, code, loadRoom]);

  const split = useMemo(() => {
    if (!room) return [];
    const map = new Map();
    for (const item of room.cartItems) {
      const entry = map.get(item.addedBy) || { name: item.addedBy, total: 0, count: 0 };
      entry.total += item.price * item.qty;
      entry.count += item.qty;
      map.set(item.addedBy, entry);
    }
    return [...map.values()].sort((a, b) => b.total - a.total);
  }, [room]);

  const grandTotal = split.reduce((sum, entry) => sum + entry.total, 0);

  const createRoom = async () => {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/api/group-orders/rooms');
      setRoom(data.room);
      remember(data.room.roomCode);
      toast('Room created. Share the code.', 'success');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const joinRoom = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(`/api/group-orders/rooms/${joinCode.trim()}/join`, {
        memberName: user.name
      });
      setRoom(data.room);
      remember(data.room.roomCode);
      toast(`Joined ${data.room.roomCode}.`, 'success');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const addItem = async (event) => {
    event.preventDefault();
    if (!picked) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/api/group-orders/rooms/${code}/items`, {
        foodId: picked,
        qty: Number(qty)
      });
      setRoom(data.room);
      toast('Added to the shared cart.', 'success');
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (index) => {
    try {
      const { data } = await api.delete(`/api/group-orders/rooms/${code}/items/${index}`);
      setRoom(data.room);
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const checkout = async (event) => {
    event.preventDefault();
    if (!address.trim()) {
      setError('A delivery address is required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api.post(`/api/group-orders/rooms/${code}/checkout`, {
        address: address.trim(),
        paymentMethod: 'Cash on Delivery'
      });
      remember('');
      setRoom(null);
      toast('Group order placed.', 'success');
      navigate('/orders');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const leave = () => {
    remember('');
    setRoom(null);
  };

  if (!user) {
    return (
      <div className="empty">
        <h1>Group orders need an account</h1>
        <p>Sign in so your friends know who added what.</p>
        <Link to="/login" state={{ from: '/group' }} className="btn">
          Sign in
        </Link>
      </div>
    );
  }

  /* ---------------- no room yet ---------------- */

  if (!code) {
    return (
      <section>
        <div className="sectionbar">
          <h1 className="page__title">Group order</h1>
        </div>
        <p className="page__lede">
          One shared cart, one delivery, and the bill split by whoever actually ate it.
        </p>

        {error && <p className="alert alert--error">{error}</p>}

        <div className="twopane">
          <div className="panel">
            <p className="eyebrow">Host</p>
            <h2 className="panel__title">Start a room</h2>
            <p className="panel__text">
              You get a code like <code>FEAST-1A2B3C4D</code>. Send it to your friends; the room lives for 24 hours.
            </p>
            <button type="button" className="btn btn--wide" onClick={createRoom} disabled={busy}>
              {busy ? 'Creatingâ€¦' : 'Create room'}
            </button>
          </div>

          <div className="panel panel--alt">
            <p className="eyebrow">Guest</p>
            <h2 className="panel__title">Join a room</h2>
            <form className="form" onSubmit={joinRoom}>
              <label className="field">
                <span>Room code</span>
                <input
                  value={joinCode}
                  onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                  placeholder="FEAST-XXXXXXXX"
                  required
                />
              </label>
              <button type="submit" className="btn btn--wide" disabled={busy}>
                {busy ? 'Joiningâ€¦' : 'Join'}
              </button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  /* ---------------- live room ---------------- */

  return (
    <section>
      <div className="sectionbar">
        <div>
          <p className="eyebrow">Shared room</p>
          <h1 className="page__title page__title--code">{code}</h1>
        </div>
        <div className="sectionbar__actions">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => navigator.clipboard?.writeText(code)}
          >
            Copy code
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={leave}>
            Leave
          </button>
        </div>
      </div>

      {!room ? (
        <div className="empty"><p>Opening the roomâ€¦</p></div>
      ) : (
        <div className="twopane">
          <div className="panel">
            <h2 className="panel__title">Shared cart</h2>

            {room.cartItems.length === 0 ? (
              <p className="panel__text">Nothing in the cart yet. Add the first thing.</p>
            ) : (
              <ul className="lines lines--tight">
                {room.cartItems.map((item, index) => (
                  <li key={`${item.foodId}-${item.addedBy}-${index}`} className="line line--plain">
                    <div className="line__info">
                      <strong>{item.name}</strong>
                      <span className="line__unit">added by {item.addedBy}</span>
                    </div>
                    <span className="line__qty">Ã—{item.qty}</span>
                    <span className="line__price">Rs. {item.price * item.qty}</span>
                    <button
                      type="button"
                      className="line__remove"
                      onClick={() => removeItem(index)}
                      aria-label={`Remove one ${item.name}`}
                    >
                      Ã—
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form className="form form--inline" onSubmit={addItem}>
              <label className="field">
                <span>Add a dish</span>
                <select value={picked} onChange={(event) => setPicked(event.target.value)}>
                  {foods.map((food) => (
                    <option key={food._id} value={food._id}>
                      {food.name} â€” Rs. {food.price}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field field--narrow">
                <span>Qty</span>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={qty}
                  onChange={(event) => setQty(event.target.value)}
                />
              </label>

              <button type="submit" className="btn" disabled={busy || !picked}>
                Add
              </button>
            </form>
          </div>

          <aside className="panel panel--alt">
            <h2 className="panel__title">The split</h2>

            <p className="panel__text">
              {room.members.length} {room.members.length === 1 ? 'person' : 'people'} Â· payments go to the host
            </p>

            <ul className="split">
              {split.map((entry) => (
                <li key={entry.name} className="split__row">
                  <span className="split__name">{entry.name}</span>
                  <span className="split__dots" aria-hidden="true" />
                  <span className="split__amount">Rs. {entry.total}</span>
                </li>
              ))}
              {split.length === 0 && <li className="split__row split__row--muted">Nothing added yet</li>}
            </ul>

            <div className="ledger ledger--compact">
              <div className="ledger__row ledger__row--total">
                <span>Total</span>
                <span>Rs. {grandTotal}</span>
              </div>
            </div>

            <form className="form" onSubmit={checkout}>
              <label className="field">
                <span>Delivery address</span>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Where should this go?"
                />
              </label>

              {error && <p className="alert alert--error">{error}</p>}

              <button type="submit" className="btn btn--wide" disabled={busy || room.cartItems.length === 0}>
                {busy ? 'Placingâ€¦' : `Place group order Â· Rs. ${grandTotal}`}
              </button>
            </form>
          </aside>
        </div>
      )}
    </section>
  );
}
```

---

## File: frontend\src\pages\Admin.jsx

```jsx
import React, { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api';
import { useToast } from '../store';

const CATEGORIES = ['Burger', 'Pizza', 'Sides', 'Drinks'];
const STATUSES = ['Pending', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'];

const BLANK = { name: '', description: '', price: '', category: 'Burger', image: '' };

export default function Admin() {
  const toast = useToast();
  const [tab, setTab] = useState('menu');

  const [foods, setFoods] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [menu, allOrders] = await Promise.all([api.get('/api/foods'), api.get('/api/orders/all')]);
      setFoods(Array.isArray(menu.data) ? menu.data : []);
      setOrders(allOrders.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const addFood = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/api/foods/add', {
        name: form.name.trim(),
        description: form.description.trim() || `Freshly prepared ${form.name.trim()}`,
        price: Number(form.price),
        category: form.category,
        image: form.image.trim() || undefined
      });
      setForm(BLANK);
      toast('Added to the menu.', 'success');
      await loadAll();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const removeFood = async (food) => {
    try {
      await api.delete(`/api/foods/${food._id}`);
      toast(`${food.name} removed.`, 'success');
      await loadAll();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const setStatus = async (order, status) => {
    try {
      await api.put(`/api/orders/${order._id}/status`, { status });
      toast(`Order ${order._id.slice(-6).toUpperCase()} â†’ ${status}`, 'success');
      await loadAll();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <section>
      <div className="sectionbar">
        <div>
          <p className="eyebrow">Staff only</p>
          <h1 className="page__title">Kitchen desk</h1>
        </div>
        <div className="chips">
          <button
            type="button"
            className={tab === 'menu' ? 'chip chip--on' : 'chip'}
            onClick={() => setTab('menu')}
          >
            Menu ({foods.length})
          </button>
          <button
            type="button"
            className={tab === 'orders' ? 'chip chip--on' : 'chip'}
            onClick={() => setTab('orders')}
          >
            Orders ({orders.length})
          </button>
        </div>
      </div>

      {error && <p className="alert alert--error">{error}</p>}

      {tab === 'menu' && (
        <div className="admin">
          <div className="panel">
            <h2 className="panel__title">Add a dish</h2>
            <form className="form" onSubmit={addFood}>
              <label className="field">
                <span>Name</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </label>

              <label className="field">
                <span>Description</span>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional â€” a default is generated"
                />
              </label>

              <div className="form__row">
                <label className="field">
                  <span>Price (Rs.)</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    required
                  />
                </label>

                <label className="field">
                  <span>Category</span>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="field">
                <span>Image URL</span>
                <input
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="https://â€¦"
                />
              </label>

              <button type="submit" className="btn btn--wide" disabled={busy}>
                {busy ? 'Savingâ€¦' : 'Add to menu'}
              </button>
            </form>
          </div>

          <div className="panel panel--alt">
            <h2 className="panel__title">On the menu</h2>
            <ul className="adminlist">
              {foods.map((food) => (
                <li key={food._id} className="adminlist__row">
                  <img src={food.image} alt="" />
                  <div>
                    <strong>{food.name}</strong>
                    <span>{food.category} Â· Rs. {food.price}</span>
                  </div>
                  <button type="button" className="btn btn--danger btn--sm" onClick={() => removeFood(food)}>
                    Remove
                  </button>
                </li>
              ))}
              {foods.length === 0 && <li className="adminlist__row">No dishes yet.</li>}
            </ul>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="tablewrap">
          <table className="table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="mono">#{order._id.slice(-6).toUpperCase()}</td>
                  <td>
                    {order.user?.name || 'Unknown'}
                    <br />
                    <small>{order.user?.email}</small>
                  </td>
                  <td>
                    {order.items.map((item, index) => (
                      <div key={index}>
                        {item.qty}Ã— {item.name}
                      </div>
                    ))}
                    {order.isGroupOrder && <small className="mono">group Â· {order.roomCode}</small>}
                  </td>
                  <td className="mono">Rs. {order.totalAmount}</td>
                  <td>
                    <select value={order.status} onChange={(e) => setStatus(order, e.target.value)}>
                      {STATUSES.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={5}>No orders yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
```

---

## File: frontend\src\styles.css

```css
/* ------------------------------------------------------------------ */ /* FeastMate â€” warm editorial menu                                     */ /* ------------------------------------------------------------------ */  :root {   --paper: #f6f1e7;   --paper-raised: #fffdf8;   --ink: #1a1512;   --ink-soft: #6b6158;   --ink-faint: #9a8f84;   --line: #e3d9c9;   --line-strong: #cdbfa9;   --accent: #c2410c;   --accent-deep: #8d2f06;   --accent-wash: #fbe9dd;   --green: #2f6f4e;   --red: #a02c1f;   --shadow: 0 1px 2px rgba(26, 21, 18, 0.06), 0 12px 30px -18px rgba(26, 21, 18, 0.35);   --radius: 14px;   --serif: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif;   --sans: "Inter", "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif;   --mono: "JetBrains Mono", "Cascadia Mono", Consolas, monospace; }  * {   box-sizing: border-box; }  html {   -webkit-text-size-adjust: 100%; }  body {   margin: 0;   background: var(--paper);   color: var(--ink);   font-family: var(--sans);   font-size: 16px;   line-height: 1.55;   background-image: radial-gradient(circle at 12% 0%, rgba(194, 65, 12, 0.06), transparent 45%),     radial-gradient(circle at 88% 8%, rgba(47, 111, 78, 0.05), transparent 40%);   background-attachment: fixed; }  h1, h2, h3 {   font-family: var(--serif);   font-weight: 600;   letter-spacing: -0.02em;   margin: 0; }  a {   color: inherit; }  code, .mono {   font-family: var(--mono);   font-size: 0.85em; }  .shell {   min-height: 100vh;   display: flex;   flex-direction: column; }  /* ------------------------------------------------------------------ */ /* Top bar                                                             */ /* ------------------------------------------------------------------ */  .topbar {   position: sticky;   top: 0;   z-index: 20;   display: flex;   align-items: center;   gap: 28px;   padding: 14px clamp(16px, 4vw, 48px);   background: rgba(246, 241, 231, 0.86);   backdrop-filter: blur(14px);   border-bottom: 1px solid var(--line); }  .brand {   display: flex;   align-items: center;   gap: 10px;   text-decoration: none; }  .brand__mark {   display: grid;   place-items: center;   width: 34px;   height: 34px;   border-radius: 50%;   background: var(--accent);   color: #fff9f2;   font-family: var(--serif);   font-size: 20px;   font-weight: 700;   box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.18); }  .brand__name {   font-family: var(--serif);   font-size: 25px;   letter-spacing: -0.03em; }  .nav {   display: flex;   gap: 4px;   margin-left: 8px;   flex-wrap: wrap; }  .navlink {   padding: 7px 12px;   border-radius: 999px;   text-decoration: none;   font-size: 14px;   font-weight: 500;   color: var(--ink-soft);   transition: background 160ms ease, color 160ms ease; }  .navlink:hover {   background: rgba(26, 21, 18, 0.05);   color: var(--ink); }  .navlink--active {   background: var(--ink);   color: #fdf7ee; }  .topbar__actions {   margin-left: auto;   display: flex;   align-items: center;   gap: 14px; }  .cartlink {   display: inline-flex;   align-items: center;   gap: 8px;   text-decoration: none;   font-size: 14px;   font-weight: 600;   padding: 8px 14px;   border: 1px solid var(--line-strong);   border-radius: 999px;   background: var(--paper-raised);   transition: border-color 160ms ease, transform 160ms ease; }  .cartlink:hover {   border-color: var(--ink);   transform: translateY(-1px); }  .cartlink__count {   display: grid;   place-items: center;   min-width: 22px;   height: 22px;   padding: 0 6px;   border-radius: 999px;   background: var(--accent);   color: #fff;   font-size: 12px;   font-variant-numeric: tabular-nums; }  .whoami {   display: flex;   align-items: center;   gap: 10px; }  .whoami__name {   font-size: 14px;   color: var(--ink-soft); }  /* ------------------------------------------------------------------ */ /* Buttons                                                             */ /* ------------------------------------------------------------------ */  .btn {   --btn-bg: var(--ink);   --btn-fg: #fdf7ee;   appearance: none;   border: 1px solid transparent;   background: var(--btn-bg);   color: var(--btn-fg);   font: 600 15px/1 var(--sans);   padding: 12px 22px;   border-radius: 999px;   cursor: pointer;   text-decoration: none;   display: inline-flex;   align-items: center;   justify-content: center;   gap: 8px;   transition: transform 140ms ease, background 160ms ease, box-shadow 160ms ease, opacity 160ms ease; }  .btn:hover:not(:disabled) {   transform: translateY(-1px);   box-shadow: 0 8px 18px -12px rgba(26, 21, 18, 0.8); }  .btn:active:not(:disabled) {   transform: translateY(0); }  .btn:disabled {   opacity: 0.55;   cursor: not-allowed; }  .btn--sm {   padding: 8px 14px;   font-size: 13px; }  .btn--wide {   width: 100%; }  .btn--ghost {   --btn-bg: transparent;   --btn-fg: var(--ink-soft);   border-color: var(--line-strong); }  .btn--ghost:hover:not(:disabled) {   --btn-fg: var(--ink);   border-color: var(--ink); }  .btn--add {   padding: 9px 20px;   font-size: 14px; }  .btn--danger {   --btn-bg: transparent;   --btn-fg: var(--red);   border-color: rgba(160, 44, 31, 0.35);   padding: 7px 14px; }  .btn--danger:hover:not(:disabled) {   --btn-bg: var(--red);   --btn-fg: #fff; }  .linkish {   background: none;   border: 0;   padding: 0;   font: inherit;   color: var(--accent-deep);   text-decoration: underline;   text-underline-offset: 3px;   cursor: pointer; }  /* ------------------------------------------------------------------ */ /* Page frame                                                          */ /* ------------------------------------------------------------------ */  .page {   flex: 1;   width: min(1180px, 100%);   margin: 0 auto;   padding: clamp(20px, 3vw, 40px) clamp(16px, 4vw, 48px) 72px; }  .page__title {   font-size: clamp(30px, 3.4vw, 44px);   line-height: 1.05; }  .page__title--code {   font-family: var(--mono);   font-size: clamp(24px, 3vw, 34px);   letter-spacing: -0.02em; }  .page__lede {   max-width: 58ch;   color: var(--ink-soft);   margin: 10px 0 26px; }  .eyebrow {   text-transform: uppercase;   letter-spacing: 0.16em;   font-size: 11px;   font-weight: 700;   color: var(--accent);   margin: 0 0 10px; }  .footer {   border-top: 1px solid var(--line);   padding: 26px clamp(16px, 4vw, 48px) 40px;   font-size: 13px;   color: var(--ink-soft); }  .footer p {   margin: 0 0 4px; }  .footer__muted {   color: var(--ink-faint); }  /* ------------------------------------------------------------------ */ /* Hero                                                                */ /* ------------------------------------------------------------------ */  .hero {   display: grid;   grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.65fr);   gap: clamp(20px, 4vw, 56px);   align-items: center;   padding: clamp(18px, 3vw, 34px) 0 clamp(28px, 4vw, 46px);   border-bottom: 1px solid var(--line);   margin-bottom: 32px; }  .hero__title {   font-size: clamp(38px, 6vw, 74px);   line-height: 0.98;   letter-spacing: -0.035em; }  .hero__title em {   font-style: italic;   color: var(--accent); }  .hero__sub {   max-width: 46ch;   margin: 20px 0 0;   font-size: 17px;   color: var(--ink-soft); }  .hero__plate {   position: relative;   aspect-ratio: 1;   display: grid;   place-items: center; }  .hero__ring {   position: absolute;   inset: 6%;   border-radius: 50%;   border: 1px dashed var(--line-strong);   animation: spin 46s linear infinite; }  .hero__ring::after {   content: "";   position: absolute;   inset: 15%;   border-radius: 50%;   background: radial-gradient(circle at 35% 30%, #ffd9b8, #f0a271 45%, #c2410c 100%);   box-shadow: inset 0 -18px 40px rgba(120, 40, 0, 0.35), 0 24px 50px -30px rgba(120, 40, 0, 0.8); }  .hero__price {   position: relative;   z-index: 1;   display: grid;   gap: 2px;   justify-items: center;   color: #fff8ef;   text-shadow: 0 2px 14px rgba(90, 30, 0, 0.5); }  .hero__price span {   font-size: 11px;   letter-spacing: 0.24em;   text-transform: uppercase; }  .hero__price strong {   font-family: var(--serif);   font-size: clamp(24px, 3vw, 34px); }  @keyframes spin {   to {     transform: rotate(360deg);   } }  /* ------------------------------------------------------------------ */ /* Section bar + chips                                                 */ /* ------------------------------------------------------------------ */  .sectionbar {   display: flex;   align-items: flex-end;   justify-content: space-between;   gap: 18px;   flex-wrap: wrap;   margin-bottom: 22px; }  .sectionbar__title {   font-size: clamp(24px, 2.6vw, 32px); }  .sectionbar__actions {   display: flex;   gap: 8px; }  .chips {   display: flex;   gap: 6px;   flex-wrap: wrap; }  .chip {   border: 1px solid var(--line-strong);   background: transparent;   color: var(--ink-soft);   padding: 7px 15px;   border-radius: 999px;   font: 500 13px/1 var(--sans);   cursor: pointer;   transition: all 150ms ease; }  .chip:hover {   border-color: var(--ink);   color: var(--ink); }  .chip--on {   background: var(--ink);   border-color: var(--ink);   color: #fdf7ee; }  /* ------------------------------------------------------------------ */ /* Menu grid                                                           */ /* ------------------------------------------------------------------ */  .grid {   list-style: none;   margin: 0;   padding: 0;   display: grid;   grid-template-columns: repeat(auto-fill, minmax(268px, 1fr));   gap: clamp(14px, 2vw, 22px); }  .card {   background: var(--paper-raised);   border: 1px solid var(--line);   border-radius: var(--radius);   overflow: hidden;   display: flex;   flex-direction: column;   box-shadow: var(--shadow);   animation: rise 420ms ease both;   transition: transform 200ms ease, box-shadow 200ms ease; }  .card:hover {   transform: translateY(-3px);   box-shadow: 0 18px 40px -26px rgba(26, 21, 18, 0.6); }  .card:nth-child(2) { animation-delay: 40ms; } .card:nth-child(3) { animation-delay: 80ms; } .card:nth-child(4) { animation-delay: 120ms; } .card:nth-child(5) { animation-delay: 160ms; } .card:nth-child(6) { animation-delay: 200ms; }  @keyframes rise {   from {     opacity: 0;     transform: translateY(12px);   } }  .card--skeleton {   height: 320px;   background: linear-gradient(100deg, #efe7d9 20%, #f8f3ea 40%, #efe7d9 60%);   background-size: 200% 100%;   animation: shimmer 1.4s linear infinite;   box-shadow: none; }  @keyframes shimmer {   to {     background-position: -200% 0;   } }  .card__media {   position: relative;   aspect-ratio: 4 / 3;   background: #efe7d9;   overflow: hidden; }  .card__media img {   width: 100%;   height: 100%;   object-fit: cover;   display: block;   transition: transform 600ms ease; }  .card:hover .card__media img {   transform: scale(1.04); }  .card__tag {   position: absolute;   top: 12px;   left: 12px;   background: rgba(26, 21, 18, 0.86);   color: #fdf7ee;   font-size: 10px;   letter-spacing: 0.14em;   text-transform: uppercase;   padding: 5px 10px;   border-radius: 999px;   backdrop-filter: blur(4px); }  .card__body {   padding: 16px 18px 18px;   display: flex;   flex-direction: column;   gap: 6px;   flex: 1; }  .card__title {   font-size: 21px;   line-height: 1.15; }  .card__desc {   margin: 0;   font-size: 13.5px;   color: var(--ink-soft);   flex: 1; }  .card__foot {   display: flex;   align-items: center;   justify-content: space-between;   margin-top: 8px;   padding-top: 12px;   border-top: 1px dashed var(--line-strong); }  .price {   font-family: var(--serif);   font-size: 26px;   font-variant-numeric: tabular-nums;   letter-spacing: -0.02em; }  .price__currency {   font-size: 13px;   color: var(--ink-faint);   margin-right: 3px; }  /* ------------------------------------------------------------------ */ /* States                                                              */ /* ------------------------------------------------------------------ */  .empty {   text-align: center;   padding: clamp(40px, 8vw, 90px) 20px;   border: 1px dashed var(--line-strong);   border-radius: var(--radius);   background: rgba(255, 253, 248, 0.6); }  .empty h1, .empty h3 {   font-size: 28px;   margin-bottom: 8px; }  .empty p {   color: var(--ink-soft);   margin: 0 auto 18px;   max-width: 44ch; }  .empty__hint {   font-size: 13px;   color: var(--ink-faint); }  .empty--compact {   padding: 24px 14px;   border: 0;   background: transparent; }  .alert {   margin: 0;   padding: 11px 14px;   border-radius: 10px;   font-size: 14px; }  .alert--error {   background: #fbe7e4;   color: var(--red);   border: 1px solid rgba(160, 44, 31, 0.2); }  /* ------------------------------------------------------------------ */ /* Forms                                                               */ /* ------------------------------------------------------------------ */  .form {   display: flex;   flex-direction: column;   gap: 14px; }  .form--inline {   flex-direction: row;   align-items: flex-end;   gap: 10px;   margin-top: 18px;   padding-top: 18px;   border-top: 1px dashed var(--line);   flex-wrap: wrap; }  .form__row {   display: grid;   grid-template-columns: 1fr 1fr;   gap: 12px; }  .form__note {   margin: 0;   font-size: 12px;   color: var(--ink-faint);   text-align: center; }  .field {   display: flex;   flex-direction: column;   gap: 6px;   border: 0;   padding: 0;   margin: 0; }  .field > span, .field > legend {   font-size: 12px;   font-weight: 600;   letter-spacing: 0.08em;   text-transform: uppercase;   color: var(--ink-soft); }  .field small {   color: var(--ink-faint);   font-size: 12px; }  .field--narrow {   max-width: 88px; }  input, textarea, select {   font: inherit;   font-size: 15px;   color: var(--ink);   background: var(--paper-raised);   border: 1px solid var(--line-strong);   border-radius: 10px;   padding: 11px 13px;   width: 100%;   transition: border-color 150ms ease, box-shadow 150ms ease; }  textarea {   resize: vertical; }  input:focus, textarea:focus, select:focus {   outline: none;   border-color: var(--accent);   box-shadow: 0 0 0 3px rgba(194, 65, 12, 0.15); }  .radios {   display: flex;   flex-direction: column;   gap: 8px;   margin-top: 4px; }  .radio {   display: flex;   align-items: center;   gap: 9px;   font-size: 14px;   padding: 10px 12px;   border: 1px solid var(--line-strong);   border-radius: 10px;   background: var(--paper-raised);   cursor: pointer; }  .radio input {   width: 16px;   height: 16px;   accent-color: var(--accent); }  /* ------------------------------------------------------------------ */ /* Auth                                                                */ /* ------------------------------------------------------------------ */  .auth {   display: grid;   grid-template-columns: minmax(0, 1fr) minmax(0, 0.85fr);   gap: clamp(20px, 4vw, 56px);   align-items: stretch;   padding-top: 12px; }  .auth__panel {   background: var(--paper-raised);   border: 1px solid var(--line);   border-radius: var(--radius);   padding: clamp(22px, 4vw, 40px);   box-shadow: var(--shadow); }  .auth__title {   font-size: clamp(30px, 3.4vw, 42px); }  .auth__sub {   color: var(--ink-soft);   margin: 10px 0 24px;   max-width: 44ch; }  .auth__switch {   margin: 18px 0 0;   font-size: 14px;   color: var(--ink-soft); }  .auth__aside {   background: var(--ink);   color: #f4ece0;   border-radius: var(--radius);   padding: clamp(22px, 3vw, 36px);   display: flex;   flex-direction: column;   justify-content: flex-end;   gap: 18px;   background-image: radial-gradient(circle at 80% 10%, rgba(194, 65, 12, 0.55), transparent 55%); }  .auth__aside blockquote {   font-family: var(--serif);   font-size: clamp(22px, 2.6vw, 30px);   line-height: 1.25;   margin: 0;   letter-spacing: -0.02em; }  .auth__asideNote {   margin: 0;   font-size: 13px;   color: rgba(244, 236, 224, 0.65); }  /* ------------------------------------------------------------------ */ /* Cart / checkout                                                     */ /* ------------------------------------------------------------------ */  .checkout {   display: grid;   grid-template-columns: minmax(0, 1.4fr) minmax(0, 0.85fr);   gap: clamp(20px, 3vw, 40px);   align-items: start; }  .checkout__aside {   position: sticky;   top: 90px;   background: var(--paper-raised);   border: 1px solid var(--line);   border-radius: var(--radius);   padding: 22px;   box-shadow: var(--shadow); }  .checkout__heading {   font-size: 22px;   margin-bottom: 16px; }  .lines {   list-style: none;   margin: 18px 0 24px;   padding: 0;   display: flex;   flex-direction: column; }  .lines--tight {   margin: 12px 0 0; }  .line {   display: grid;   grid-template-columns: 64px minmax(0, 1fr) auto auto auto;   align-items: center;   gap: 14px;   padding: 14px 0;   border-bottom: 1px dashed var(--line); }  .line:last-child {   border-bottom: 0; }  .line--plain {   grid-template-columns: minmax(0, 1fr) auto auto auto;   padding: 12px 0; }  .line__thumb {   width: 64px;   height: 52px;   object-fit: cover;   border-radius: 8px;   background: #efe7d9; }  .line__info {   display: flex;   flex-direction: column;   gap: 2px;   min-width: 0; }  .line__info strong {   font-family: var(--serif);   font-size: 18px;   font-weight: 600; }  .line__unit {   font-size: 12px;   color: var(--ink-faint); }  .line__qty {   font-size: 13px;   color: var(--ink-soft);   font-variant-numeric: tabular-nums; }  .line__price {   font-family: var(--serif);   font-size: 19px;   font-variant-numeric: tabular-nums;   white-space: nowrap; }  .line__remove {   border: 1px solid var(--line-strong);   background: transparent;   color: var(--ink-faint);   width: 30px;   height: 30px;   border-radius: 50%;   cursor: pointer;   font-size: 17px;   line-height: 1;   transition: all 140ms ease; }  .line__remove:hover {   border-color: var(--red);   color: var(--red); }  .stepper {   display: flex;   align-items: center;   gap: 2px;   border: 1px solid var(--line-strong);   border-radius: 999px;   padding: 3px;   background: var(--paper-raised); }  .stepper button {   width: 28px;   height: 28px;   border-radius: 50%;   border: 0;   background: transparent;   font-size: 16px;   cursor: pointer;   color: var(--ink-soft); }  .stepper button:hover {   background: rgba(26, 21, 18, 0.07);   color: var(--ink); }  .stepper span {   min-width: 24px;   text-align: center;   font-size: 14px;   font-variant-numeric: tabular-nums; }  .ledger {   border-top: 1px solid var(--line-strong);   padding-top: 14px;   display: flex;   flex-direction: column;   gap: 8px;   font-size: 14px;   color: var(--ink-soft); }  .ledger--compact {   margin-top: 14px;   padding-top: 12px; }  .ledger__row {   display: flex;   justify-content: space-between;   gap: 12px; }  .ledger__row--total {   color: var(--ink);   font-family: var(--serif);   font-size: 22px;   padding-top: 8px;   border-top: 1px dashed var(--line-strong); }  /* ------------------------------------------------------------------ */ /* Orders (tickets)                                                    */ /* ------------------------------------------------------------------ */  .tickets {   list-style: none;   margin: 0;   padding: 0;   display: grid;   grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));   gap: 18px; }  .ticket {   background: var(--paper-raised);   border: 1px solid var(--line);   border-radius: var(--radius);   padding: 18px 20px;   box-shadow: var(--shadow);   position: relative;   overflow: hidden; }  .ticket::before {   content: "";   position: absolute;   inset: 0 auto 0 0;   width: 3px;   background: repeating-linear-gradient(to bottom, var(--accent) 0 8px, transparent 8px 14px); }  .ticket__head {   display: flex;   justify-content: space-between;   align-items: flex-start;   gap: 12px;   margin-bottom: 12px; }  .ticket__code {   display: block;   font-family: var(--mono);   font-size: 17px;   font-weight: 600; }  .ticket__meta {   font-size: 12px;   color: var(--ink-faint); }  .ticket__items {   list-style: none;   margin: 0;   padding: 12px 0;   border-top: 1px dashed var(--line);   border-bottom: 1px dashed var(--line);   display: flex;   flex-direction: column;   gap: 6px;   font-size: 13.5px; }  .ticket__items li {   display: flex;   align-items: baseline;   gap: 8px; }  .ticket__dots {   flex: 1;   border-bottom: 1px dotted var(--line-strong);   transform: translateY(-3px); }  .ticket__amount {   font-variant-numeric: tabular-nums;   color: var(--ink-soft); }  .ticket__foot {   display: flex;   justify-content: space-between;   align-items: flex-end;   gap: 12px;   padding-top: 12px; }  .ticket__addr {   font-size: 12px;   color: var(--ink-faint);   max-width: 60%; }  .ticket__total {   font-family: var(--serif);   font-size: 22px;   font-variant-numeric: tabular-nums; }  .pill {   font-size: 11px;   font-weight: 700;   letter-spacing: 0.07em;   text-transform: uppercase;   padding: 5px 10px;   border-radius: 999px;   white-space: nowrap; }  .pill--pending { background: #fdf1d6; color: #8a5b00; } .pill--preparing { background: var(--accent-wash); color: var(--accent-deep); } .pill--out-for-delivery { background: #e3edff; color: #1d4ed8; } .pill--delivered { background: #e2f2e8; color: var(--green); } .pill--cancelled { background: #fbe7e4; color: var(--red); }  /* ------------------------------------------------------------------ */ /* Panels / two-pane                                                   */ /* ------------------------------------------------------------------ */  .twopane {   display: grid;   grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);   gap: clamp(16px, 3vw, 30px);   align-items: start; }  .panel {   background: var(--paper-raised);   border: 1px solid var(--line);   border-radius: var(--radius);   padding: 22px;   box-shadow: var(--shadow); }  .panel--alt {   background: #fdf8f0; }  .panel__title {   font-size: 23px;   margin-bottom: 6px; }  .panel__text {   font-size: 14px;   color: var(--ink-soft);   margin: 0 0 4px; }  .split {   list-style: none;   margin: 14px 0 0;   padding: 0;   display: flex;   flex-direction: column;   gap: 10px; }  .split__row {   display: flex;   align-items: baseline;   gap: 8px;   font-size: 14.5px; }  .split__name {   font-weight: 500; }  .split__dots {   flex: 1;   border-bottom: 1px dotted var(--line-strong);   transform: translateY(-3px); }  .split__amount {   font-family: var(--serif);   font-size: 18px;   font-variant-numeric: tabular-nums; }  .split__row--muted {   color: var(--ink-faint);   font-size: 13px; }  /* ------------------------------------------------------------------ */ /* Admin                                                               */ /* ------------------------------------------------------------------ */  .admin {   display: grid;   grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);   gap: clamp(16px, 3vw, 28px);   align-items: start; }  .adminlist {   list-style: none;   margin: 0;   padding: 0;   display: flex;   flex-direction: column; }  .adminlist__row {   display: flex;   align-items: center;   gap: 12px;   padding: 11px 0;   border-bottom: 1px dashed var(--line); }  .adminlist__row:last-child {   border-bottom: 0; }  .adminlist__row img {   width: 46px;   height: 40px;   object-fit: cover;   border-radius: 7px;   background: #efe7d9;   flex-shrink: 0; }  .adminlist__row div {   display: flex;   flex-direction: column;   min-width: 0;   flex: 1; }  .adminlist__row strong {   font-size: 15px; }  .adminlist__row span {   font-size: 12px;   color: var(--ink-faint); }  .tablewrap {   overflow-x: auto;   border: 1px solid var(--line);   border-radius: var(--radius);   background: var(--paper-raised);   box-shadow: var(--shadow); }  .table {   width: 100%;   border-collapse: collapse;   font-size: 13.5px;   min-width: 720px; }  .table th {   text-align: left;   font-size: 11px;   letter-spacing: 0.1em;   text-transform: uppercase;   color: var(--ink-faint);   padding: 12px 14px;   border-bottom: 1px solid var(--line-strong);   background: #fbf6ed; }  .table td {   padding: 13px 14px;   border-bottom: 1px solid var(--line);   vertical-align: top; }  .table tr:last-child td {   border-bottom: 0; }  .table select {   padding: 7px 9px;   font-size: 13px;   width: auto;   min-width: 150px; }  /* ------------------------------------------------------------------ */ /* Toasts                                                              */ /* ------------------------------------------------------------------ */  .toasts {   position: fixed;   bottom: 20px;   left: 20px;   z-index: 60;   display: flex;   flex-direction: column;   gap: 8px;   max-width: min(360px, calc(100vw - 40px)); }  .toast {   padding: 12px 16px;   border-radius: 10px;   font-size: 14px;   background: var(--ink);   color: #fdf7ee;   box-shadow: 0 16px 36px -20px rgba(0, 0, 0, 0.8);   animation: toastIn 220ms ease both; }  .toast--success {   background: #23543c; }  .toast--error {   background: var(--red); }  @keyframes toastIn {   from {     opacity: 0;     transform: translateY(10px);   } }  /* ------------------------------------------------------------------ */ /* Chat                                                                */ /* ------------------------------------------------------------------ */  .chatfab {   position: fixed;   right: 20px;   bottom: 20px;   z-index: 55;   border: 0;   border-radius: 999px;   padding: 14px 22px;   background: var(--accent);   color: #fff9f2;   font: 600 14px/1 var(--sans);   cursor: pointer;   box-shadow: 0 16px 34px -16px rgba(140, 45, 6, 0.9);   transition: transform 160ms ease, background 160ms ease; }  .chatfab:hover {   transform: translateY(-2px);   background: var(--accent-deep); }  .chatfab--open {   background: var(--ink); }  .chatpanel {   position: fixed;   right: 20px;   bottom: 78px;   z-index: 55;   width: min(360px, calc(100vw - 32px));   max-height: min(520px, calc(100vh - 140px));   display: flex;   flex-direction: column;   background: var(--paper-raised);   border: 1px solid var(--line-strong);   border-radius: 16px;   box-shadow: 0 30px 70px -30px rgba(26, 21, 18, 0.7);   overflow: hidden;   animation: toastIn 200ms ease both; }  .chatpanel__head {   padding: 14px 16px;   border-bottom: 1px solid var(--line);   background: #fbf6ed;   display: flex;   justify-content: space-between;   align-items: baseline;   gap: 8px; }  .chatpanel__head strong {   font-family: var(--serif);   font-size: 17px; }  .chatpanel__hint {   font-size: 10.5px;   letter-spacing: 0.08em;   text-transform: uppercase;   color: var(--ink-faint); }  .chatpanel__log {   flex: 1;   overflow-y: auto;   padding: 14px 16px;   display: flex;   flex-direction: column;   gap: 8px;   min-height: 160px; }  .bubble {   margin: 0;   padding: 9px 13px;   border-radius: 13px;   font-size: 13.5px;   line-height: 1.45;   max-width: 86%;   white-space: pre-wrap; }  .bubble--bot {   background: #f2ebdf;   align-self: flex-start;   border-bottom-left-radius: 4px; }  .bubble--user {   background: var(--ink);   color: #fdf7ee;   align-self: flex-end;   border-bottom-right-radius: 4px; }  .bubble--error {   background: #fbe7e4;   color: var(--red); }  .bubble--typing {   color: var(--ink-faint); }  .chatpanel__form {   display: flex;   gap: 8px;   padding: 12px;   border-top: 1px solid var(--line);   background: #fdf8f0; }  .chatpanel__form input {   flex: 1;   font-size: 14px;   padding: 9px 12px; }  /* ------------------------------------------------------------------ */ /* Responsive                                                          */ /* ------------------------------------------------------------------ */  @media (max-width: 900px) {   .hero {     grid-template-columns: 1fr;   }    .hero__plate {     display: none;   }    .auth,   .checkout,   .twopane,   .admin {     grid-template-columns: 1fr;   }    .checkout__aside {     position: static;   } }  @media (max-width: 680px) {   .topbar {     flex-wrap: wrap;     gap: 10px;     padding: 12px 16px;   }    .nav {     order: 3;     width: 100%;     margin-left: 0;     overflow-x: auto;     padding-bottom: 2px;   }    .navlink {     white-space: nowrap;   }    .topbar__actions {     gap: 8px;   }    .whoami__name {     display: none;   }    .line {     grid-template-columns: 48px minmax(0, 1fr) auto;     row-gap: 8px;   }    .line--plain {     grid-template-columns: minmax(0, 1fr) auto;   }    .line__thumb {     width: 48px;     height: 42px;   }    .stepper {     grid-column: 2 / -1;     justify-self: start;   }    .form__row {     grid-template-columns: 1fr;   }    .tickets {     grid-template-columns: 1fr;   } }  @media (prefers-reduced-motion: reduce) {   *,   *::before,   *::after {     animation-duration: 0.001ms !important;     animation-iteration-count: 1 !important;     transition-duration: 0.001ms !important;   } } /* ------------------------------------------------------------------ */
/* Google button helpers                                               */
/* ------------------------------------------------------------------ */

.auth__divider {
  display: flex;
  align-items: center;
  margin: 16px 0;
  gap: 8px;
  padding: 0;
}

.auth__divider span {
  background: var(--paper);
  padding: 0 4px;
  color: var(--ink-soft);
  font-size: 12px;
}

.auth__divider::before,
.auth__divider::after {
  content: "";
  flex: 1;
  height: 1px;
  background: var(--line);
}

.google-marker {
  display: inline-block;
  width: 16px;
  height: 16px;
  background: url('/logo.png') no-repeat center/contain;
  margin-right: 6px;
  vertical-align: middle;
}

.google-marker--none { display: none; }

.google-btn {
  --btn-bg: var(--paper-raised);
  --btn-fg: var(--ink);
  appearance: none;
  border: 1px solid transparent;
  background: var(--btn-bg);
  color: var(--btn-fg);
  padding: 10px 20px;
  font-size: 14px;
  border-radius: 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.google-btn:hover:not(:disabled) {
  --btn-bg: #eceff1;
  transform: none;
  box-shadow: none;
}

.google-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.auth__asides { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24px; }
.auth__aside { padding: 0; }
.auth__section { padding: 12px 24px 24px; }
```


