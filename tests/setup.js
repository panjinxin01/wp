import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.STORAGE_ROOT = path.join(__dirname, '../storage-test');
process.env.NODE_ENV = 'test';
process.env.PORT = '0';
process.env.ALLOWED_FILE_TYPES = 'image/jpeg,image/png,image/gif,application/pdf,text/plain,application/zip,video/mp4';
