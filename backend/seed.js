const mongoose = require('mongoose');
require('dotenv').config();
const { seedIfEmpty } = require('./seedData');

async function seed() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB...');
        await seedIfEmpty();
        await mongoose.disconnect();
        process.exit(0);
    } catch (err) {
        console.error('Seed failed:', err.message);
        process.exit(1);
    }
}

seed();
