import dotenv from 'dotenv';

dotenv.config();

const jwtSecret = process.env.JWT_SECRET ? process.env.JWT_SECRET.trim() : '';
if (!jwtSecret) {
  throw new Error('CRITICAL ERROR: JWT_SECRET is not defined or empty in environment variables. Server cannot start securely.');
}

export const env = {
  port: process.env.PORT || 5000,
  mongodbUri: process.env.MONGODB_URI || '',
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret,
};
