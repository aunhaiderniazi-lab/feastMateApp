/**
 * Lazy Firebase Admin bootstrap.
 *
 * The server starts fine without Firebase configured; the first call to
 * getFirebaseAuth() is what requires credentials. That keeps local dev,
 * tests and Docker runs independent of any Google project.
 *
 * Credentials can be supplied in either of these ways:
 *   1. FIREBASE_SERVICE_ACCOUNT  - the full service-account JSON, one line
 *   2. FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
 *   3. GOOGLE_APPLICATION_CREDENTIALS - path to a service-account JSON file
 */
const { initializeApp, getApps, cert, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const APP_NAME = 'feastmate-admin';

const credentialFromEnv = () => {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        let parsed;
        try {
            parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        } catch {
            throw new Error('FIREBASE_SERVICE_ACCOUNT is not valid JSON.');
        }
        return cert(parsed);
    }

    const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
    if (FIREBASE_PROJECT_ID && FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY) {
        return cert({
            projectId: FIREBASE_PROJECT_ID,
            clientEmail: FIREBASE_CLIENT_EMAIL,
            // .env files cannot hold real newlines, so \n is stored literally.
            privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
        });
    }

    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        return applicationDefault();
    }

    throw new Error(
        'Firebase Admin is not configured. Set FIREBASE_SERVICE_ACCOUNT (or FIREBASE_PROJECT_ID + ' +
        'FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY) in the backend .env.'
    );
};

const getFirebaseApp = () => {
    const existing = getApps().find((app) => app.name === APP_NAME);
    if (existing) return existing;
    return initializeApp({ credential: credentialFromEnv() }, APP_NAME);
};

const getFirebaseAuth = () => getAuth(getFirebaseApp());

module.exports = { getFirebaseApp, getFirebaseAuth };
