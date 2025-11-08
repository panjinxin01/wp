import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './db.js';
import { up as runMigration } from './migrations/001_create_tables.js';
import shareRoutes from './routes/shares.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    message: 'Backend is running',
  });
});

// API routes
app.get('/api', (req, res) => {
  res.json({
    message: 'Welcome to the API',
    version: '1.0.0',
  });
});

// Share routes
app.use('/api', shareRoutes);

// Error handling middleware
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'An error occurred' : err.message,
  });
});

// Initialize database and start server
async function startServer() {
  try {
    const pool = await initializeDatabase();
    console.log('Initializing database...');

    // Run migrations
    await runMigration(pool);
    console.log('Migrations completed');

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
