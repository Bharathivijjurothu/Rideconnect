import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

export async function connectDB() {
  const uri = env.MONGODB_URI;
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });
  console.log(`[Rideconnect DB] Connected to MongoDB at ${mongoose.connection.host}/${mongoose.connection.name}`);
  return mongoose.connection;
}
