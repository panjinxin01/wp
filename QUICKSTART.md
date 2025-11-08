# Quick Start Guide

Get up and running with the File Storage Backend in 5 minutes.

## Prerequisites

- **Node.js**: v18 or higher
- **MySQL**: v8.0 or higher
- **npm**: v9 or higher

## Step 1: Install Dependencies

```bash
npm install
```

This will install:
- TypeORM (ORM for MySQL)
- MySQL2 (MySQL driver)
- TypeScript and related tools
- Other dependencies

## Step 2: Configure Database

1. **Create MySQL database:**

```bash
mysql -u root -p
```

```sql
CREATE DATABASE file_storage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

2. **Create environment file:**

```bash
cp .env.example .env
```

3. **Edit `.env` with your credentials:**

```env
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
DB_DATABASE=file_storage
```

## Step 3: Run Migrations

Apply database schema:

```bash
npm run migration:run
```

Expected output:
```
✓ Database connection established successfully
✓ Migration InitialSchema1699441200000 has been executed successfully
```

## Step 4: Seed Database (Optional)

Load sample data for development:

```bash
npm run seed
```

Expected output:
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

## Step 5: Build & Run

```bash
# Build TypeScript
npm run build

# Start application
npm start
```

Expected output:
```
🚀 Starting File Storage Backend...
✓ Database connection established successfully
✓ Connection pool configured with max 10 connections
✓ Backend initialization complete
✓ Ready to handle requests
```

## Verify Installation

1. **Check database tables:**

```bash
mysql -u root -p file_storage
```

```sql
SHOW TABLES;
```

Expected output:
```
+-------------------------+
| Tables_in_file_storage  |
+-------------------------+
| file_chunks             |
| files                   |
| folders                 |
| migrations              |
| upload_sessions         |
| users                   |
+-------------------------+
```

2. **Check seeded data:**

```sql
SELECT username, email FROM users;
```

Expected output:
```
+----------+------------------------+
| username | email                  |
+----------+------------------------+
| johndoe  | john.doe@example.com   |
| janesmith| jane.smith@example.com |
| admin    | admin@example.com      |
+----------+------------------------+
```

## Common Commands

```bash
# Development mode (auto-reload)
npm run dev

# Build project
npm run build

# Run migrations
npm run migration:run

# Revert last migration
npm run migration:revert

# Generate new migration
npm run typeorm migration:generate backend/src/migrations/MigrationName -- -d backend/src/config/data-source.ts

# Seed database
npm run seed
```

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── data-source.ts       # Database configuration
│   │   ├── entities/
│   │   │   ├── User.ts              # User model
│   │   │   ├── Folder.ts            # Folder model
│   │   │   ├── File.ts              # File model
│   │   │   ├── UploadSession.ts     # Upload session model
│   │   │   └── FileChunk.ts         # File chunk model
│   │   ├── migrations/
│   │   │   └── 1699441200000-InitialSchema.ts
│   │   ├── seeds/
│   │   │   ├── index.ts             # Seed orchestrator
│   │   │   ├── userSeeder.ts        # User seeds
│   │   │   ├── folderSeeder.ts      # Folder seeds
│   │   │   └── fileSeeder.ts        # File seeds
│   │   └── index.ts                 # Application entry
│   ├── README.md                     # Full documentation
│   └── ERD.md                        # Database diagram
├── .env.example                      # Environment template
├── .gitignore                        # Git ignore rules
├── package.json                      # Dependencies
├── tsconfig.json                     # TypeScript config
└── QUICKSTART.md                     # This file
```

## Next Steps

1. **Read the full documentation**: See [backend/README.md](backend/README.md)
2. **Study the ERD**: See [backend/ERD.md](backend/ERD.md)
3. **Explore entities**: Check files in `backend/src/entities/`
4. **Build features**: Start implementing API endpoints
5. **Add tests**: Create unit and integration tests

## Troubleshooting

### Connection Refused

**Problem**: Cannot connect to MySQL

**Solution**:
```bash
# Check if MySQL is running
sudo systemctl status mysql

# Start MySQL if needed
sudo systemctl start mysql
```

### Authentication Failed

**Problem**: Access denied for user

**Solution**:
- Verify credentials in `.env`
- Check MySQL user permissions:
```sql
GRANT ALL PRIVILEGES ON file_storage.* TO 'your_user'@'localhost';
FLUSH PRIVILEGES;
```

### Migration Failed

**Problem**: Migration execution failed

**Solution**:
- Drop and recreate database (development only):
```sql
DROP DATABASE file_storage;
CREATE DATABASE file_storage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
- Re-run migrations: `npm run migration:run`

### Port Already in Use

**Problem**: MySQL port 3306 already in use

**Solution**:
- Use different port in `.env`: `DB_PORT=3307`
- Or stop conflicting service

## Getting Help

- **Documentation**: [backend/README.md](backend/README.md)
- **ERD**: [backend/ERD.md](backend/ERD.md)
- **Issues**: Check database logs and TypeORM output
- **Logs**: Enable logging in `.env`: `NODE_ENV=development`

## Development Tips

1. **Use migrations**: Never modify database schema directly
2. **Seed data**: Refresh with `npm run seed` after schema changes
3. **Connection pool**: Monitor pool usage in production
4. **Indexes**: Check query performance with `EXPLAIN`
5. **Backups**: Regular backups before migrations

Happy coding! 🚀
