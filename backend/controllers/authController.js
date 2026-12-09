const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getFirebaseAuth } = require('../config/firebaseAdmin');

const tokenFor = (user) => jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
);

const publicUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    token: tokenFor(user)
});

const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Name, email and password are required.' });
        }
        if (String(password).length < 8) {
            return res.status(400).json({ message: 'Password must be at least 8 characters.' });
        }
        const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
        if (existing) return res.status(409).json({ message: 'Email is already registered.' });

        const user = await User.create({
            name: String(name).trim(),
            email: String(email).toLowerCase().trim(),
            password: await bcrypt.hash(password, 10)
        });
        res.status(201).json(publicUser(user));
    } catch (error) {
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
        // Google-only accounts have no password hash, so they cannot use this route.
        if (!user || !user.password || !(await bcrypt.compare(String(password || ''), user.password))) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }
        res.status(200).json(publicUser(user));
    } catch (error) {
        next(error);
    }
};

/**
 * Sign in with Google.
 *
 * The browser gets a Firebase ID token from the Google popup and posts it
 * here. We verify the token with the Admin SDK, then find-or-create the
 * matching Mongo user and hand back the app's own JWT, so every existing
 * authenticated route keeps working unchanged.
 */
const googleAuth = async (req, res, next) => {
    try {
        const { idToken } = req.body;
        if (!idToken) {
            return res.status(400).json({ message: 'A Firebase ID token is required.' });
        }

        let auth;
        try {
            auth = getFirebaseAuth();
        } catch {
            return res.status(503).json({
                message: 'Google sign-in is not configured on the server yet.'
            });
        }

        let decoded;
        try {
            // checkRevoked = true also rejects tokens for disabled/revoked users.
            decoded = await auth.verifyIdToken(String(idToken), true);
        } catch {
            return res.status(401).json({ message: 'Could not verify that Google sign-in. Please try again.' });
        }

        if (decoded.firebase?.sign_in_provider !== 'google.com') {
            return res.status(403).json({ message: 'That account did not sign in with Google.' });
        }

        const email = String(decoded.email || '').toLowerCase().trim();
        if (!email) {
            return res.status(400).json({ message: 'That Google account did not share an email address.' });
        }
        if (decoded.email_verified === false) {
            return res.status(403).json({ message: 'Please verify your Google email address first.' });
        }

        const fallbackName = email.split('@')[0];
        const displayName = String(decoded.name || fallbackName).trim().slice(0, 80) || fallbackName;

        let user = await User.findOne({ email });

        if (!user) {
            user = await User.create({
                name: displayName,
                email,
                googleId: decoded.uid,
                provider: 'google'
            });
        } else if (!user.googleId) {
            // Existing email/password account: link Google to it, keep the password.
            user.googleId = decoded.uid;
            await user.save();
        }

        res.status(200).json(publicUser(user));
    } catch (error) {
        next(error);
    }
};

module.exports = { register, login, googleAuth };
