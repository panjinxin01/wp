# File Sharing Backend Implementation

## Overview

This document describes the complete implementation of the file sharing backend system for the monorepo project. The implementation provides comprehensive file sharing capabilities with multiple access levels, expiry enforcement, analytics tracking, and password protection.

## Architecture

The backend follows a layered architecture pattern:

```
Routes Layer (Express Router)
       ↓
Controllers Layer (Request/Response Handling)
       ↓
Services Layer (Business Logic)
       ↓
Models Layer (Database Access)
       ↓
Database (MySQL)
```

### Layers

#### 1. Routes (`src/routes/shares.js`)

- Defines API endpoints
- Maps routes to controller methods
- Applies middleware for authentication

#### 2. Controllers (`src/controllers/ShareController.js`)

- Handles HTTP requests and responses
- Validates input parameters
- Manages authentication checks
- Delegates business logic to services

#### 3. Services (`src/services/ShareService.js`)

- Implements core business logic
- Handles share creation, access validation, and updates
- Manages token generation and password hashing
- Provides data sanitization

#### 4. Models (`src/models/FileShare.js`)

- Database access layer
- SQL query execution
- Connection pooling management
- Data persistence

#### 5. Middleware (`src/middleware/auth.js`)

- JWT authentication
- Optional authentication for public endpoints
- Token generation helpers

#### 6. Database (`src/db.js`)

- MySQL connection pool management
- Database initialization

## Database Schema

### Users Table

```sql
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)
```

### Files Table

```sql
CREATE TABLE files (
  id INT PRIMARY KEY AUTO_INCREMENT,
  owner_id INT NOT NULL,
  filename VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  file_size BIGINT,
  mime_type VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  KEY idx_owner (owner_id)
)
```

### File Shares Table

```sql
CREATE TABLE file_shares (
  id INT PRIMARY KEY AUTO_INCREMENT,
  token VARCHAR(255) UNIQUE NOT NULL,
  file_id INT NOT NULL,
  owner_id INT NOT NULL,
  access_level ENUM('public', 'private', 'password') DEFAULT 'private',
  password_hash VARCHAR(255),
  expiry_date DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  hit_count INT DEFAULT 0,
  last_accessed DATETIME,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  KEY idx_token (token),
  KEY idx_owner (owner_id),
  KEY idx_file (file_id)
)
```

## Key Features

### 1. Share Token Generation

- Generates unique, URL-safe tokens using UUID v4
- Default length: 32 characters (configurable)
- Ensures uniqueness at database level with UNIQUE constraint

### 2. Access Levels

#### Public (`public`)

- Accessible to anyone with the token
- No authentication required
- No password needed
- Analytics tracked for all accesses

#### Private (`private`)

- Only accessible to the share owner
- Used for internal organization
- Not accessible via public endpoints

#### Password-Protected (`password`)

- Accessible with token AND correct password
- Passwords hashed using bcrypt (configurable rounds)
- Password hint never shown to users
- Access attempts with wrong password rejected

### 3. Expiry Management

- Configurable expiry duration (default: 7 days)
- Expiry checked on every access
- Expired shares return error immediately
- Non-expiring shares supported (expiryDays: 0)

### 4. Analytics Tracking

- Hit count: Incremented on each access
- Last accessed: Updated on each successful access
- Stats accessible to owner or public shares only
- Provides insights into share usage patterns

### 5. Security Features

- Passwords hashed with bcrypt (configurable rounds, default: 10)
- Passwords never stored in plain text
- Passwords never returned in API responses
- JWT authentication for protected endpoints
- Optional authentication for public endpoints

## API Endpoints

### Authenticated Endpoints (Require JWT Token)

#### Create Share

```
POST /api/shares
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "fileId": 1,
  "accessLevel": "public|private|password",
  "password": "optional-password",
  "expiryDays": 7
}

Response: 201 Created
{
  "id": 1,
  "token": "abc123...",
  "fileId": 1,
  "filename": "document.pdf",
  "accessLevel": "public",
  "expiryDate": "2024-01-15T00:00:00.000Z",
  "hitCount": 0,
  "isExpired": false
}
```

#### List Shares

```
GET /api/shares
Authorization: Bearer <jwt-token>

Response: 200 OK
[
  {
    "id": 1,
    "token": "abc123...",
    "fileId": 1,
    "filename": "document.pdf",
    "accessLevel": "public",
    "hitCount": 5,
    "lastAccessed": "2024-01-08T15:30:00.000Z"
  }
]
```

#### Update Share

```
PUT /api/shares/{id}
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "accessLevel": "password",
  "password": "new-password",
  "expiryDays": 14
}

Response: 200 OK
{
  "id": 1,
  "token": "abc123...",
  "accessLevel": "password",
  "passwordRequired": true,
  "expiryDate": "2024-01-22T00:00:00.000Z"
}
```

#### Revoke Share

```
DELETE /api/shares/{id}
Authorization: Bearer <jwt-token>

Response: 204 No Content
```

### Public Endpoints (No Authentication Required)

#### Resolve Share Token

```
GET /api/public/shares/{token}?password=optional-password

Response: 200 OK
{
  "id": 1,
  "token": "abc123...",
  "fileId": 1,
  "filename": "document.pdf",
  "accessLevel": "public",
  "hitCount": 5,
  "lastAccessed": "2024-01-08T15:30:00.000Z"
}

(For password-protected shares without correct password):
{
  "id": 1,
  "token": "abc123...",
  "filename": "document.pdf",
  "accessLevel": "password",
  "passwordRequired": true
}
```

#### Download Share

```
GET /api/public/shares/{token}/download?password=optional-password

Response: 200 OK
{
  "message": "File download initiated",
  "token": "abc123...",
  "filename": "document.pdf",
  "fileId": 1
}
```

#### Get Share Statistics (Optional Auth)

```
GET /api/shares/{token}/stats
Authorization: Bearer <jwt-token> (optional for public shares)

Response: 200 OK
{
  "token": "abc123...",
  "hitCount": 42,
  "lastAccessed": "2024-01-08T15:30:00.000Z",
  "createdAt": "2024-01-08T12:00:00.000Z"
}
```

## Error Handling

### 400 Bad Request

- Missing required fields
- Invalid access level
- File not found

### 401 Unauthorized

- Missing authentication token
- Invalid token
- Token expired

### 403 Forbidden

- Access denied (wrong password)
- Private share access attempt
- Owner-only operations

### 404 Not Found

- Share not found
- File not found
- Token doesn't exist

### 500 Internal Server Error

- Database connection issues
- Unexpected errors

## Configuration

Environment variables (`.env`):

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

# CORS
CORS_ORIGIN=http://localhost:5173
```

## Dependencies

### Production

- `express`: Web framework
- `cors`: Cross-origin support
- `dotenv`: Environment configuration
- `mysql2`: MySQL driver with promises
- `jsonwebtoken`: JWT handling
- `bcrypt`: Password hashing
- `uuid`: Unique token generation

### Development

- `eslint`: Code linting
- `prettier`: Code formatting
- `jest`: Testing framework

## Testing

Unit and integration tests are provided:

```bash
# Run all tests
npm run test

# Run with coverage
npm run test -- --coverage

# Watch mode
npm run test -- --watch
```

Test files:

- `tests/ShareService.test.js` - Service logic tests
- `tests/ShareController.test.js` - Controller tests

### Test Coverage

Tests cover:

- Token generation uniqueness
- Data sanitization (password removal)
- Expiry validation
- Password hashing and verification
- Access level validation
- API error responses
- Authentication requirements

## Security Considerations

### Password Security

- Bcrypt hashing with configurable rounds
- Passwords never logged or returned
- Password comparison using constant-time comparison

### Token Security

- Generated using cryptographically secure UUID v4
- Unique constraint at database level
- 32-character length by default

### Authentication

- JWT tokens with configurable secret
- Token expiration (24 hours default)
- Optional auth for public endpoints

### Data Protection

- SQL injection prevention via parameterized queries
- CORS configured for frontend domain
- Error messages don't leak sensitive information

### Access Control

- Three-tier access levels
- Owner verification for modifications
- Expiry enforcement on all accesses

## Performance Optimization

### Database Indexes

- Token lookup: `idx_token` on `file_shares.token`
- Owner listing: `idx_owner` on `file_shares.owner_id`
- File reference: `idx_file` on `file_shares.file_id`

### Connection Pooling

- Configured pool with 10 connections
- Connection reuse for performance
- Proper connection cleanup

### Query Optimization

- JOIN for file metadata in list queries
- Selective field selection where appropriate

## Maintenance

### Database Migration

- Automatic migrations on startup
- Migration system supports version control
- Up/down methods for rollback capability

### Monitoring

- Console logging for initialization
- Error logging with stack traces
- Environment-specific error messages

## Future Enhancements

1. **File Upload/Download**: Implement actual file streaming
2. **Audit Logging**: Track all share operations
3. **Batch Operations**: Create multiple shares at once
4. **Nested Shares**: Support folder sharing with permissions
5. **Notification System**: Notify owners of share access
6. **Analytics Dashboard**: Advanced analytics and reporting
7. **Share Permissions**: Granular permission control
8. **Rate Limiting**: Prevent abuse of download endpoints
9. **Virus Scanning**: Scan uploaded files
10. **Encryption**: End-to-end encryption for shares

## Deployment Checklist

- [ ] Update `.env` with production database credentials
- [ ] Set secure `JWT_SECRET` value
- [ ] Configure `CORS_ORIGIN` for production frontend
- [ ] Set `NODE_ENV=production`
- [ ] Configure MySQL with appropriate backup strategy
- [ ] Set up database monitoring and alerts
- [ ] Configure file storage with appropriate permissions
- [ ] Set up SSL/TLS certificate
- [ ] Configure rate limiting reverse proxy
- [ ] Set up logging and monitoring
- [ ] Test all API endpoints in production
- [ ] Configure automated backups

## Support

For questions or issues with the sharing backend implementation, refer to:

1. Backend README.md for API documentation
2. Database schema comments for field details
3. Source code comments for implementation details
4. Test files for usage examples
