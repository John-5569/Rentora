import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDatabase = async (uri = env.MONGODB_URI) => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 5000
  });
  return mongoose.connection;
};

export const disconnectDatabase = async () => {
  await mongoose.disconnect();
};
