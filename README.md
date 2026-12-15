# FeastMate 🍔

A full-stack food ordering web app: **React (Vite) frontend + Express/MongoDB API + optional Flask NLP chatbot**. Includes menu browsing, cart, auth (email/password + Google via Firebase), orders, group ordering/bill split, admin menu/order tools, and a chat widget.

> Repo: https://github.com/aunhaiderniazi-lab/feastMateApp

![FeastMate home page](docs/screenshot.png)

## What's inside

| Area | Status |
|---|---|
| Menu browsing + category filters | ✅ |
| Cart (client-side) | ✅ |
| Place order / order history / status | ✅ (API + UI) |
| Auth (register/login, JWT) | ✅ |
| Google sign-in (Firebase) | ✅ (needs your Firebase keys in `.env`) |
| Group order room + shared cart + split bill | ✅ (API + UI) |
| Admin: add/remove menu items, update order status | ✅ (API + UI) |
| Chat assistant (menu/price/order help) | ✅ (ML service optional; rule fallback built in) |
| Menu images | ✅ local generic food photos (`frontend/public/menu/`) |

## Tech stack

- **Frontend:** React 18, Vite 6, React Router, Axios (`frontend/`, port **5173**)
- **Backend:** Node.js (>=18), Express 5, Mongoose/MongoDB, JWT, bcrypt, helmet, rate-limit (`backend/`, port **5000**)
- **Auth:** Firebase Web SDK (client) + Firebase Admin SDK (server token verification)
- **Chatbot (optional):** Python/Flask + scikit-learn (`chatbot_ml/`, port **5001**)

## Quick start (Windows, simplest)

**Prerequisite:** Node.js 20.19+.

1. Clone and install:
   ```powershell
   git clone https://github.com/aunhaiderniazi-lab/feastMateApp.git
   cd feastMateApp
   cd backend; npm install; cd ..\frontend; npm install; cd ..
   ```
2. Create env files:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   Copy-Item frontend\.env.example frontend\.env
   ```
   The default `backend/.env` works for local dev (uses a local/in-memory Mongo via the dev DB script and a dev JWT secret). Change `JWT_SECRET` for any real use.
3. Run it (one command):
   ```powershell
   .\run-feastmate.ps1
   ```
   This starts an in-memory MongoDB, the backend, and the frontend, then opens the app.

Open: **http://127.0.0.1:5173/**  (API: http://localhost:5000/health)

> The server **auto-seeds** the menu (14 items) and a default admin when the DB is empty, so the menu shows up on a fresh run.

## Run manually (3 terminals)

```powershell
# 1) Dev database (in-memory MongoDB)
cd backend
npm run db

# 2) API
cd backend
node server.js

# 3) Frontend
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

## Default admin (local dev)

- Email: `admin@feastmate.com`
- Password: value of `SEED_ADMIN_PASSWORD` in `backend/.env` (default in `.env.example`: `replace_with_a_strong_admin_password` — set your own)

## Google sign-in (Firebase) — optional

Google login is already wired; it activates when you add keys:

1. Create a Firebase project, add a **Web app**, enable **Google** sign-in, and authorize `localhost` + `127.0.0.1`.
2. Put web config in `frontend/.env` (`VITE_FIREBASE_*` values from Firebase console).
3. Generate a service-account key and set `FIREBASE_SERVICE_ACCOUNT=<entire json on one line>` in `backend/.env`.
4. Restart backend/frontend.

Details: see [`FIRBASE-SETUP.md`](FIRBASE-SETUP.md). **Never commit** `.env` or any `*firebase-adminsdk*.json` key (already gitignored).

## Optional: chatbot ML service

```bash
cd chatbot_ml
pip install -r requirements.txt
python train.py   # optional; app.py can train if model missing
python app.py     # http://localhost:5001
```
If it’s not running, the backend falls back to a built-in rule-based responder.

## Useful commands

```powershell
cd backend; npm test        # API tests (node --test)
cd backend; npm run seed    # (re)seed menu/admin manually
```

## API (summary)

- `GET /health` · `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/google`
- `GET /api/foods` · `POST /api/foods/add` · `DELETE /api/foods/:id` (admin)
- `POST /api/orders/place` · `GET /api/orders/user/:userId` · `GET /api/orders/all` (admin) · `PUT /api/orders/:id/status` (admin)
- `POST /api/group-orders/rooms` (+ join/items/checkout)
- `POST /api/chat/message`

## Notes

- `.env` files and service-account keys are gitignored — keep secrets out of git.
- The in-memory dev DB is ephemeral; auto-seed restores the menu on each start.

## Author

Aun Haider Niazi, BS Information Engineering Technology, Foundation University Islamabad (FUSST)

Built for the Mobile & Web Application Development (MAD) course.

## License

MIT License. See [LICENSE](LICENSE).
