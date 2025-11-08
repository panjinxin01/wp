# File Storage Backend - MySQL Integration

A robust backend service with MySQL database integration for managing users, folders, files, and resumable uploads.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Entity-Relationship Diagram (ERD)](#entity-relationship-diagram-erd)
- [Database Schema](#database-schema)
- [Setup and Installation](#setup-and-installation)
- [Database Configuration](#database-configuration)
- [Migration Workflow](#migration-workflow)
- [Seeding Data](#seeding-data)
- [Connection Pooling](#connection-pooling)
- [Best Practices](#best-practices)

## Overview

This backend implements a comprehensive file storage system with:

- **User Management**: User authentication and profile information
- **Hierarchical Folder Structure**: Nested folders with parent-child relationships
- **File Management**: Complete file metadata, checksums, and storage tracking
- **Resumable Uploads**: Chunked upload support with session management
- **Storage Quota**: Per-user storage limits and usage tracking

## Architecture

The application uses:

- **TypeORM**: Modern ORM for TypeScript with excellent MySQL support
- **MySQL 8.0+**: Relational database with full ACID compliance
- **Connection Pooling**: Optimized database connection management
- **Migration System**: Version-controlled database schema changes

## Entity-Relationship Diagram (ERD)

```
┌─────────────────────┐
│       USERS         │
├─────────────────────┤
│ PK id (uuid)        │
│    email (unique)   │
│    username (unique)│
│    passwordHash     │
│    firstName        │
│    lastName         │
│    avatarUrl        │
│    storageUsed      │
│    storageQuota     │
│    isActive         │
│    lastLoginAt      │
│    createdAt        │
│    updatedAt        │
└─────────────────────┘
         │ 1
         │
         ├────────────┐
         │            │
         │ *          │ *
         ▼            ▼
┌─────────────────────┐    ┌──────────────────────┐
│      FOLDERS        │    │   UPLOAD_SESSIONS    │
├─────────────────────┤    ├──────────────────────┤
│ PK id (uuid)        │    │ PK id (uuid)         │
│ FK ownerId          │────┤ FK userId            │
│ FK parentId (self)  │◄─┐ │ FK fileId            │
│    name             │  │ │    fileName          │
│    description      │  │ │    totalSize         │
│    path             │  │ │    uploadedSize      │
│    depth            │  │ │    totalChunks       │
│    createdAt        │  │ │    uploadedChunks    │
│    updatedAt        │  │ │    chunkSize         │
└─────────────────────┘  │ │    status            │
         │ 1             │ │    expectedChecksum  │
         │               │ │    expiresAt         │
         │ *             │ │    completedAt       │
         ▼               │ │    createdAt         │
┌─────────────────────┐  │ │    updatedAt         │
│       FILES         │  │ └──────────────────────┘
├─────────────────────┤  │          │ 1
│ PK id (uuid)        │  │          │
│ FK ownerId          │──┘          │ *
│ FK folderId         │─────────────┤
│    name             │             ▼
│    originalName     │    ┌──────────────────────┐
│    mimeType         │    │    FILE_CHUNKS       │
│    size             │◄───├──────────────────────┤
│    checksum         │  * │ PK id (uuid)         │
│    checksumAlgorithm│    │ FK uploadSessionId   │
│    storagePath      │    │ FK fileId            │
│    status           │    │    chunkIndex        │
│    version          │    │    size              │
│    description      │    │    offset            │
│    metadata (json)  │    │    checksum          │
│    createdAt        │    │    storagePath       │
│    updatedAt        │    │    status            │
│    lastAccessedAt   │    │    retryCount        │
└─────────────────────┘    │    uploadedAt        │
                           │    createdAt         │
                           │    updatedAt         │
                           └──────────────────────┘
```

### Relationships

1. **Users → Folders** (1:N): One user can own many folders
2. **Users → Files** (1:N): One user can own many files
3. **Users → Upload Sessions** (1:N): One user can have many upload sessions
4. **Folders → Folders** (Self-referencing 1:N): Hierarchical folder structure
5. **Folders → Files** (1:N): One folder can contain many files
6. **Files → Upload Sessions** (1:N): One file can have multiple upload sessions (versions/retries)
7. **Upload Sessions → File Chunks** (1:N): One session manages multiple chunks
8. **Files → File Chunks** (1:N): One file is composed of multiple chunks

## Database Schema

### Users Table

Stores user credentials and profile information.

**Columns:**
- `id` (UUID, PK): Unique user identifier
- `email` (VARCHAR, UNIQUE): User email address
- `username` (VARCHAR, UNIQUE): Unique username
- `passwordHash` (VARCHAR): Hashed password
- `firstName`, `lastName` (VARCHAR, NULLABLE): User name
- `avatarUrl` (VARCHAR, NULLABLE): Profile picture URL
- `storageUsed` (BIGINT): Current storage usage in bytes
- `storageQuota` (BIGINT): Maximum allowed storage in bytes
- `isActive` (BOOLEAN): Account status
- `lastLoginAt` (TIMESTAMP, NULLABLE): Last login timestamp
- `createdAt`, `updatedAt` (DATETIME): Audit timestamps

**Indexes:**
- `idx_user_email` on `email` (for login lookups)
- `idx_user_username` on `username` (for profile lookups)

### Folders Table

Implements hierarchical folder structure using adjacency list pattern.

**Columns:**
- `id` (UUID, PK): Unique folder identifier
- `name` (VARCHAR): Folder name
- `parentId` (UUID, FK, NULLABLE): Reference to parent folder
- `ownerId` (UUID, FK): Reference to owner user
- `description` (TEXT, NULLABLE): Folder description
- `path` (VARCHAR): Full folder path for quick lookups
- `depth` (INT): Folder depth in hierarchy (0 for root)
- `createdAt`, `updatedAt` (DATETIME): Audit timestamps

**Indexes:**
- `idx_folder_parent` on `parentId` (for hierarchy queries)
- `idx_folder_owner` on `ownerId` (for user folder listings)
- `idx_folder_parent_owner` on `(parentId, ownerId)` (composite for filtered queries)
- `idx_folder_parent_name` on `(parentId, name)` (unique constraint per parent)

**Foreign Keys:**
- `parentId` → `folders(id)` CASCADE DELETE
- `ownerId` → `users(id)` CASCADE DELETE

### Files Table

Stores file metadata, checksums, and storage information.

**Columns:**
- `id` (UUID, PK): Unique file identifier
- `name` (VARCHAR): File name
- `originalName` (VARCHAR, NULLABLE): Original uploaded filename
- `mimeType` (VARCHAR, NULLABLE): MIME type
- `size` (BIGINT): File size in bytes
- `checksum` (VARCHAR): File integrity checksum
- `checksumAlgorithm` (VARCHAR): Algorithm used (default: sha256)
- `storagePath` (VARCHAR): Physical storage location
- `folderId` (UUID, FK, NULLABLE): Parent folder reference
- `ownerId` (UUID, FK): Owner user reference
- `status` (ENUM): Upload status (uploading, completed, failed)
- `version` (INT): File version number
- `description` (TEXT, NULLABLE): File description
- `metadata` (JSON, NULLABLE): Additional metadata
- `createdAt`, `updatedAt` (DATETIME): Audit timestamps
- `lastAccessedAt` (TIMESTAMP, NULLABLE): Last access time

**Indexes:**
- `idx_file_checksum` on `checksum` (for deduplication)
- `idx_file_folder` on `folderId` (for folder listings)
- `idx_file_owner` on `ownerId` (for user file listings)
- `idx_file_status` on `status` (for status filtering)
- `idx_file_folder_name` on `(folderId, name)` (unique per folder)

**Foreign Keys:**
- `folderId` → `folders(id)` CASCADE DELETE
- `ownerId` → `users(id)` CASCADE DELETE

### Upload Sessions Table

Manages resumable upload sessions with progress tracking.

**Columns:**
- `id` (UUID, PK): Unique session identifier
- `userId` (UUID, FK): User performing upload
- `fileId` (UUID, FK, NULLABLE): Reference to file (once created)
- `fileName` (VARCHAR): Target filename
- `totalSize` (BIGINT): Expected total file size
- `uploadedSize` (BIGINT): Current uploaded bytes
- `totalChunks` (INT): Total number of chunks
- `uploadedChunks` (INT): Number of uploaded chunks
- `chunkSize` (INT): Size of each chunk (except last)
- `status` (ENUM): Session status (pending, in_progress, completed, failed, cancelled)
- `expectedChecksum` (VARCHAR, NULLABLE): Expected final checksum
- `checksumAlgorithm` (VARCHAR): Algorithm for checksum
- `expiresAt` (TIMESTAMP, NULLABLE): Session expiration time
- `completedAt` (TIMESTAMP, NULLABLE): Completion timestamp
- `errorMessage` (TEXT, NULLABLE): Error details if failed
- `metadata` (JSON, NULLABLE): Additional session data
- `createdAt`, `updatedAt` (DATETIME): Audit timestamps

**Indexes:**
- `idx_upload_session_user` on `userId` (for user session listings)
- `idx_upload_session_file` on `fileId` (for file session history)
- `idx_upload_session_status` on `status` (for status filtering)

**Foreign Keys:**
- `userId` → `users(id)` CASCADE DELETE
- `fileId` → `files(id)` CASCADE DELETE

### File Chunks Table

Tracks individual chunks in resumable uploads.

**Columns:**
- `id` (UUID, PK): Unique chunk identifier
- `uploadSessionId` (UUID, FK): Parent upload session
- `fileId` (UUID, FK, NULLABLE): Reference to final file
- `chunkIndex` (INT): Chunk sequence number (0-based)
- `size` (BIGINT): Chunk size in bytes
- `offset` (BIGINT): Byte offset in final file
- `checksum` (VARCHAR): Chunk integrity checksum
- `checksumAlgorithm` (VARCHAR): Algorithm used
- `storagePath` (VARCHAR, NULLABLE): Temporary chunk storage
- `status` (ENUM): Chunk status (pending, uploaded, verified, failed)
- `retryCount` (INT): Number of retry attempts
- `uploadedAt` (TIMESTAMP, NULLABLE): Upload timestamp
- `createdAt`, `updatedAt` (DATETIME): Audit timestamps

**Indexes:**
- `idx_chunk_session` on `uploadSessionId` (for session chunk listings)
- `idx_chunk_file` on `fileId` (for file chunk queries)
- `idx_chunk_status` on `status` (for status filtering)
- `idx_chunk_file_index` on `(fileId, chunkIndex)` (composite for chunk lookup)
- `idx_chunk_session_index` on `(uploadSessionId, chunkIndex)` (unique per session)

**Foreign Keys:**
- `uploadSessionId` → `upload_sessions(id)` CASCADE DELETE
- `fileId` → `files(id)` CASCADE DELETE

## Setup and Installation

### Prerequisites

- Node.js 18+ and npm
- MySQL 8.0+
- Git

### Installation Steps

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd <repository-name>
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your MySQL credentials
   ```

4. **Create database:**
   ```bash
   mysql -u root -p
   CREATE DATABASE file_storage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   EXIT;
   ```

5. **Run migrations:**
   ```bash
   npm run migration:run
   ```

6. **Seed database (optional):**
   ```bash
   npm run seed
   ```

### Quick Setup with Script

Alternatively, use the automated setup script:

```bash
bash backend/scripts/setup-db.sh
```

This interactive script will:
- Create the database if it doesn't exist
- Run all migrations
- Optionally seed sample data

## Database Configuration

### Environment Variables

Configure the following in your `.env` file:

```env
# Database Connection
DB_HOST=localhost          # MySQL host
DB_PORT=3306              # MySQL port
DB_USERNAME=root          # Database user
DB_PASSWORD=password      # Database password
DB_DATABASE=file_storage  # Database name

# Connection Pool Settings
DB_POOL_MIN=2            # Minimum connections in pool
DB_POOL_MAX=10           # Maximum connections in pool
DB_POOL_ACQUIRE=30000    # Max time (ms) to acquire connection
DB_POOL_IDLE=10000       # Max idle time (ms) before releasing

# Application
NODE_ENV=development     # Environment (development/production)
```

### Connection Pooling

The application uses connection pooling to optimize database performance:

- **Pool Size**: Configurable via `DB_POOL_MAX` (default: 10)
- **Min Connections**: Kept alive via `DB_POOL_MIN` (default: 2)
- **Acquire Timeout**: Max wait time for connection (default: 30s)
- **Idle Timeout**: Connection release after inactivity (default: 10s)

Benefits:
- Reduced connection overhead
- Better resource utilization
- Improved application performance
- Automatic connection lifecycle management

## Migration Workflow

### Understanding Migrations

Migrations are version-controlled database schema changes that allow:
- Reproducible database setup across environments
- Tracking schema evolution over time
- Safe rollback capabilities
- Team collaboration without conflicts

### Creating a New Migration

1. **Modify entities** in `backend/src/entities/`

2. **Generate migration:**
   ```bash
   npm run typeorm migration:generate backend/src/migrations/MigrationName -- -d backend/src/config/data-source.ts
   ```

3. **Review generated migration** in `backend/src/migrations/`

4. **Run migration:**
   ```bash
   npm run migration:run
   ```

### Running Migrations

Execute all pending migrations:

```bash
npm run migration:run
```

Output:
```
✓ Database connection established successfully
✓ Migration InitialSchema1699441200000 has been executed successfully
```

### Reverting Migrations

Undo the last migration:

```bash
npm run migration:revert
```

This will:
1. Execute the `down()` method of the last migration
2. Remove the migration record from the database
3. Restore the schema to the previous state

### Migration Best Practices

1. **Never modify executed migrations** - Always create new migrations for changes
2. **Test migrations** on development database before production
3. **Backup production data** before running migrations
4. **Use transactions** - All our migrations are wrapped in transactions
5. **Keep migrations small** - One logical change per migration
6. **Document complex migrations** - Add comments for non-obvious changes

### Production Deployment

For production migrations:

```bash
# 1. Backup database
mysqldump -u user -p file_storage > backup_$(date +%Y%m%d_%H%M%S).sql

# 2. Run migrations
NODE_ENV=production npm run migration:run

# 3. Verify application starts correctly
npm start

# 4. If issues occur, restore from backup
mysql -u user -p file_storage < backup_YYYYMMDD_HHMMSS.sql
```

## Seeding Data

### Running Seeds

Seeds provide sample data for local development and testing:

```bash
npm run seed
```

Output:
```
🌱 Starting database seeding...

📝 Seeding users...
✓ Created 3 users

📁 Seeding folders...
✓ Created 5 folders

📄 Seeding files...
✓ Created 3 files

✓ Database seeding completed successfully!
```

### Seed Data Structure

The seed process creates:

**Users:**
- john.doe@example.com (johndoe) - 10GB quota
- jane.smith@example.com (janesmith) - 5GB quota
- admin@example.com (admin) - 50GB quota

**Folders:**
- My Documents (root)
  - Projects
  - Personal
  - Photos
    - 2024

**Files:**
- readme.txt (text file)
- project-plan.pdf (PDF document)
- data.json (JSON file)

### Custom Seed Data

To create custom seed data:

1. Create a new seeder in `backend/src/seeds/`
2. Import and call it in `backend/src/seeds/index.ts`
3. Run `npm run seed`

Example:

```typescript
// backend/src/seeds/customSeeder.ts
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';

export async function seedCustomData() {
  const userRepository = AppDataSource.getRepository(User);
  // Your seed logic here
}
```

## Best Practices

### Database Operations

1. **Use transactions** for multi-step operations
2. **Index frequently queried columns**
3. **Monitor query performance** with logging
4. **Implement soft deletes** for important data (can be added as enhancement)
5. **Regular backups** before schema changes

### Entity Design

1. **UUIDs for primary keys** - Better for distributed systems
2. **Timestamps on all entities** - Audit trail
3. **Indexes on foreign keys** - Faster joins
4. **Composite indexes** for common query patterns
5. **Appropriate data types** - Use BIGINT for file sizes

### File Management

1. **Always verify checksums** before marking uploads complete
2. **Clean up orphaned chunks** regularly
3. **Implement expiration** for old upload sessions
4. **Monitor storage quotas** and prevent overuse
5. **Use transactions** when moving files between folders

### Security

1. **Hash passwords** with bcrypt (not implemented in seeds)
2. **Validate user ownership** before file operations
3. **Sanitize file paths** to prevent directory traversal
4. **Rate limit** upload operations
5. **Implement access controls** based on requirements

## Development Commands

### NPM Scripts

```bash
# Build TypeScript
npm run build

# Start application
npm start

# Development mode
npm run dev

# Run migrations
npm run migration:run

# Revert last migration
npm run migration:revert

# Generate new migration
npm run migration:generate backend/src/migrations/MigrationName

# Seed database
npm run seed
```

### Helper Scripts

Interactive database management tools:

```bash
# Database setup wizard
bash backend/scripts/setup-db.sh

# Database operations menu
bash backend/scripts/db-helper.sh
```

The `db-helper.sh` script provides:
- Database status and statistics
- Table listings and record counts
- Automated backups and restores
- Migration management
- Database reset (with safety confirmations)

## Troubleshooting

### Connection Issues

**Problem:** Cannot connect to MySQL

**Solutions:**
- Verify MySQL is running: `systemctl status mysql`
- Check credentials in `.env`
- Ensure database exists
- Verify user has proper permissions

### Migration Errors

**Problem:** Migration fails to execute

**Solutions:**
- Check migration SQL syntax
- Verify entities match database state
- Review TypeORM logs
- Revert and try again

### Seeding Fails

**Problem:** Seed script fails

**Solutions:**
- Ensure migrations are up to date
- Check for unique constraint violations
- Verify foreign key relationships
- Clear existing data if needed

## Contributing

When contributing database changes:

1. Create a new migration for schema changes
2. Update entity definitions
3. Update this README if needed
4. Test migrations up and down
5. Update seed data if relevant
6. Document complex changes

## License

MIT
