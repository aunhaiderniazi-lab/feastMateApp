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
              {busy ? 'Creating…' : 'Create room'}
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
                {busy ? 'Joining…' : 'Join'}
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
        <div className="empty"><p>Opening the room…</p></div>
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
                    <span className="line__qty">×{item.qty}</span>
                    <span className="line__price">Rs. {item.price * item.qty}</span>
                    <button
                      type="button"
                      className="line__remove"
                      onClick={() => removeItem(index)}
                      aria-label={`Remove one ${item.name}`}
                    >
                      ×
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
                      {food.name} — Rs. {food.price}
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
              {room.members.length} {room.members.length === 1 ? 'person' : 'people'} · payments go to the host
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
                {busy ? 'Placing…' : `Place group order · Rs. ${grandTotal}`}
              </button>
            </form>
          </aside>
        </div>
      )}
    </section>
  );
}
