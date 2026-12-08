# Godmode fix plan — feastMateApp

Goal: every claim in the README is true, every screen exists, every endpoint is tested.

## Backend
- [ ] split app/server so tests can mount the app
- [ ] helmet, CORS allowlist, rate limits, body size cap
- [ ] honest `/health` (fails when Mongo is down), global error handler
- [ ] CastError / ValidationError / duplicate-key mapped to 4xx instead of 500
- [ ] `placeOrder` no longer trusts `req.body.userId`
- [ ] tests: auth, foods, orders, group orders, chat fallback

## Frontend (currently 4.4 KB)
- [ ] router, auth context, cart context persisted to localStorage
- [ ] Menu, Login, Register
- [ ] Cart, Checkout
- [ ] Orders (history + status)
- [ ] Group orders (create, join, shared cart, split, checkout)
- [ ] Admin (menu CRUD, order status)
- [ ] loading / error / empty states, toasts
- [ ] design pass: warm editorial menu aesthetic

## Proof
- [ ] run against real Mongo, exercise every flow in the browser
- [ ] screenshots in `docs/screenshots/`, embedded in README
- [ ] CI workflow, Dockerfile + docker-compose
- [ ] chatbot: install Python, train, hit /predict, measure accuracy
