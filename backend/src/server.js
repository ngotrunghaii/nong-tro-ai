import { env } from './config/env.js';
import app from './app.js';
import { connectDB } from './config/db.js';

const startServer = async () => {
  // Connect to database
  await connectDB();

  // Start server
  app.listen(env.port, () => {
    console.log(`🚀 Server is running on port ${env.port}`);
    console.log(`🌐 API Health Check: http://localhost:${env.port}/api/health`);
  });
};

startServer();
