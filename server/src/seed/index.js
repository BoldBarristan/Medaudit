const { connectDB, disconnectDB } = require('../config/db');
const seedAdmin = require('./seedAdmin');
const seedCategories = require('./seedCategories');
const seedRules = require('./seedRules');
const seedDemoBills = require('./seedDemoBills');

async function runSeed() {
  console.log('========================================================');
  console.log(' MedAudit Database Seeder Starting');
  console.log('========================================================');

  try {
    await connectDB();

    // 1. Seed Users (Admin, Reviewer, User)
    const users = await seedAdmin();

    // 2. Seed Reference Categories
    const categories = await seedCategories();

    // 3. Seed Rules AR-001 to AR-006 (Version 1)
    const rules = await seedRules(users.ADMIN._id);

    // 4. Seed 8 Synthetic Demo Bills
    await seedDemoBills(users, categories, rules);

    console.log('========================================================');
    console.log(' MedAudit Database Seeding Complete!');
    console.log(' Credentials:');
    console.log('   Admin:    admin@medaudit.local    / Admin@123');
    console.log('   Reviewer: reviewer@medaudit.local / Reviewer@123');
    console.log('   User:     user@medaudit.local     / User@123');
    console.log('========================================================');

    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error seeding database:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  runSeed();
}

module.exports = runSeed;
