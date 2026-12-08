/**
 * Starts a throwaway MongoDB instance for local development, so you do not
 * need a database installed to run the app.
 *
 *   npm run db
 *
 * The data disappears when you stop the process. Point MONGO_URI at
 * mongodb://127.0.0.1:27017/feastmate and you are ready to seed and run.
 */
const { MongoMemoryServer } = require('mongodb-memory-server');

(async () => {
    const port = Number(process.env.DB_PORT || 27017);
    const mongo = await MongoMemoryServer.create({
        instance: { port, dbName: 'feastmate' }
    });

    const uri = mongo.getUri();
    console.log('In-memory MongoDB ready.');
    console.log(`MONGO_URI=${uri}`);
    console.log('Press Ctrl+C to stop.');

    const stop = async () => {
        await mongo.stop();
        process.exit(0);
    };

    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
})();
