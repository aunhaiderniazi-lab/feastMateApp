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
    return <div className="empty"><p>Loading your orders…</p></div>;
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
                  {order.isGroupOrder ? ' · group order' : ''}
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
                  <span>×{item.qty}</span>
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
