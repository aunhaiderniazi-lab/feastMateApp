# FeastMate Google Firebase Authentication Setup

This guide walks you through enabling Google sign-in for the FeastMate app.

## Prerequisites

- Node.js >= 18
- A Firebase project (create one at [console.firebase.google.com](https://console.firebase.google.com) if you don't have one)
- The app is running locally on `http://127.0.0.1:5173` (frontend) and `http://localhost:5000` (backend)

---

## Part 1 — Create a Firebase project & web app

1. Go to **[Firebase console](https://console.firebase.google.com)** and sign in with your Google account.
2. Click **Add project** → give it a name (e.g., `feastmate`) → accept the terms → **Continue**.
3. In the project overview, click the **Web icon** (`</>`) under "Get started by adding Firebase to your app".
4. Register the app name (e.g., `feastmate-web`) → **Register app**.
5. **Copy these four values** (you'll paste them into the `.env` files below):

| Variable | Copy from this screen |
|---|---|
| `apiKey` | Under "General setup" → `apiKey` |
| `authDomain` | Under "General setup" → `authDomain` (e.g., `my-project-id.firebaseapp.com`) |
| `projectId` | Under "General setup" → `projectId` |
| `appId` | Under "Apps" dialog → `appId` (e.g., `1:1234567890:web:abcdef1234567890abcdef`) |

---

## Part 2 — Enable Google sign-in & authorize domains

1. In the left menu, click **Authentication → Sign-in method**.
2. Click **Google** → **Enable** → save.
3. Still in **Authentication → Settings**, find **Authorized domains** → click **Add domain**.
4. Add these two entries (essential for local development):

```
localhost
127.0.0.1
```

5. Click **Save**.

---

## Part 3 — Generate a service account key (for backend verification)

1. In the left menu, click **Project settings** → **Service accounts**.
2. Click **Generate new private key** → **Generate**.
3. A `feastmate-firebase-adminsdk-xxxxxx.json` file downloads.
4. **Never commit this file** — it contains a private key. Keep it secret.

---

## Part 4 — Fill the `.env` files

### 4a. Backend `.env` (Firebase Admin SDK)

Open `backend/.env` and paste the **entire** service-account JSON as one line:

```
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"your-project-id","private_key_id":"xxxxx","private_key":"-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC0Kp12... (truncated) ...\n-----END PRIVATE KEY-----\n","client_email":"firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com","client_id":"123456789012","auth_uri":"https://accounts.google.com/o/842","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/cert","client_x509_cert_url":"https://www.googleapis.com/robot/v1/metadata/x509/abcdef1234567890abcdef%3D%3D"}
```

**Alternative** — if you prefer not to paste a JSON line, you can split it into three vars (uncomment in `config/firebaseAdmin.js`):

```
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAAS...\n-----END PRIVATE KEY-----\n"
```

### 4b. Frontend `.env` (Firebase Web SDK)

Open `frontend/.env` and add these (copy from the values you got in Part 1):

```
VITE_FIREBASE_API_KEY=your-api-key-from-step-1
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef1234567890abcdef
```

**Note:** Only these four vars are required. The others (`VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`) are optional.

---

## Part 5 — Run the app

### 5a. Terminate any running instances

```powershell
taskkill /f /im node.exe
taskkill /f /im npm.cmd
```

### 5b. Start the backend

```powershell
cd D:\feastMateApp-fixed\backend
node server.js
```

You should see: `FeastMate API listening on port 5000`

### 5c. Start the frontend

```powershell
cd D:\feastMateApp-fixed\frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

Visit **http://127.0.0.1:5173/**.

---

## Part 6 — Test Google sign-in

1. On the homepage, click **"Continue with Google"** (the button with the "g" marker).
2. A Google popup appears — pick a Google account.
3. On success: you get a toast `Welcome, [name].` and you're logged in. The same JWT is used for cart, orders, group orders, and admin — everything just works.
4. On failure: you'll see a friendly error message (e.g., "Your browser blocked the sign-in popup", "Google sign-in is not enabled in Firebase yet", "This address is not authorized", etc.).

---

## Part 7 — (Optional) Add more authorized domains for production

When you deploy to a real domain (e.g., `https://feastmate.com`), add that origin to **Authentication → Settings → Authorized domains**. The same `localhost` and `127.0.0.1` entries stay for local development.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "Your browser blocked the sign-in popup" | Pop-up blocker | Allow popups for `127.0.0.1` |
| "Google sign-in is not enabled in Firebase yet" | Google provider not enabled | Enable it under **Authentication → Sign-in method** |
| "This address is not authorized in Firebase" | Domain not in Authorized domains | Add `localhost` and `127.0.0.1` |
| "Could not verify that Google sign-in. Please try again." | Bad ID token / revoked user | Re-sign in; make sure the Google account email is verified |
| "The Firebase API key looks wrong" | Wrong `VITE_FIREBASE_API_KEY` in `.env` | Double-check the key from Firebase console |
| Login works but cart/order data is missing | User has no orders/foods yet | Add some via the Admin screen or `npm run seed` |

---

## File summary — what was changed

| File | Purpose |
|---|---|
| `backend/config/firebaseAdmin.js` | Lazy-initializes Firebase Admin; reads `FIREBASE_SERVICE_ACCOUNT` from `.env` |
| `backend/models/User.js` | Added `googleId` (unique, sparse) and `provider` enum fields |
| `backend/controllers/authController.js` | Added `googleAuth` handler: verifies ID token, find-or-creates user, returns app JWT |
| `backend/routes/authRoutes.js` | Wired `POST /api/auth/google` |
| `backend/.env.example` / `backend/.env` | Added `FIREBASE_SERVICE_ACCOUNT` placeholder |
| `frontend/src/firebase.js` | Initializes Firebase Web app from `frontend/.env`; exports `auth`, `googleProvider`, `isFirebaseConfigured` |
| `frontend/src/pages/Auth.jsx` | Added Google "Continue with Google" button + error-message helper |
| `frontend/styles.css` | Added `.auth__divider`, `.google-btn`, and styling for the new button |
| `frontend/.env.example` / `frontend/.env` | Placeholder vars `VITE_FIREBASE_*` |

---

## Need help?

- If you don't already have a Firebase project, creating one is free and takes ~5 minutes.
- The backend gracefully degrades — if `FIREBASE_SERVICE_ACCOUNT` is missing, `POST /api/auth/google` returns `503` with the message "Google sign-in is not configured on the server yet.", so you can add the key later without breaking anything.
- Keep the service-account JSON private — never commit it to a public repo, and don't share it outside your trusted team.
