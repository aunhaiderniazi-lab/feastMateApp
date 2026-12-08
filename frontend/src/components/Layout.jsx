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
        <p>FeastMate — React + Express + MongoDB + a small NLP assistant.</p>
        <p className="footer__muted">Prices are recalculated server-side on every order.</p>
      </footer>

      <Chat />
    </div>
  );
}
