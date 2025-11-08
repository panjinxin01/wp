# Entity-Relationship Diagram (ERD)

## Mermaid Diagram

```mermaid
erDiagram
    USERS ||--o{ FOLDERS : owns
    USERS ||--o{ FILES : owns
    USERS ||--o{ UPLOAD_SESSIONS : creates
    FOLDERS ||--o{ FOLDERS : contains
    FOLDERS ||--o{ FILES : contains
    FILES ||--o{ UPLOAD_SESSIONS : has
    FILES ||--o{ FILE_CHUNKS : composed_of
    UPLOAD_SESSIONS ||--o{ FILE_CHUNKS : manages

    USERS {
        uuid id PK
        varchar email UK
        varchar username UK
        varchar passwordHash
        varchar firstName
        varchar lastName
        varchar avatarUrl
        bigint storageUsed
        bigint storageQuota
        boolean isActive
        timestamp lastLoginAt
        datetime createdAt
        datetime updatedAt
    }

    FOLDERS {
        uuid id PK
        varchar name
        uuid parentId FK
        uuid ownerId FK
        text description
        varchar path
        int depth
        datetime createdAt
        datetime updatedAt
    }

    FILES {
        uuid id PK
        varchar name
        varchar originalName
        varchar mimeType
        bigint size
        varchar checksum
        varchar checksumAlgorithm
        varchar storagePath
        uuid folderId FK
        uuid ownerId FK
        enum status
        int version
        text description
        json metadata
        datetime createdAt
        datetime updatedAt
        timestamp lastAccessedAt
    }

    UPLOAD_SESSIONS {
        uuid id PK
        uuid userId FK
        uuid fileId FK
        varchar fileName
        bigint totalSize
        bigint uploadedSize
        int totalChunks
        int uploadedChunks
        int chunkSize
        enum status
        varchar expectedChecksum
        varchar checksumAlgorithm
        timestamp expiresAt
        timestamp completedAt
        text errorMessage
        json metadata
        datetime createdAt
        datetime updatedAt
    }

    FILE_CHUNKS {
        uuid id PK
        uuid uploadSessionId FK
        uuid fileId FK
        int chunkIndex
        bigint size
        bigint offset
        varchar checksum
        varchar checksumAlgorithm
        varchar storagePath
        enum status
        int retryCount
        timestamp uploadedAt
        datetime createdAt
        datetime updatedAt
    }
```

## Relationship Details

### One-to-Many Relationships

1. **USERS → FOLDERS**
   - A user can own multiple folders
   - Each folder belongs to exactly one user
   - Cascade delete: Deleting a user deletes all their folders

2. **USERS → FILES**
   - A user can own multiple files
   - Each file belongs to exactly one user
   - Cascade delete: Deleting a user deletes all their files

3. **USERS → UPLOAD_SESSIONS**
   - A user can create multiple upload sessions
   - Each session belongs to exactly one user
   - Cascade delete: Deleting a user deletes all their sessions

4. **FOLDERS → FOLDERS** (Self-referencing)
   - A folder can contain multiple child folders
   - Each folder has zero or one parent folder (null for root folders)
   - Cascade delete: Deleting a folder deletes all its children
   - Enables hierarchical folder structure

5. **FOLDERS → FILES**
   - A folder can contain multiple files
   - Each file can be in zero or one folder (null for root level)
   - Cascade delete: Deleting a folder deletes all files within

6. **FILES → UPLOAD_SESSIONS**
   - A file can have multiple upload sessions (for versioning or retries)
   - Each upload session relates to zero or one file (null until complete)
   - Cascade delete: Deleting a file deletes associated sessions

7. **FILES → FILE_CHUNKS**
   - A file is composed of multiple chunks (for large files)
   - Each chunk belongs to zero or one file (null during upload)
   - Cascade delete: Deleting a file deletes all its chunks

8. **UPLOAD_SESSIONS → FILE_CHUNKS**
   - An upload session manages multiple chunks
   - Each chunk belongs to exactly one upload session
   - Cascade delete: Deleting a session deletes all its chunks

## Key Design Patterns

### Hierarchical Data (Folders)

**Adjacency List Pattern:**
- Each folder has a `parentId` referencing its parent
- Root folders have `parentId = NULL`
- Enables recursive queries for folder trees
- Additional `depth` and `path` fields optimize common queries

**Example Query (Get folder tree):**
```sql
WITH RECURSIVE folder_tree AS (
  SELECT id, name, parentId, depth, path, 0 as level
  FROM folders
  WHERE parentId IS NULL
  
  UNION ALL
  
  SELECT f.id, f.name, f.parentId, f.depth, f.path, ft.level + 1
  FROM folders f
  INNER JOIN folder_tree ft ON f.parentId = ft.id
)
SELECT * FROM folder_tree ORDER BY path;
```

### Resumable Uploads

**Chunked Upload Pattern:**
- Large files are split into manageable chunks
- Each chunk is uploaded independently
- Progress tracked at both session and chunk level
- Failed chunks can be retried without re-uploading entire file

**Upload Flow:**
1. Create `UPLOAD_SESSION` with file metadata
2. Create `FILE_CHUNKS` records for each chunk
3. Upload chunks (can be parallel)
4. Mark chunks as `uploaded` and `verified`
5. When all chunks complete, create `FILE` record
6. Mark session as `completed`

### Data Integrity

**Checksums:**
- Files have checksums for integrity verification
- Chunks have individual checksums for validation
- Supports multiple algorithms (sha256 default)
- Prevents data corruption and enables deduplication

**Cascading Deletes:**
- All foreign keys use `ON DELETE CASCADE`
- Deleting a user automatically cleans up all related data
- Deleting a folder removes all contained files and subfolders
- No orphaned records in database

### Storage Quota Management

**Per-User Tracking:**
- `storageUsed`: Current total bytes used
- `storageQuota`: Maximum bytes allowed
- Updated when files are added/removed
- Prevents unauthorized storage usage

## Index Strategy

### User Lookups
- `idx_user_email`: Fast login queries
- `idx_user_username`: Fast profile lookups

### Folder Hierarchy
- `idx_folder_parent`: Navigate folder tree
- `idx_folder_owner`: List user's folders
- `idx_folder_parent_owner`: Filtered folder listings
- `idx_folder_parent_name`: Enforce unique names per parent

### File Operations
- `idx_file_folder`: List files in folder
- `idx_file_owner`: List user's files
- `idx_file_checksum`: Deduplication queries
- `idx_file_status`: Filter by upload status
- `idx_file_folder_name`: Enforce unique names per folder

### Upload Management
- `idx_upload_session_user`: List user's sessions
- `idx_upload_session_status`: Filter active sessions
- `idx_chunk_session_index`: Find chunk by session and index (unique)
- `idx_chunk_file_index`: Find chunks for reassembly
- `idx_chunk_status`: Track upload progress

## Database Constraints

### Unique Constraints
- User email and username must be unique
- Folder name must be unique within parent folder
- File name must be unique within folder
- Chunk index must be unique within upload session

### Check Constraints (Application Level)
- Storage used cannot exceed quota
- Chunk size must be positive
- Chunk index must be non-negative
- File size must match sum of chunk sizes

### Foreign Key Constraints
- All foreign keys enforced at database level
- Cascade deletes maintain referential integrity
- Nullable foreign keys for optional relationships

## Performance Considerations

### Query Optimization
- Composite indexes for common query patterns
- Covering indexes where beneficial
- Selective indexes on status fields

### Connection Pooling
- Reuse database connections
- Configurable pool size
- Automatic connection lifecycle

### Data Types
- UUID for distributed systems
- BIGINT for large file sizes
- JSON for flexible metadata
- ENUM for fixed status values

## Future Enhancements

Potential schema improvements:

1. **File Sharing**: Add `file_shares` table for access control
2. **File Versions**: Separate `file_versions` table
3. **Trash/Recycle Bin**: Soft delete with `deletedAt` timestamp
4. **Audit Log**: Track all file operations
5. **Tags**: Many-to-many relationship for file tags
6. **Thumbnails**: Store preview images for media files
7. **Activity Feed**: Track user actions
8. **Collaborative Folders**: Multiple users per folder
9. **File Comments**: Add commenting capability
10. **Storage Analytics**: Detailed usage statistics

## Schema Version

- **Version**: 1.0.0
- **Migration**: InitialSchema1699441200000
- **Last Updated**: 2024
- **Compatible With**: MySQL 8.0+
