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
      toast(`Order ${order._id.slice(-6).toUpperCase()} → ${status}`, 'success');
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
                  placeholder="Optional — a default is generated"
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
                  placeholder="https://…"
                />
              </label>

              <button type="submit" className="btn btn--wide" disabled={busy}>
                {busy ? 'Saving…' : 'Add to menu'}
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
                    <span>{food.category} · Rs. {food.price}</span>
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
                        {item.qty}× {item.name}
                      </div>
                    ))}
                    {order.isGroupOrder && <small className="mono">group · {order.roomCode}</small>}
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
