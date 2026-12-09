const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const foodRoutes = require('./routes/foodRoutes');
const orderRoutes = require('./routes/orderRoutes');
const chatRoutes = require('./routes/chatRoutes');
const groupOrderRoutes = require('./routes/groupOrderRoutes');

const app = express();

app.disable('x-powered-by');

/* ------------------------------------------------------------------ */
/* Security                                                            */
/* ------------------------------------------------------------------ */

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://localhost:4173,http://127.0.0.1:5173,http://127.0.0.1:4173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {
        // Requests without an Origin header (curl, server-to-server) are allowed.
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    }
}));

app.use(helmet());

/* ------------------------------------------------------------------ */
/* Body parser                                                         */
/* ------------------------------------------------------------------ */

app.use(express.json({ limit: '100kb' }));

/* ------------------------------------------------------------------ */
/* Rate limits                                                         */
/* ------------------------------------------------------------------ */

const skipInTests = () => process.env.NODE_ENV === 'test';

const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: skipInTests
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 40,
    message: { message: 'Too many login attempts, please try again later.' },
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: skipInTests
});

const chatLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 120,
    message: { message: 'Too many chat messages, please slow down.' },
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: skipInTests
});

app.use(generalLimiter);

/* ------------------------------------------------------------------ */
/* Health                                                              */
/* ------------------------------------------------------------------ */

const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

const probeChatbot = async () => {
    const url = process.env.CHATBOT_ML_URL || 'http://localhost:5001';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 800);
    try {
        const response = await fetch(`${url}/health`, { signal: controller.signal });
        return response.ok ? 'ok' : `error ${response.status}`;
    } catch {
        return 'unreachable';
    } finally {
        clearTimeout(timer);
    }
};

app.get('/health', async (req, res) => {
    const db = DB_STATES[mongoose.connection.readyState] || 'unknown';
    const healthy = mongoose.connection.readyState === 1;

    const body = {
        status: healthy ? 'ok' : 'degraded',
        db,
        uptimeSeconds: Math.round(process.uptime())
    };

    if (req.query.deep === '1') {
        body.chatbot = await probeChatbot();
        if (body.chatbot === 'unreachable') body.status = 'degraded';
    }

    res.status(healthy ? 200 : 503).json(body);
});

app.get('/', (req, res) => {
    res.json({ name: 'FeastMate API', health: '/health', version: '1.0.0' });
});

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/chat', chatLimiter, chatRoutes);
app.use('/api/group-orders', groupOrderRoutes);

app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` });
});

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

app.use((error, req, res, next) => {
    if (error.name === 'CastError') {
        return res.status(400).json({ message: `Invalid value for ${error.path}` });
    }
    if (error.name === 'ValidationError') {
        const first = Object.values(error.errors)[0];
        return res.status(400).json({ message: first ? first.message : 'Validation failed' });
    }
    if (error.code === 11000) {
        return res.status(409).json({ message: 'That record already exists' });
    }
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Request body is too large' });
    }

    console.error('Unhandled API error:', error);
    res.status(500).json({
        message: 'Server Error',
        ...(process.env.NODE_ENV !== 'production' ? { error: error.message } : {})
    });
});

module.exports = app;
