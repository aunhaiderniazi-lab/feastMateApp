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
          <p className="eyebrow">Rawalpindi · delivery in 35–45 min</p>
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
