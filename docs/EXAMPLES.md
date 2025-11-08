# File Management API - Code Examples

## JavaScript/Node.js Examples

### Basic File Upload (Single Request)

```javascript
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

async function uploadSmallFile(filePath, userId) {
  const formData = new FormData();
  formData.append('file', fs.createReadStream(filePath));

  const response = await axios.post('http://localhost:3000/api/uploads/simple', formData, {
    headers: {
      ...formData.getHeaders(),
      'X-User-Id': userId
    }
  });

  return response.data;
}
```

### Multipart/Chunked Upload

```javascript
const axios = require('axios');
const fs = require('fs');
const crypto = require('crypto');

class ChunkedUploader {
  constructor(apiUrl, userId) {
    this.apiUrl = apiUrl;
    this.userId = userId;
    this.chunkSize = 1024 * 1024; // 1MB chunks
  }

  async calculateChecksum(filePath) {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('md5');
      const stream = fs.createReadStream(filePath);
      stream.on('data', data => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  async initializeUpload(filePath, targetPath = '') {
    const stats = fs.statSync(filePath);
    const fileSize = stats.size;
    const totalChunks = Math.ceil(fileSize / this.chunkSize);
    const checksum = await this.calculateChecksum(filePath);
    const fileName = path.basename(filePath);
    const mimeType = mime.getType(filePath) || 'application/octet-stream';

    const response = await axios.post(`${this.apiUrl}/uploads/init`, {
      fileName,
      fileSize,
      totalChunks,
      checksum,
      mimeType,
      targetPath
    }, {
      headers: { 'X-User-Id': this.userId }
    });

    return response.data.data;
  }

  async uploadChunk(sessionId, filePath, chunkIndex) {
    const start = chunkIndex * this.chunkSize;
    const end = Math.min(start + this.chunkSize, fs.statSync(filePath).size);
    const chunkBuffer = Buffer.alloc(end - start);

    const fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, chunkBuffer, 0, end - start, start);
    fs.closeSync(fd);

    const FormData = require('form-data');
    const formData = new FormData();
    formData.append('chunkIndex', chunkIndex.toString());
    formData.append('chunk', chunkBuffer, `chunk-${chunkIndex}`);

    const response = await axios.post(
      `${this.apiUrl}/uploads/${sessionId}/chunk`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'X-User-Id': this.userId
        }
      }
    );

    return response.data;
  }

  async completeUpload(sessionId) {
    const response = await axios.post(
      `${this.apiUrl}/uploads/${sessionId}/complete`,
      {},
      {
        headers: { 'X-User-Id': this.userId }
      }
    );

    return response.data;
  }

  async getUploadStatus(sessionId) {
    const response = await axios.get(
      `${this.apiUrl}/uploads/${sessionId}/status`,
      {
        headers: { 'X-User-Id': this.userId }
      }
    );

    return response.data.data;
  }

  async uploadFile(filePath, targetPath = '', onProgress = null) {
    console.log(`Initializing upload for ${filePath}...`);
    const session = await this.initializeUpload(filePath, targetPath);
    const { sessionId, totalChunks } = session;

    console.log(`Upload session ${sessionId} initialized with ${totalChunks} chunks`);

    for (let i = 0; i < totalChunks; i++) {
      console.log(`Uploading chunk ${i + 1}/${totalChunks}...`);
      await this.uploadChunk(sessionId, filePath, i);

      if (onProgress) {
        onProgress((i + 1) / totalChunks * 100);
      }
    }

    console.log('Finalizing upload...');
    const result = await this.completeUpload(sessionId);
    console.log('Upload complete!');

    return result;
  }
}

// Usage
const uploader = new ChunkedUploader('http://localhost:3000/api', 'user123');
uploader.uploadFile('/path/to/large-file.zip', 'documents', (progress) => {
  console.log(`Progress: ${progress.toFixed(2)}%`);
}).then(result => {
  console.log('File uploaded:', result);
}).catch(error => {
  console.error('Upload failed:', error.message);
});
```

### Resume Interrupted Upload

```javascript
async function resumeUpload(sessionId, filePath, uploader) {
  const status = await uploader.getUploadStatus(sessionId);
  const { totalChunks, completedChunks } = status;

  console.log(`Resuming upload: ${completedChunks.length}/${totalChunks} chunks completed`);

  for (let i = 0; i < totalChunks; i++) {
    if (completedChunks.includes(i)) {
      console.log(`Skipping chunk ${i} (already uploaded)`);
      continue;
    }

    console.log(`Uploading chunk ${i}...`);
    await uploader.uploadChunk(sessionId, filePath, i);
  }

  const result = await uploader.completeUpload(sessionId);
  return result;
}
```

### Parallel Chunk Upload

```javascript
async function uploadFileParallel(filePath, targetPath = '', concurrency = 3) {
  const uploader = new ChunkedUploader('http://localhost:3000/api', 'user123');
  const session = await uploader.initializeUpload(filePath, targetPath);
  const { sessionId, totalChunks } = session;

  const chunks = Array.from({ length: totalChunks }, (_, i) => i);
  const uploadPromises = [];

  for (let i = 0; i < chunks.length; i += concurrency) {
    const batch = chunks.slice(i, i + concurrency);
    const batchPromises = batch.map(chunkIndex =>
      uploader.uploadChunk(sessionId, filePath, chunkIndex)
    );
    uploadPromises.push(...batchPromises);
    await Promise.all(batchPromises);
  }

  const result = await uploader.completeUpload(sessionId);
  return result;
}
```

### File Operations

```javascript
class FileManager {
  constructor(apiUrl, userId) {
    this.apiUrl = apiUrl;
    this.userId = userId;
  }

  async listFiles(path = '') {
    const response = await axios.get(`${this.apiUrl}/files/list`, {
      params: { path },
      headers: { 'X-User-Id': this.userId }
    });
    return response.data.data;
  }

  async createFolder(path, name) {
    const response = await axios.post(
      `${this.apiUrl}/files/folders`,
      { path, name },
      { headers: { 'X-User-Id': this.userId } }
    );
    return response.data;
  }

  async deleteFile(path) {
    const response = await axios.delete(
      `${this.apiUrl}/files/files`,
      {
        data: { path },
        headers: { 'X-User-Id': this.userId }
      }
    );
    return response.data;
  }

  async deleteFolder(path) {
    const response = await axios.delete(
      `${this.apiUrl}/files/folders`,
      {
        data: { path },
        headers: { 'X-User-Id': this.userId }
      }
    );
    return response.data;
  }

  async renameItem(path, newName) {
    const response = await axios.put(
      `${this.apiUrl}/files/rename`,
      { path, newName },
      { headers: { 'X-User-Id': this.userId } }
    );
    return response.data;
  }

  async moveItem(sourcePath, destinationPath) {
    const response = await axios.post(
      `${this.apiUrl}/files/move`,
      { sourcePath, destinationPath },
      { headers: { 'X-User-Id': this.userId } }
    );
    return response.data;
  }

  async downloadFile(path, outputPath) {
    const response = await axios.get(`${this.apiUrl}/files/download`, {
      params: { path },
      headers: { 'X-User-Id': this.userId },
      responseType: 'stream'
    });

    const writer = fs.createWriteStream(outputPath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', resolve);
      writer.on('error', reject);
    });
  }
}

// Usage
const fileManager = new FileManager('http://localhost:3000/api', 'user123');

// List files
const files = await fileManager.listFiles('documents');
console.log('Files:', files);

// Create folder
await fileManager.createFolder('documents', 'reports');

// Move file
await fileManager.moveItem('documents/old.pdf', 'documents/reports/new.pdf');

// Download file
await fileManager.downloadFile('documents/report.pdf', '/local/path/report.pdf');
```

## Browser/WebUploader.js Integration

```html
<!DOCTYPE html>
<html>
<head>
  <title>File Upload Example</title>
  <link rel="stylesheet" href="webuploader.css">
</head>
<body>
  <div id="uploader">
    <div id="filePicker">Select Files</div>
    <div id="uploadList"></div>
  </div>

  <script src="webuploader.js"></script>
  <script>
    const API_URL = 'http://localhost:3000/api';
    const USER_ID = 'user123';

    const uploader = WebUploader.create({
      auto: true,
      swf: 'Uploader.swf',
      server: API_URL + '/uploads',
      pick: '#filePicker',
      chunked: true,
      chunkSize: 1 * 1024 * 1024, // 1MB
      threads: 3,
      method: 'POST',
      headers: {
        'X-User-Id': USER_ID
      }
    });

    // Initialize upload session before sending
    uploader.on('uploadBeforeSend', async function(block, data, headers) {
      if (block.chunk === 0) {
        // Initialize session for first chunk
        const response = await fetch(API_URL + '/uploads/init', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Id': USER_ID
          },
          body: JSON.stringify({
            fileName: block.file.name,
            fileSize: block.file.size,
            totalChunks: block.chunks,
            mimeType: block.file.type
          })
        });

        const result = await response.json();
        block.file.sessionId = result.data.sessionId;
      }

      // Add session info to chunk upload
      data.sessionId = block.file.sessionId;
      data.chunkIndex = block.chunk;
    });

    // Complete upload after all chunks
    uploader.on('uploadSuccess', async function(file) {
      await fetch(`${API_URL}/uploads/${file.sessionId}/complete`, {
        method: 'POST',
        headers: {
          'X-User-Id': USER_ID
        }
      });

      console.log('File uploaded successfully:', file.name);
    });

    // Handle upload errors
    uploader.on('uploadError', function(file, reason) {
      console.error('Upload failed:', file.name, reason);
    });

    // Track progress
    uploader.on('uploadProgress', function(file, percentage) {
      console.log('Progress:', file.name, percentage.toFixed(2) + '%');
    });
  </script>
</body>
</html>
```

## Python Example

```python
import requests
import os
import hashlib
from pathlib import Path

class FileUploadClient:
    def __init__(self, api_url, user_id, chunk_size=1024*1024):
        self.api_url = api_url
        self.user_id = user_id
        self.chunk_size = chunk_size

    def calculate_checksum(self, file_path):
        md5 = hashlib.md5()
        with open(file_path, 'rb') as f:
            for chunk in iter(lambda: f.read(8192), b''):
                md5.update(chunk)
        return md5.hexdigest()

    def initialize_upload(self, file_path, target_path=''):
        file_size = os.path.getsize(file_path)
        total_chunks = (file_size + self.chunk_size - 1) // self.chunk_size
        checksum = self.calculate_checksum(file_path)
        file_name = Path(file_path).name

        response = requests.post(
            f'{self.api_url}/uploads/init',
            json={
                'fileName': file_name,
                'fileSize': file_size,
                'totalChunks': total_chunks,
                'checksum': checksum,
                'mimeType': 'application/octet-stream',
                'targetPath': target_path
            },
            headers={'X-User-Id': self.user_id}
        )
        response.raise_for_status()
        return response.json()['data']

    def upload_chunk(self, session_id, file_path, chunk_index):
        start = chunk_index * self.chunk_size
        with open(file_path, 'rb') as f:
            f.seek(start)
            chunk_data = f.read(self.chunk_size)

        files = {'chunk': (f'chunk-{chunk_index}', chunk_data)}
        data = {'chunkIndex': str(chunk_index)}

        response = requests.post(
            f'{self.api_url}/uploads/{session_id}/chunk',
            files=files,
            data=data,
            headers={'X-User-Id': self.user_id}
        )
        response.raise_for_status()
        return response.json()

    def complete_upload(self, session_id):
        response = requests.post(
            f'{self.api_url}/uploads/{session_id}/complete',
            headers={'X-User-Id': self.user_id}
        )
        response.raise_for_status()
        return response.json()

    def upload_file(self, file_path, target_path=''):
        print(f'Initializing upload for {file_path}...')
        session = self.initialize_upload(file_path, target_path)
        session_id = session['sessionId']
        total_chunks = session['totalChunks']

        print(f'Uploading {total_chunks} chunks...')
        for i in range(total_chunks):
            print(f'Uploading chunk {i+1}/{total_chunks}...')
            self.upload_chunk(session_id, file_path, i)

        print('Finalizing upload...')
        result = self.complete_upload(session_id)
        print('Upload complete!')
        return result

# Usage
client = FileUploadClient('http://localhost:3000/api', 'user123')
client.upload_file('/path/to/file.zip', 'documents')
```

## cURL Examples

### Initialize Upload
```bash
curl -X POST http://localhost:3000/api/uploads/init \
  -H "Content-Type: application/json" \
  -H "X-User-Id: user123" \
  -d '{
    "fileName": "document.pdf",
    "fileSize": 1048576,
    "totalChunks": 10,
    "checksum": "abc123def456",
    "mimeType": "application/pdf",
    "targetPath": "documents"
  }'
```

### Upload Chunk
```bash
curl -X POST http://localhost:3000/api/uploads/{sessionId}/chunk \
  -H "X-User-Id: user123" \
  -F "chunkIndex=0" \
  -F "chunk=@chunk-0.bin"
```

### Complete Upload
```bash
curl -X POST http://localhost:3000/api/uploads/{sessionId}/complete \
  -H "X-User-Id: user123"
```

### List Files
```bash
curl "http://localhost:3000/api/files/list?path=documents" \
  -H "X-User-Id: user123"
```

### Download File
```bash
curl "http://localhost:3000/api/files/download?path=documents/file.pdf" \
  -H "X-User-Id: user123" \
  -o downloaded-file.pdf
```

### Create Folder
```bash
curl -X POST http://localhost:3000/api/files/folders \
  -H "Content-Type: application/json" \
  -H "X-User-Id: user123" \
  -d '{
    "path": "documents",
    "name": "reports"
  }'
```

### Move File
```bash
curl -X POST http://localhost:3000/api/files/move \
  -H "Content-Type: application/json" \
  -H "X-User-Id: user123" \
  -d '{
    "sourcePath": "documents/old.pdf",
    "destinationPath": "archive/old.pdf"
  }'
```
