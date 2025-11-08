# File Storage Backend - MySQL Integration

A comprehensive backend service with MySQL database integration for managing users, folders, files, and resumable uploads.

## Features

✨ **Core Functionality**
- **User Management**: Secure user authentication with profiles and storage quotas
- **Hierarchical Folders**: Nested folder structure with unlimited depth
- **File Management**: Complete file lifecycle with metadata, checksums, and versioning
- **Resumable Uploads**: Chunked upload support for large files with automatic retry
- **Storage Tracking**: Per-user storage quotas and usage monitoring

🔧 **Technical Features**
- **TypeORM Integration**: Modern ORM with TypeScript support
- **MySQL 8.0+**: Full ACID compliance with advanced features
- **Connection Pooling**: Optimized database performance
- **Migration System**: Version-controlled schema management
- **Seed Data**: Pre-configured sample data for development
- **Comprehensive Indexing**: Optimized queries with strategic indexes
- **Foreign Keys**: Cascading deletes for data integrity

## Quick Start

See [QUICKSTART.md](QUICKSTART.md) for a 5-minute setup guide.

```bash
# Install dependencies
npm install

# Configure database
cp .env.example .env
# Edit .env with your MySQL credentials

# Run migrations
npm run migration:run

# Seed database (optional)
npm run seed

# Start application
npm start
```

## Documentation

- **[Quick Start Guide](QUICKSTART.md)**: Get started in 5 minutes
- **[Backend Documentation](backend/README.md)**: Complete technical documentation
- **[ERD Diagram](backend/ERD.md)**: Entity-relationship diagram and schema details

## Database Schema

The system includes 5 core entities:

1. **Users**: Authentication and profile management
2. **Folders**: Hierarchical folder structure with parent-child relationships
3. **Files**: Complete file metadata with checksums and storage paths
4. **Upload Sessions**: Resumable upload coordination and progress tracking
5. **File Chunks**: Individual chunk tracking for large file uploads

### Entity Relationships

```
Users (1) → (N) Folders
Users (1) → (N) Files
Users (1) → (N) Upload Sessions
Folders (1) → (N) Folders (hierarchical)
Folders (1) → (N) Files
Files (1) → (N) Upload Sessions
Files (1) → (N) File Chunks
Upload Sessions (1) → (N) File Chunks
```

See [backend/ERD.md](backend/ERD.md) for detailed diagram and relationships.

## Key Features

### Connection Pooling

Optimized database performance with configurable connection pooling:

```env
DB_POOL_MIN=2          # Minimum connections
DB_POOL_MAX=10         # Maximum connections
DB_POOL_ACQUIRE=30000  # Acquire timeout (ms)
DB_POOL_IDLE=10000     # Idle timeout (ms)
```

Benefits:
- Reduced connection overhead
- Better resource utilization
- Improved application performance
- Automatic lifecycle management

### Resumable Uploads

Support for large file uploads with chunking:

- Split files into manageable chunks (configurable size)
- Upload chunks independently (parallel support)
- Track progress at session and chunk level
- Resume failed uploads without restarting
- Verify integrity with checksums

### Hierarchical Folders

Flexible folder organization:

- Unlimited nesting depth
- Parent-child relationships via `parentId`
- Optimized path storage for quick lookups
- Cascade delete for folder trees
- Unique names within parent folder

### Storage Quotas

Per-user storage management:

- Configurable storage limits
- Real-time usage tracking
- Automatic quota enforcement
- Usage reports and analytics

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── config/          # Database configuration
│   │   ├── entities/        # TypeORM entities
│   │   ├── migrations/      # Database migrations
│   │   ├── seeds/           # Seed data
│   │   └── index.ts         # Application entry
│   ├── README.md            # Backend documentation
│   └── ERD.md               # Database diagram
├── .env.example             # Environment template
├── .gitignore               # Git ignore rules
├── package.json             # Dependencies & scripts
├── tsconfig.json            # TypeScript configuration
├── QUICKSTART.md            # Quick start guide
└── README.md                # This file
```

## Technology Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.3+
- **ORM**: TypeORM 0.3+
- **Database**: MySQL 8.0+
- **Driver**: mysql2
- **Build Tool**: TypeScript Compiler

## Development

### Available Scripts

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

### Creating Migrations

1. Modify entities in `backend/src/entities/`
2. Generate migration:
   ```bash
   npm run typeorm migration:generate backend/src/migrations/MigrationName -- -d backend/src/config/data-source.ts
   ```
3. Review generated SQL
4. Run migration:
   ```bash
   npm run migration:run
   ```

### Seeding Data

Seeds create sample data for development:

```bash
npm run seed
```

Creates:
- 3 users (johndoe, janesmith, admin)
- 5 folders (hierarchical structure)
- 3 files (various types)

Modify seeds in `backend/src/seeds/` to customize data.

## Configuration

### Environment Variables

Configure via `.env` file:

```env
# Database Connection
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=password
DB_DATABASE=file_storage

# Connection Pool
DB_POOL_MIN=2
DB_POOL_MAX=10
DB_POOL_ACQUIRE=30000
DB_POOL_IDLE=10000

# Application
NODE_ENV=development
```

See [.env.example](.env.example) for all options.

## Database Operations

### Backup

```bash
mysqldump -u root -p file_storage > backup.sql
```

### Restore

```bash
mysql -u root -p file_storage < backup.sql
```

### Reset Database

```bash
mysql -u root -p
DROP DATABASE file_storage;
CREATE DATABASE file_storage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;

npm run migration:run
npm run seed
```

## Performance

### Indexes

Strategic indexes for common operations:

- User lookups by email/username
- Folder hierarchy navigation
- File listings by folder/owner
- Upload session tracking
- Chunk reassembly

### Query Optimization

- Composite indexes for multi-column queries
- Covering indexes where beneficial
- Foreign key indexes for joins
- Status field indexes for filtering

### Connection Pooling

- Reuse existing connections
- Configurable pool size (default: 10)
- Automatic connection cleanup
- Idle timeout (default: 10s)

## Security Considerations

⚠️ **Important**: This is a base schema. Production deployments should add:

1. **Authentication**: Implement proper password hashing (bcrypt)
2. **Authorization**: Row-level security and access controls
3. **Input Validation**: Sanitize all user inputs
4. **Rate Limiting**: Prevent abuse of upload endpoints
5. **Encryption**: Encrypt sensitive data at rest
6. **SSL/TLS**: Use secure database connections
7. **Audit Logging**: Track all file operations
8. **Backup Strategy**: Regular automated backups

## API Integration

This schema is designed to support REST or GraphQL APIs:

### Example Endpoints

```
POST   /api/users                 # Create user
GET    /api/users/:id             # Get user
POST   /api/folders               # Create folder
GET    /api/folders/:id           # Get folder
GET    /api/folders/:id/children  # List children
POST   /api/files                 # Upload file
GET    /api/files/:id             # Get file
POST   /api/uploads               # Start upload session
PUT    /api/uploads/:id/chunks    # Upload chunk
POST   /api/uploads/:id/complete  # Complete upload
```

## Testing

### Test Database

Create separate test database:

```sql
CREATE DATABASE file_storage_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Configure in `.env.test`:

```env
DB_DATABASE=file_storage_test
```

### Integration Tests

Run migrations before tests:

```bash
NODE_ENV=test npm run migration:run
npm test
```

## Deployment

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Configure production database credentials
- [ ] Adjust connection pool size based on load
- [ ] Enable SSL for database connection
- [ ] Set up automated backups
- [ ] Configure monitoring and alerting
- [ ] Review and adjust indexes based on usage
- [ ] Implement proper authentication
- [ ] Add rate limiting
- [ ] Set up error tracking
- [ ] Configure log aggregation
- [ ] Test disaster recovery procedures

### Docker Support

Example `docker-compose.yml`:

```yaml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: password
      MYSQL_DATABASE: file_storage
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql

  backend:
    build: .
    environment:
      DB_HOST: mysql
      DB_DATABASE: file_storage
    depends_on:
      - mysql
    ports:
      - "3000:3000"

volumes:
  mysql_data:
```

## Monitoring

### Key Metrics

- Database connection pool usage
- Query execution times
- Storage quota usage per user
- Upload success/failure rates
- Active upload sessions
- Database size growth

### Performance Tuning

- Monitor slow query log
- Analyze query execution plans
- Adjust indexes based on usage
- Tune connection pool size
- Optimize chunking strategy

## Troubleshooting

See [QUICKSTART.md](QUICKSTART.md#troubleshooting) for common issues.

### Connection Issues

- Verify MySQL is running
- Check credentials in `.env`
- Ensure database exists
- Review firewall rules

### Migration Errors

- Check TypeORM logs
- Verify database state
- Review migration SQL
- Try revert and re-run

### Performance Issues

- Enable query logging
- Check connection pool metrics
- Review slow query log
- Analyze index usage

## Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create feature branch
3. Make changes with tests
4. Update documentation
5. Submit pull request

## Roadmap

Future enhancements:

- [ ] File sharing and permissions
- [ ] File versioning system
- [ ] Soft delete (trash/recycle bin)
- [ ] Full-text search
- [ ] File tagging
- [ ] Activity feed
- [ ] Storage analytics
- [ ] Duplicate detection
- [ ] Thumbnail generation
- [ ] Collaborative folders

## License

MIT License - see LICENSE file for details.

## Support

- **Documentation**: See [backend/README.md](backend/README.md)
- **ERD**: See [backend/ERD.md](backend/ERD.md)
- **Quick Start**: See [QUICKSTART.md](QUICKSTART.md)
- **Issues**: Open an issue for bugs or questions

---

Built with ❤️ using TypeScript and TypeORM
