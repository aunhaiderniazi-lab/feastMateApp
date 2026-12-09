const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Food = require('./models/Food');

dotenv.config();

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const r = await Food.deleteMany({});
  console.log('DELETED', r.deletedCount);
  process.exit(0);
})();
