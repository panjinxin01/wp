import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  storage: {
    root: process.env.STORAGE_ROOT || path.join(__dirname, '../../storage'),
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5368709120', 10), // 5GB default
    maxChunkSize: parseInt(process.env.MAX_CHUNK_SIZE || '10485760', 10), // 10MB default
    allowedFileTypes: (process.env.ALLOWED_FILE_TYPES || '*').split(',').map(t => t.trim()),
  },
  
  upload: {
    sessionTimeout: parseInt(process.env.UPLOAD_SESSION_TIMEOUT || '3600000', 10), // 1 hour default
    cleanupInterval: parseInt(process.env.CLEANUP_INTERVAL || '300000', 10), // 5 minutes default
  },
};

export default config;
