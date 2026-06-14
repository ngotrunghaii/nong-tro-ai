import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async () => {
  try {
    if (!env.mongodbUri) {
      console.warn('⚠️ Warning: MONGODB_URI is not defined. Server is running without a database connection.');
      return;
    }

    const conn = await mongoose.connect(env.mongodbUri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    // We don't crash the server as per the requirement
    console.warn('⚠️ Warning: Could not connect to MongoDB. Server will continue running.');
  }
};
