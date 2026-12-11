import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer: MongoMemoryServer | null = null;

/**
 * Connects Mongoose to a dedicated test database.
 * Prefers a real MongoDB instance when reachable, falling back to
 * MongoMemoryServer only if no local MongoDB daemon is available.
 */
export async function connectTestDb(): Promise<void> {
  const testUri = process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/event_booking_test';

  try {
    await mongoose.connect(testUri, { serverSelectionTimeoutMS: 2000 });
  } catch {
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri());
  }
}

export async function clearTestDb(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function disconnectTestDb(): Promise<void> {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
