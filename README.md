# feastMateApp

A full-stack food ordering platform: a React menu client, an Express + MongoDB REST API, and a Flask NLP assistant that answers menu, price and order questions.

## Project status

Be precise about what is wired end to end versus what exists only in the API.

| Area | Backend | Web client |
| :--- | :--- | :--- |
| Menu browsing + category filters | ✅ | ✅ |
| Cart | ✅ (in-memory, client side) | ✅ |
| Chat assistant | ✅ | ✅ |
| Auth (register / login, JWT) | ✅ | ⏳ API only |
| Place order | ✅ | ⏳ API only |
| Order history / status | ✅ | ⏳ API only |
| Group ordering + bill splitting | ✅ | ⏳ API only |
| Admin (add/remove menu items, update order status) | ✅ | ⏳ API only |

The ⏳ rows are implemented and tested at the API layer, but the React client does not have screens for them yet. The chatbot tells users this honestly instead of pointing at buttons that do not exist.

## Architecture

| Directory | Stack | Port | Description |
| :--- | :--- | :--- | :--- |
| `backend/` | Node.js, Express 5, MongoDB (Mongoose) | 5000 | REST API for auth, menu items, orders, group orders and the chatbot proxy |
| `chatbot_ml/` | Python, Flask, scikit-learn | 5001 | Intent classifier (TF-IDF + Logistic Regression) trained on `intents.json` |
| `frontend/` | React 18, Vite 6, Axios | 5173 | Menu with category filters, cart and chat widget |

## Requirements

- Node.js **18 or newer** (the chatbot proxy uses the global `fetch`)
- MongoDB running locally, or a MongoDB Atlas connection string
- Python **3.10 or newer** for the chatbot service

## Setup

### 1. Backend (`backend/`)

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and fill it in:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/feastmate
JWT_SECRET=replace_with_a_strong_random_secret
CHATBOT_ML_URL=http://localhost:5001
SEED_ADMIN_EMAIL=admin@feastmate.com
SEED_ADMIN_PASSWORD=replace_with_a_strong_admin_password
```

Then seed the sample menu and the admin account, and start the API:

```bash
npm run seed
npm run dev
```

The API is up when `http://localhost:5000/` returns `FeastMateApp API is running successfully!`.

### 2. Chatbot (`chatbot_ml/`)

```bash
cd chatbot_ml
pip install -r requirements.txt
python train.py   # writes model.joblib
python app.py     # http://localhost:5001
```

`app.py` trains the model automatically on first run if `model.joblib` is missing, so `train.py` is optional.

If the ML service is unreachable, the backend falls back to a regex-based intent classifier, so the chat still answers instead of erroring.

### 3. Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. To point the client at a non-default API, copy `.env.example` to `.env` and set `VITE_API_URL`.

## API endpoints

| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | — | health check |
| `POST` | `/api/auth/register` | — | create a user |
| `POST` | `/api/auth/login` | — | get a JWT |
| `GET` | `/api/foods` | — | list menu items |
| `POST` | `/api/foods/add` | admin | add a menu item |
| `DELETE` | `/api/foods/:id` | admin | remove a menu item |
| `POST` | `/api/orders/place` | user | place an order |
| `GET` | `/api/orders/user/:userId` | user | your orders |
| `GET` | `/api/orders/all` | admin | all orders |
| `PUT` | `/api/orders/:id/status` | admin | update order status |
| `POST` | `/api/group-orders/rooms` | user | create a group order room |
| `POST` | `/api/group-orders/rooms/:roomCode/join` | user | join a room |
| `POST` | `/api/group-orders/rooms/:roomCode/items` | user | add an item to the shared cart |
| `DELETE` | `/api/group-orders/rooms/:roomCode/items/:itemIndex` | user | remove an item |
| `GET` | `/api/group-orders/rooms/:roomCode` | user | room details and split totals |
| `POST` | `/api/group-orders/rooms/:roomCode/checkout` | user | checkout the shared cart |
| `POST` | `/api/chat/message` | optional | chatbot reply |

## Roadmap

1. Login and registration screens, storing the JWT in the client.
2. Cart page and checkout form wired to `POST /api/orders/place`.
3. Group order screens: create room, join by code, shared cart, split bill.
4. Admin dashboard for menu management and order status.

## License

MIT — see [LICENSE](LICENSE).
