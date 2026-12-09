require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');
const { seedIfEmpty } = require('./seedData');

const PORT = process.env.PORT || 5000;

async function start() {
    if (!process.env.MONGO_URI) {
        console.error('MONGO_URI is not set. Copy .env.example to .env and fill it in.');
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
        console.log('MongoDB connected.');
    } catch (error) {
        // Fail loudly instead of serving traffic that cannot reach the database.
        console.error('MongoDB connection failed:', error.message);
        process.exit(1);
    }

    // Auto-seed menu/admin when DB is empty (handy for in-memory/local dev).
    try {
        await seedIfEmpty();
    } catch (e) {
        console.warn('Seed skipped:', e.message);
    }

    const server = app.listen(PORT, () => {
        console.log(`FeastMate API listening on port ${PORT}`);
    });

    const shutdown = async (signal) => {
        console.log(`\n${signal} received, shutting down.`);
        server.close(async () => {
            await mongoose.disconnect();
            process.exit(0);
        });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
