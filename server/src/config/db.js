const mongoose = require('mongoose');
const path = require('path');
const env = require('./env');

let memoryServerInstance = null;

/**
 * Connect to MongoDB.
 * 1. Checks if configured MONGODB_URI is reachable.
 * 2. If unreachable or not configured, starts in-memory MongoDB via mongodb-memory-server.
 * This guarantees zero-friction demo execution on any machine.
 */
async function connectDB(customUri = null) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const targetUri = customUri || env.MONGODB_URI;

  try {
    // Attempt connecting with short timeout to detect local MongoDB
    await mongoose.connect(targetUri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log(`[DB] Connected to MongoDB at: ${targetUri}`);
    return mongoose.connection;
  } catch (err) {
    console.warn(`[DB] Could not connect to MongoDB at ${targetUri} (${err.message}).`);
    console.log(`[DB] Starting in-memory MongoDB instance for seamless demo...`);

    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServerInstance = await MongoMemoryServer.create({
        binary: {
          downloadDir: path.resolve(__dirname, '../../node_modules/.cache/mongodb-memory-server'),
        },
      });
      const memUri = memoryServerInstance.getUri();
      await mongoose.connect(memUri);
      console.log(`[DB] Successfully connected to in-memory MongoDB at: ${memUri}`);
      return mongoose.connection;
    } catch (memErr) {
      console.error(`[DB] Failed to start in-memory MongoDB:`, memErr);
      throw memErr;
    }
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
  console.log('[DB] Disconnected from MongoDB.');
}

module.exports = {
  connectDB,
  disconnectDB,
};
