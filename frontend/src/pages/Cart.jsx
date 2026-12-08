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
        <p>Nothing here yet — the menu is one tap away.</p>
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
                  −
                </button>
                <span>{item.qty}</span>
                <button type="button" onClick={() => changeQty(item._id, 1)} aria-label="Increase">
                  +
                </button>
              </div>

              <span className="line__price">Rs. {item.price * item.qty}</span>

              <button type="button" className="line__remove" onClick={() => remove(item._id)} aria-label="Remove">
                ×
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
              {busy ? 'Placing order…' : `Place order · Rs. ${total}`}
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
