import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase(uri = env.mongodbUri): Promise<void> {
  await mongoose.connect(uri);
  console.log(`Connected to MongoDB at ${uri}`);
}
