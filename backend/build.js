import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Create dist directory if it doesn't exist
const distDir = path.join(__dirname, 'dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Copy src to dist (simplified build for demo)
const srcDir = path.join(__dirname, 'src');
fs.cpSync(srcDir, distDir, { recursive: true });

console.log('Backend build completed');
