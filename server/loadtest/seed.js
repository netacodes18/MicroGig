// Seeds fake OPEN jobs for load testing. LOCAL DATABASES ONLY.
// Usage (from server/): MONGO_URI=mongodb://localhost:27017/microgig node loadtest/seed.js [count]
require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGO_URI;
if (!uri || !/localhost|127\.0\.0\.1/.test(uri)) {
  console.error('Refusing to seed: MONGO_URI must point at localhost. Got:', uri ? '(non-local)' : '(unset)');
  process.exit(1);
}

const Job = require('../models/Job');
const count = parseInt(process.argv[2], 10) || 500;
const cats = Job.schema.path('category').enumValues;
const skillPool = ['React', 'Node.js', 'Figma', 'SEO', 'Copywriting', 'Python', 'Video Editing', 'Photoshop'];
const poster = new mongoose.Types.ObjectId();

(async () => {
  await mongoose.connect(uri);
  const docs = Array.from({ length: count }, (_, i) => ({
    title: `Load test job ${i}`,
    description: 'Synthetic job for load testing. '.repeat(10),
    category: cats[i % cats.length],
    skills: [skillPool[i % 8], skillPool[(i + 3) % 8]],
    budget: { min: 100 + (i % 50) * 10, max: 500 + (i % 50) * 50, type: 'fixed' },
    duration: `${1 + (i % 12)} weeks`,
    poster,
    status: 'OPEN',
    isUrgent: i % 7 === 0,
  }));
  await Job.insertMany(docs); // insertMany skips save hooks, so no Redis needed
  console.log(`Inserted ${count} jobs; total OPEN: ${await Job.countDocuments({ status: 'OPEN' })}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
