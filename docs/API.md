# File Management API Documentation

## Overview

This API provides comprehensive file and folder management capabilities with support for multipart/resumable uploads compatible with WebUploader.js.

## Authentication

All API endpoints require authentication via the `X-User-Id` header:

```
X-User-Id: your-user-id
```

User storage is isolated per user ID, ensuring data privacy and security.

## Base URL

```
http://localhost:3000/api
```

## Endpoints

### Upload Management

#### Initialize Upload Session

Create a new upload session for multipart/chunked file upload.

**Endpoint:** `POST /uploads/init`

**Request Body:**
```json
{
  "fileName": "document.pdf",
  "fileSize": 10485760,
  "totalChunks": 10,
  "checksum": "abc123def456",
  "mimeType": "application/pdf",
  "targetPath": "documents/work"
}
```

**Parameters:**
- `fileName` (required): Name of the file to upload
- `fileSize` (required): Total size of the file in bytes
- `totalChunks` (required): Number of chunks the file will be split into
- `checksum` (optional): MD5/SHA256 checksum for verification
- `mimeType` (required): MIME type of the file
- `targetPath` (optional): Target directory path relative to user storage root

**Response:** `201 Created`
```json
{
  "success": true,
  "message": "Upload session initialized",
  "data": {
    "sessionId": "550e8400-e29b-41d4-a716-446655440000",
    "userId": "user123",
    "fileName": "document.pdf",
    "fileSize": 10485760,
    "totalChunks": 10,
    "mimeType": "application/pdf",
    "targetPath": "/storage/users/user123/documents/work",
    "createdAt": "2025-01-15T10:30:00.000Z",
    "expiresAt": "2025-01-15T11:30:00.000Z",
    "status": "pending",
    "progress": {
      "completed": 0,
      "total": 10,
      "percentage": "0.00"
    },
    "completedChunks": []
  }
}
```

**State:** Session is created in `pending` state with 1-hour expiration.

---

#### Upload Chunk

Upload a single chunk of the file.

**Endpoint:** `POST /uploads/:sessionId/chunk`

**Content-Type:** `multipart/form-data`

**Form Fields:**
- `chunkIndex` (required): Zero-based index of the chunk (0 to totalChunks-1)
- `chunk` (required): Binary chunk data as file upload

**Example using curl:**
```bash
curl -X POST http://localhost:3000/api/uploads/:sessionId/chunk \
  -H "X-User-Id: user123" \
  -F "chunkIndex=0" \
  -F "chunk=@chunk-0.bin"
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Chunk uploaded successfully",
  "progress": {
    "completed": 1,
    "total": 10,
    "percentage": "10.00"
  }
}
```

**Response (if chunk already exists):**
```json
{
  "success": true,
  "message": "Chunk already uploaded",
  "alreadyExists": true
}
```

**State Transition:** Session moves from `pending` to `uploading` on first chunk.

**Notes:**
- Chunks can be uploaded in any order
- Duplicate chunks are safely ignored
- Maximum chunk size: 10MB (configurable)
- Concurrent chunk uploads are supported

---

#### Get Upload Status

Check the status of an upload session.

**Endpoint:** `GET /uploads/:sessionId/status`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "sessionId": "550e8400-e29b-41d4-a716-446655440000",
    "userId": "user123",
    "fileName": "document.pdf",
    "fileSize": 10485760,
    "totalChunks": 10,
    "mimeType": "application/pdf",
    "targetPath": "/storage/users/user123/documents/work",
    "createdAt": "2025-01-15T10:30:00.000Z",
    "expiresAt": "2025-01-15T11:30:00.000Z",
    "status": "uploading",
    "progress": {
      "completed": 7,
      "total": 10,
      "percentage": "70.00"
    },
    "completedChunks": [0, 1, 2, 3, 4, 5, 6]
  }
}
```

**Status Values:**
- `pending`: Session created, no chunks uploaded yet
- `uploading`: Some chunks uploaded
- `merging`: All chunks received, merging in progress
- `completed`: Upload completed successfully
- `failed`: Upload failed

---

#### Complete Upload

Finalize the upload by merging all chunks into the final file.

**Endpoint:** `POST /uploads/:sessionId/complete`

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "File uploaded successfully",
  "filePath": "documents/work/document.pdf",
  "fileName": "document.pdf",
  "fileSize": 10485760
}
```

**Error Response (incomplete):** `500 Internal Server Error`
```json
{
  "success": false,
  "message": "Upload incomplete. 7/10 chunks received"
}
```

**Error Response (checksum mismatch):** `500 Internal Server Error`
```json
{
  "success": false,
  "message": "Checksum verification failed"
}
```

**State Transition:** 
1. Session moves to `merging` state
2. Chunks are merged into final file
3. Checksum is verified (if provided)
4. Session moves to `completed` state
5. Temporary chunks are cleaned up

---

#### Cancel Upload

Cancel an upload session and clean up temporary files.

**Endpoint:** `DELETE /uploads/:sessionId`

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Upload cancelled successfully"
}
```

---

### File and Folder Management

#### List Files and Folders

List contents of a directory.

**Endpoint:** `GET /files/list`

**Query Parameters:**
- `path` (optional): Directory path to list (default: root)
- `includeHidden` (optional): Include hidden files (default: false)

**Example:**
```
GET /files/list?path=documents&includeHidden=false
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "path": "documents",
    "items": [
      {
        "name": "work",
        "path": "work",
        "type": "directory",
        "size": 4096,
        "created": "2025-01-15T10:00:00.000Z",
        "modified": "2025-01-15T10:30:00.000Z"
      },
      {
        "name": "report.pdf",
        "path": "report.pdf",
        "type": "file",
        "size": 1048576,
        "created": "2025-01-15T09:00:00.000Z",
        "modified": "2025-01-15T09:15:00.000Z"
      }
    ]
  }
}
```

**Notes:**
- Directories are listed before files
- Items are sorted alphabetically within their type

---

#### Create Folder

Create a new folder.

**Endpoint:** `POST /files/folders`

**Request Body:**
```json
{
  "path": "documents",
  "name": "new-folder"
}
```

**Parameters:**
- `path` (required): Parent directory path
- `name` (required): Name of the new folder (max 255 chars, no special characters)

**Response:** `201 Created`
```json
{
  "success": true,
  "message": "Folder created successfully",
  "path": "documents/new-folder"
}
```

**Validation:**
- Folder name cannot contain: `/`, `\`, `:`, `*`, `?`, `"`, `<`, `>`, `|`
- Folder name length: 1-255 characters

---

#### Rename Item

Rename a file or folder.

**Endpoint:** `PUT /files/rename`

**Request Body:**
```json
{
  "path": "documents/old-name",
  "newName": "new-name"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Item renamed successfully",
  "oldPath": "documents/old-name",
  "newPath": "documents/new-name"
}
```

---

#### Delete Folder

Delete a folder and all its contents.

**Endpoint:** `DELETE /files/folders`

**Request Body:**
```json
{
  "path": "documents/old-folder"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Folder deleted successfully",
  "path": "documents/old-folder"
}
```

**Notes:**
- Recursively deletes all contents
- Cannot delete user root directory

---

#### Delete File

Delete a file.

**Endpoint:** `DELETE /files/files`

**Request Body:**
```json
{
  "path": "documents/report.pdf"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "File deleted successfully",
  "path": "documents/report.pdf"
}
```

---

#### Move Item

Move a file or folder to a different location.

**Endpoint:** `POST /files/move`

**Request Body:**
```json
{
  "sourcePath": "documents/report.pdf",
  "destinationPath": "archive/2025/report.pdf"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Item moved successfully",
  "sourcePath": "documents/report.pdf",
  "destinationPath": "archive/2025/report.pdf"
}
```

**Notes:**
- Destination directory is created if it doesn't exist
- Cannot move a folder into itself
- Cannot overwrite existing files

---

#### Download File

Download a file with streaming support.

**Endpoint:** `GET /files/download`

**Query Parameters:**
- `path` (required): File path to download

**Example:**
```
GET /files/download?path=documents/report.pdf
```

**Response:** `200 OK`

**Headers:**
- `Content-Type`: MIME type of the file
- `Content-Length`: File size in bytes
- `Content-Disposition`: `attachment; filename="report.pdf"`
- `Cache-Control`: `no-cache`

**Body:** Binary file stream

**Notes:**
- Supports streaming for large files
- Proper MIME type detection
- Optimized for concurrent downloads

---

## WebUploader.js Integration

### Configuration Example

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

uploader.on('uploadBeforeSend', async (block, data, headers) => {
  if (block.chunks === undefined) return;
  
  if (block.chunk === 0) {
    const session = await initializeUpload({
      fileName: block.file.name,
      fileSize: block.file.size,
      totalChunks: block.chunks,
      mimeType: block.file.type
    });
    block.file.sessionId = session.sessionId;
  }
  
  data.sessionId = block.file.sessionId;
  data.chunkIndex = block.chunk;
});

uploader.on('uploadSuccess', async (file) => {
  await completeUpload(file.sessionId);
});
```

### Upload Workflow

1. **Initialize Session:**
   - Client calls `POST /uploads/init` with file metadata
   - Server returns `sessionId`

2. **Upload Chunks:**
   - Client splits file into chunks
   - Each chunk is uploaded to `POST /uploads/:sessionId/chunk`
   - Chunks can be uploaded in parallel
   - Server tracks progress

3. **Complete Upload:**
   - Client calls `POST /uploads/:sessionId/complete`
   - Server merges chunks and verifies checksum
   - File becomes available

4. **Error Handling:**
   - Check upload status: `GET /uploads/:sessionId/status`
   - Retry failed chunks
   - Cancel if needed: `DELETE /uploads/:sessionId`

### State Diagram

```
[Initialize] → pending
    ↓
[Upload Chunks] → uploading
    ↓
[Complete] → merging → completed
    ↓
[Available]

[Any State] → [Cancel] → [Cleaned Up]
[Expired] → [Cleaned Up]
```

---

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "errors": [
    {
      "field": "fileName",
      "message": "File name is required"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication required. Provide X-User-Id header."
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Invalid path: path traversal detected"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "File or directory not found"
}
```

### 409 Conflict
```json
{
  "success": false,
  "message": "File or directory already exists"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error"
}
```

---

## Configuration

### Environment Variables

```bash
# Server
PORT=3000
NODE_ENV=development

# Storage
STORAGE_ROOT=./storage
MAX_FILE_SIZE=5368709120        # 5GB
MAX_CHUNK_SIZE=10485760         # 10MB

# Allowed MIME types (comma-separated, * for all)
ALLOWED_FILE_TYPES=image/jpeg,image/png,application/pdf,text/plain

# Upload sessions
UPLOAD_SESSION_TIMEOUT=3600000  # 1 hour in ms
CLEANUP_INTERVAL=300000         # 5 minutes in ms
```

### Storage Structure

```
storage/
├── users/
│   ├── user1/
│   │   ├── documents/
│   │   ├── images/
│   │   └── ...
│   ├── user2/
│   │   └── ...
└── temp/
    └── chunks/
        ├── session-id-1/
        │   ├── chunk-0
        │   ├── chunk-1
        │   └── ...
        └── session-id-2/
            └── ...
```

---

## Security Features

1. **User Isolation:** Each user has a separate storage directory
2. **Path Traversal Prevention:** All paths are validated and sanitized
3. **Authentication Required:** All endpoints require X-User-Id header
4. **File Type Validation:** Only allowed MIME types can be uploaded
5. **Size Limits:** Configurable maximum file and chunk sizes
6. **Checksum Verification:** Optional integrity checks
7. **Session Expiration:** Automatic cleanup of expired uploads
8. **Concurrent Upload Safety:** Thread-safe chunk handling

---

## Rate Limits & Performance

- **Concurrent Uploads:** Supported (per user and per session)
- **Chunk Upload:** Up to 10MB per chunk
- **Download Streaming:** 64KB buffer chunks for optimal performance
- **Session Cleanup:** Runs every 5 minutes (configurable)
- **Session Timeout:** 1 hour (configurable)

---

## Examples

See the integration tests for complete examples:
- `tests/integration/upload.test.js`
- `tests/integration/file.test.js`

For production deployment, ensure:
- Proper authentication middleware
- HTTPS enabled
- Rate limiting configured
- Storage mounted on persistent volume
- Backup strategy implemented
