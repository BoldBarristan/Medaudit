const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const User = require('./models/User');
const seedAdmin = require('./seed/seedAdmin');
const seedCategories = require('./seed/seedCategories');
const seedRules = require('./seed/seedRules');
const seedDemoBills = require('./seed/seedDemoBills');

async function ensureSeedData() {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    console.log('[MedAudit Server] Empty database detected — running demo seed automatically...');
    const users = await seedAdmin();
    const categories = await seedCategories();
    const rules = await seedRules(users.ADMIN._id);
    await seedDemoBills(users, categories, rules);
  }
}

async function startServer() {
  try {
    await connectDB();
    await ensureSeedData();
    app.listen(env.PORT, () => {
      console.log(`[MedAudit Server] Running on http://localhost:${env.PORT} in ${env.NODE_ENV} mode`);
      console.log(`[Disclaimer] Flagged means an exception under configured rules, not a legal, clinical, or fraud determination.`);
    });
  } catch (error) {
    console.error('[MedAudit Server] Failed to start:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
