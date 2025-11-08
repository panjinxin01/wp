# File Management API

A production-ready file management API with multipart/resumable upload support, compatible with WebUploader.js.

## Features

- 📁 **File & Folder Management**
  - List files and folders with metadata
  - Create, rename, and delete folders
  - Delete files
  - Move files and folders
  - Download files with streaming

- ⬆️ **Multipart/Resumable Uploads**
  - Initialize upload sessions with metadata
  - Upload files in chunks (any order, any size)
  - Track upload progress in real-time
  - Resume interrupted uploads
  - Automatic chunk merging
  - Checksum verification
  - Concurrent upload support

- 🔒 **Security**
  - Per-user storage isolation
  - Path traversal prevention
  - File type validation
  - Size limit enforcement
  - Permission checks

- ⚡ **Performance**
  - Streaming downloads (64KB buffer)
  - Concurrent chunk uploads
  - Thread-safe operations
  - Automatic cleanup of expired sessions

- 🧪 **Quality**
  - Comprehensive unit tests
  - Integration tests
  - Service-layer abstractions
  - Error handling

## Quick Start

### Installation

```bash
# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Start the server
npm start
```

### Development

```bash
# Start with auto-reload
npm run dev

# Run tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests only
npm run test:integration

# Run tests with coverage
npm run test:coverage
```

## API Documentation

See [API.md](docs/API.md) for complete API documentation.

### Quick Example

```bash
# Initialize upload
curl -X POST http://localhost:3000/api/uploads/init \
  -H "X-User-Id: user123" \
  -H "Content-Type: application/json" \
  -d '{
    "fileName": "document.pdf",
    "fileSize": 1048576,
    "totalChunks": 10,
    "mimeType": "application/pdf"
  }'

# Upload chunk
curl -X POST http://localhost:3000/api/uploads/{sessionId}/chunk \
  -H "X-User-Id: user123" \
  -F "chunkIndex=0" \
  -F "chunk=@chunk-0.bin"

# Complete upload
curl -X POST http://localhost:3000/api/uploads/{sessionId}/complete \
  -H "X-User-Id: user123"

# List files
curl http://localhost:3000/api/files/list \
  -H "X-User-Id: user123"

# Download file
curl "http://localhost:3000/api/files/download?path=document.pdf" \
  -H "X-User-Id: user123" \
  -o downloaded.pdf
```

## Configuration

Environment variables (see `.env.example`):

```bash
# Server Configuration
PORT=3000
NODE_ENV=development

# Storage Configuration
STORAGE_ROOT=./storage
MAX_FILE_SIZE=5368709120        # 5GB
MAX_CHUNK_SIZE=10485760         # 10MB
ALLOWED_FILE_TYPES=image/jpeg,image/png,application/pdf,text/plain,*

# Upload Session Configuration
UPLOAD_SESSION_TIMEOUT=3600000  # 1 hour
CLEANUP_INTERVAL=300000         # 5 minutes
```

## Architecture

```
src/
├── config/           # Configuration management
├── controllers/      # HTTP request handlers
├── middleware/       # Auth, validation, error handling
├── models/          # Data models
├── routes/          # API route definitions
├── services/        # Business logic
└── utils/           # Helper functions

tests/
├── unit/            # Unit tests
└── integration/     # Integration tests
```

### Key Components

- **UploadService**: Manages multipart upload sessions, chunk tracking, and merging
- **FileService**: Handles file/folder operations with streaming support
- **Authentication**: Simple header-based auth (X-User-Id)
- **Validation**: Express-validator for request validation
- **Error Handling**: Centralized error handling middleware

## Storage Structure

```
storage/
├── users/
│   ├── user1/              # Isolated user storage
│   │   ├── documents/
│   │   └── images/
│   └── user2/
└── temp/
    └── chunks/
        └── session-id/     # Temporary chunk storage
            ├── chunk-0
            ├── chunk-1
            └── chunk-n
```

## WebUploader.js Integration

```javascript
const uploader = WebUploader.create({
  server: 'http://localhost:3000/api/uploads',
  pick: '#filePicker',
  chunked: true,
  chunkSize: 1 * 1024 * 1024, // 1MB chunks
  threads: 3,
  method: 'POST',
  headers: {
    'X-User-Id': 'user123'
  }
});

// Initialize session before upload
uploader.on('uploadBeforeSend', async (block, data, headers) => {
  if (block.chunk === 0) {
    const response = await fetch('/api/uploads/init', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': 'user123'
      },
      body: JSON.stringify({
        fileName: block.file.name,
        fileSize: block.file.size,
        totalChunks: block.chunks,
        mimeType: block.file.type
      })
    });
    const { data: session } = await response.json();
    block.file.sessionId = session.sessionId;
  }
  
  data.sessionId = block.file.sessionId;
  data.chunkIndex = block.chunk;
});

// Complete upload after all chunks
uploader.on('uploadSuccess', async (file) => {
  await fetch(`/api/uploads/${file.sessionId}/complete`, {
    method: 'POST',
    headers: {
      'X-User-Id': 'user123'
    }
  });
});
```

## Upload Workflow

1. **Initialize Session**
   - Client sends file metadata to `/api/uploads/init`
   - Server creates session and returns `sessionId`
   - Session stored in memory with 1-hour expiration

2. **Upload Chunks**
   - Client splits file into chunks
   - Each chunk uploaded to `/api/uploads/:sessionId/chunk`
   - Chunks can be uploaded in any order
   - Concurrent uploads supported
   - Server tracks completion

3. **Complete Upload**
   - Client calls `/api/uploads/:sessionId/complete`
   - Server merges all chunks
   - Verifies checksum (if provided)
   - Saves final file
   - Cleans up temporary chunks

4. **Error Recovery**
   - Check status: `GET /api/uploads/:sessionId/status`
   - Resume by uploading missing chunks
   - Cancel: `DELETE /api/uploads/:sessionId`

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test tests/unit/fileUtils.test.js
```

### Test Coverage

- Unit tests for utilities and models
- Integration tests for complete workflows
- Upload session management
- File operations
- Security (path traversal, user isolation)
- Error handling

## Security Considerations

### Current Implementation
- Simple header-based authentication (X-User-Id)
- Per-user storage isolation
- Path traversal prevention
- File type validation
- Size limit enforcement

### Production Recommendations
1. Implement JWT or OAuth authentication
2. Add rate limiting (e.g., express-rate-limit)
3. Enable HTTPS/TLS
4. Add virus scanning for uploads
5. Implement file encryption at rest
6. Add audit logging
7. Set up monitoring and alerts
8. Configure CORS properly
9. Add input sanitization
10. Implement backup strategy

## Performance Optimization

- **Streaming**: All downloads use streams for memory efficiency
- **Chunking**: Large files split into manageable chunks
- **Concurrent Uploads**: Multiple chunks can upload simultaneously
- **Buffer Size**: Optimized 64KB read buffer
- **Cleanup**: Automatic removal of expired sessions

## Error Handling

All errors return standardized JSON responses:

```json
{
  "success": false,
  "message": "Error description"
}
```

HTTP status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request (validation error)
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `409`: Conflict
- `500`: Internal Server Error

## API Endpoints Summary

### Uploads
- `POST /api/uploads/init` - Initialize upload session
- `POST /api/uploads/:sessionId/chunk` - Upload chunk
- `POST /api/uploads/:sessionId/complete` - Complete upload
- `GET /api/uploads/:sessionId/status` - Get upload status
- `DELETE /api/uploads/:sessionId` - Cancel upload

### Files & Folders
- `GET /api/files/list` - List files/folders
- `POST /api/files/folders` - Create folder
- `PUT /api/files/rename` - Rename item
- `DELETE /api/files/folders` - Delete folder
- `DELETE /api/files/files` - Delete file
- `POST /api/files/move` - Move item
- `GET /api/files/download` - Download file

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Run tests: `npm test`
6. Submit a pull request

## License

MIT

## Support

For issues and questions, please open a GitHub issue.
