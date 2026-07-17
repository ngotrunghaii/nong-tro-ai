import mongoose from 'mongoose';
import { env } from './config/env.js';
import app from './app.js';
import { connectDB } from './config/db.js';

const startServer = async () => {
  // Connect to database
  await connectDB();

  // Start server
  const server = app.listen(env.port, () => {
    console.log(`🚀 Server is running on port ${env.port}`);
    console.log(`🌐 API Health Check: http://localhost:${env.port}/api/health`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[${signal}] Received. Shutting down gracefully...`);
    server.close(async () => {
      console.log('HTTP server closed.');
      try {
        await mongoose.connection.close();
        console.log('MongoDB connection closed.');
        process.exit(0);
      } catch (err) {
        console.error('Error during MongoDB connection close:', err.message);
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  
  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err.message);
    shutdown('uncaughtException');
  });
  
  process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err.message);
    shutdown('unhandledRejection');
  });
};

startServer();
