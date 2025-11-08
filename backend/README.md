# Backend API

Express.js REST API backend for the monorepo project with file sharing capabilities.

## Features

- Express server with health check endpoint
- CORS support
- Environment variable management
- Basic error handling
- **File Sharing System**
  - Create, list, update, and revoke file shares
  - Support for public, private, and password-protected shares
  - Share token generation and resolution
  - Expiry date enforcement
  - Analytics tracking (hit count, last accessed)
  - JWT authentication with optional access for public shares
- MySQL database integration
- Comprehensive error handling

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

```bash
npm install
```

### Environment Setup

Copy `.env.example` to `.env` and configure your settings:

```bash
cp .env.example .env
```

### Development

```bash
npm run dev
```

Server will start on `http://localhost:3000` (or port specified in `.env`)

### Build

```bash
npm run build
```

### Linting

```bash
npm run lint
```

### Testing

```bash
npm run test
```

## Database Setup

### Prerequisites

- MySQL server running
- Database connection configured in `.env`

### Automatic Migration

The application automatically runs migrations on startup. The first migration creates the following tables:

- **users** - User accounts
- **files** - Uploaded files
- **file_shares** - File shares with access control

## API Endpoints

### Health & Info

- `GET /api` - Welcome endpoint
- `GET /api/health` - Health check

### Share Management (Authenticated)

These endpoints require JWT authentication via `Authorization: Bearer <token>` header.

#### Create a Share

```http
POST /api/shares
Content-Type: application/json
Authorization: Bearer <your-jwt-token>

{
  "fileId": 1,
  "accessLevel": "public|private|password",
  "password": "optional-password",
  "expiryDays": 7
}
```

**Response (201 Created):**

```json
{
  "id": 1,
  "token": "abc123def456...",
  "fileId": 1,
  "filename": "document.pdf",
  "accessLevel": "public",
  "expiryDate": "2024-01-15T00:00:00.000Z",
  "createdAt": "2024-01-08T12:00:00.000Z",
  "updatedAt": "2024-01-08T12:00:00.000Z",
  "hitCount": 0,
  "lastAccessed": null,
  "isExpired": false
}
```

#### List Shares

```http
GET /api/shares
Authorization: Bearer <your-jwt-token>
```

**Response (200 OK):**

```json
[
  {
    "id": 1,
    "token": "abc123def456...",
    "fileId": 1,
    "filename": "document.pdf",
    "accessLevel": "public",
    "hitCount": 5,
    "lastAccessed": "2024-01-08T15:30:00.000Z",
    "createdAt": "2024-01-08T12:00:00.000Z"
  }
]
```

#### Update a Share

```http
PUT /api/shares/{id}
Content-Type: application/json
Authorization: Bearer <your-jwt-token>

{
  "accessLevel": "password",
  "password": "new-password",
  "expiryDays": 14
}
```

**Response (200 OK):**

```json
{
  "id": 1,
  "token": "abc123def456...",
  "fileId": 1,
  "filename": "document.pdf",
  "accessLevel": "password",
  "passwordRequired": true,
  "expiryDate": "2024-01-22T00:00:00.000Z",
  "updatedAt": "2024-01-08T13:00:00.000Z"
}
```

#### Revoke a Share

```http
DELETE /api/shares/{id}
Authorization: Bearer <your-jwt-token>
```

**Response (204 No Content)**

### Public Share Access (No Authentication)

#### Resolve a Share Token

```http
GET /api/public/shares/{token}?password=optional-password
```

**For public shares:**

```json
{
  "id": 1,
  "token": "abc123def456...",
  "fileId": 1,
  "filename": "document.pdf",
  "accessLevel": "public",
  "hitCount": 5,
  "lastAccessed": "2024-01-08T15:30:00.000Z",
  "createdAt": "2024-01-08T12:00:00.000Z"
}
```

**For password-protected shares (without correct password):**

```json
{
  "id": 1,
  "token": "abc123def456...",
  "filename": "document.pdf",
  "accessLevel": "password",
  "passwordRequired": true
}
```

#### Download a Share

```http
GET /api/public/shares/{token}/download?password=optional-password
```

**Response (200 OK):**

```json
{
  "message": "File download initiated",
  "token": "abc123def456...",
  "filename": "document.pdf",
  "fileId": 1
}
```

### Share Statistics

```http
GET /api/shares/{token}/stats
Authorization: Bearer <your-jwt-token> (optional for public shares)
```

**Response (200 OK):**

```json
{
  "token": "abc123def456...",
  "hitCount": 42,
  "lastAccessed": "2024-01-08T15:30:00.000Z",
  "createdAt": "2024-01-08T12:00:00.000Z"
}
```

## Access Levels

### Public (`public`)

- Accessible to anyone with the token
- No password required
- Views and downloads are anonymous

### Private (`private`)

- Only accessible to the share owner
- Cannot be shared with public link
- Used for internal organization

### Password-Protected (`password`)

- Accessible to anyone with the token AND correct password
- Password is hashed with bcrypt
- Must provide password in query string to access

## Error Responses

### 400 Bad Request

```json
{
  "error": "Validation error message"
}
```

### 401 Unauthorized

```json
{
  "error": "Authentication required"
}
```

### 403 Forbidden

```json
{
  "error": "Access denied"
}
```

### 404 Not Found

```json
{
  "error": "Share not found"
}
```

### 500 Internal Server Error

```json
{
  "error": "Internal Server Error"
}
```

## Environment Variables

Required environment variables in `.env`:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=monorepo

# JWT
JWT_SECRET=your-secret-key

# Sharing
SHARE_TOKEN_LENGTH=32
SHARE_DEFAULT_EXPIRY_DAYS=7

# Security
BCRYPT_ROUNDS=10

# Storage
STORAGE_PATH=./storage
UPLOAD_DIR=./storage/uploads

# CORS
CORS_ORIGIN=http://localhost:5173
```

## Project Structure

```
backend/
├── src/
│   ├── index.js                      # Main application entry point
│   ├── db.js                         # Database connection pool
│   ├── middleware/
│   │   └── auth.js                   # JWT authentication middleware
│   ├── models/
│   │   └── FileShare.js              # Database models (FileShare, File)
│   ├── services/
│   │   └── ShareService.js           # Business logic for shares
│   ├── controllers/
│   │   └── ShareController.js        # Route handlers
│   ├── routes/
│   │   └── shares.js                 # Share API routes
│   └── migrations/
│       └── 001_create_tables.js      # Database schema migration
├── dist/                # Built files (generated)
├── tests/               # Test files (CI-ready)
│   ├── ShareService.test.js          # Service unit tests
│   └── ShareController.test.js       # Controller tests
├── jest.config.js       # Jest test configuration
├── .env.example         # Environment variables template
├── package.json         # Project dependencies
└── README.md            # This file
```

## Architecture

The backend follows a layered architecture:

- **Routes** (`routes/`) - Define API endpoints and map to controllers
- **Controllers** (`controllers/`) - Handle HTTP requests/responses
- **Services** (`services/`) - Implement business logic
- **Models** (`models/`) - Database access layer
- **Middleware** (`middleware/`) - Cross-cutting concerns (auth, validation)
- **Migrations** (`migrations/`) - Database schema versioning

## Implementation Details

### Share Token Generation

- Tokens are generated using UUID v4
- Tokens are 32 characters by default (configurable)
- Tokens are unique and URL-safe

### Password Hashing

- Passwords are hashed using bcrypt with configurable rounds (default: 10)
- Passwords are never stored in plain text
- Passwords are never returned in API responses

### Expiry Enforcement

- Share expiry date is checked on every access
- Expired shares cannot be accessed
- Default expiry is 7 days (configurable)
- Setting expiryDays to 0 creates a share that never expires

### Analytics Tracking

- Each share tracks:
  - `hit_count` - Number of times the share has been accessed
  - `last_accessed` - Timestamp of the most recent access
- Analytics are updated whenever a share is accessed
- Stats are accessible to the owner or public shares only

### Access Control

- **Public shares**: Accessible to anyone with the token
- **Private shares**: Accessible only to the owner
- **Password-protected shares**: Accessible with the token and correct password

## Testing

The backend includes comprehensive tests using Jest:

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test -- --watch

# Generate coverage report
npm run test -- --coverage
```

Tests cover:

- Share token generation
- Data sanitization
- Password hashing and verification
- Access control
- API error handling
