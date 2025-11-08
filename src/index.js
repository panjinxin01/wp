import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { fileURLToPath } from 'url';
import config from './config/index.js';
import { authenticateUser } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import uploadRoutes from './routes/uploadRoutes.js';
import fileRoutes from './routes/fileRoutes.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/uploads', authenticateUser, uploadRoutes);
app.use('/api/files', authenticateUser, fileRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

if (config.nodeEnv !== 'test' && process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(`Storage root: ${config.storage.root}`);
    console.log(`\nAPI Endpoints:`);
    console.log(`  POST   /api/uploads/init`);
    console.log(`  POST   /api/uploads/:sessionId/chunk`);
    console.log(`  POST   /api/uploads/:sessionId/complete`);
    console.log(`  GET    /api/uploads/:sessionId/status`);
    console.log(`  DELETE /api/uploads/:sessionId`);
    console.log(`  GET    /api/files/list`);
    console.log(`  POST   /api/files/folders`);
    console.log(`  PUT    /api/files/rename`);
    console.log(`  DELETE /api/files/folders`);
    console.log(`  DELETE /api/files/files`);
    console.log(`  POST   /api/files/move`);
    console.log(`  GET    /api/files/download`);
    console.log(`\nSee docs/API.md for detailed documentation.`);
  });
  
  process.on('SIGTERM', () => {
    console.log('\nShutting down gracefully...');
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });
  
  process.on('SIGINT', () => {
    console.log('\nShutting down gracefully...');
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });
}

export default app;
