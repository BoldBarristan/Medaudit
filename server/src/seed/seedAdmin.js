const bcrypt = require('bcryptjs');
const User = require('../models/User');

async function seedAdmin() {
  console.log('[Seed] Seeding users...');
  
  // Cost factor >= 10 as per SRS NFR2 & Appendix B
  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('Admin@123', salt);
  const reviewerPasswordHash = await bcrypt.hash('Reviewer@123', salt);
  const userPasswordHash = await bcrypt.hash('User@123', salt);

  const usersData = [
    {
      name: 'System Administrator',
      email: 'admin@medaudit.local',
      password_hash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    {
      name: 'Senior Medical Auditor',
      email: 'reviewer@medaudit.local',
      password_hash: reviewerPasswordHash,
      role: 'REVIEWER',
      status: 'ACTIVE',
    },
    {
      name: 'Demo Patient User',
      email: 'user@medaudit.local',
      password_hash: userPasswordHash,
      role: 'USER',
      status: 'ACTIVE',
    },
  ];

  const seededUsers = {};
  for (const u of usersData) {
    let user = await User.findOne({ email: u.email });
    if (!user) {
      user = await User.create(u);
      console.log(`[Seed] Created user: ${user.email} (${user.role})`);
    } else {
      user.name = u.name;
      user.password_hash = u.password_hash;
      user.role = u.role;
      user.status = u.status;
      await user.save();
      console.log(`[Seed] Updated user: ${user.email} (${user.role})`);
    }
    seededUsers[u.role] = user;
  }

  return seededUsers;
}

module.exports = seedAdmin;
