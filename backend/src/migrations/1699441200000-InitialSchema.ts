import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1699441200000 implements MigrationInterface {
  name = 'InitialSchema1699441200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`users\` (
        \`id\` varchar(36) NOT NULL,
        \`email\` varchar(255) NOT NULL,
        \`username\` varchar(255) NOT NULL,
        \`passwordHash\` varchar(255) NOT NULL,
        \`firstName\` varchar(100) NULL,
        \`lastName\` varchar(100) NULL,
        \`avatarUrl\` varchar(255) NULL,
        \`storageUsed\` bigint NOT NULL DEFAULT '0',
        \`storageQuota\` bigint NOT NULL DEFAULT '10737418240',
        \`isActive\` tinyint NOT NULL DEFAULT 1,
        \`lastLoginAt\` timestamp NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_USER_EMAIL\` (\`email\`),
        UNIQUE INDEX \`IDX_USER_USERNAME\` (\`username\`),
        INDEX \`idx_user_email\` (\`email\`),
        INDEX \`idx_user_username\` (\`username\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`folders\` (
        \`id\` varchar(36) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`parentId\` varchar(36) NULL,
        \`ownerId\` varchar(36) NOT NULL,
        \`description\` text NULL,
        \`path\` varchar(1000) NULL,
        \`depth\` int NOT NULL DEFAULT '0',
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_folder_parent\` (\`parentId\`),
        INDEX \`idx_folder_owner\` (\`ownerId\`),
        INDEX \`idx_folder_parent_owner\` (\`parentId\`, \`ownerId\`),
        UNIQUE INDEX \`idx_folder_parent_name\` (\`parentId\`, \`name\`),
        CONSTRAINT \`FK_FOLDER_PARENT\` FOREIGN KEY (\`parentId\`) REFERENCES \`folders\`(\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`FK_FOLDER_OWNER\` FOREIGN KEY (\`ownerId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`files\` (
        \`id\` varchar(36) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`originalName\` varchar(255) NULL,
        \`mimeType\` varchar(100) NULL,
        \`size\` bigint NOT NULL,
        \`checksum\` varchar(64) NOT NULL,
        \`checksumAlgorithm\` varchar(20) NOT NULL DEFAULT 'sha256',
        \`storagePath\` varchar(1000) NOT NULL,
        \`folderId\` varchar(36) NULL,
        \`ownerId\` varchar(36) NOT NULL,
        \`status\` enum('uploading', 'completed', 'failed') NOT NULL DEFAULT 'completed',
        \`version\` int NOT NULL DEFAULT '1',
        \`description\` text NULL,
        \`metadata\` json NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        \`lastAccessedAt\` timestamp NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`idx_file_checksum\` (\`checksum\`),
        INDEX \`idx_file_folder\` (\`folderId\`),
        INDEX \`idx_file_owner\` (\`ownerId\`),
        INDEX \`idx_file_status\` (\`status\`),
        UNIQUE INDEX \`idx_file_folder_name\` (\`folderId\`, \`name\`),
        CONSTRAINT \`FK_FILE_FOLDER\` FOREIGN KEY (\`folderId\`) REFERENCES \`folders\`(\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`FK_FILE_OWNER\` FOREIGN KEY (\`ownerId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`upload_sessions\` (
        \`id\` varchar(36) NOT NULL,
        \`userId\` varchar(36) NOT NULL,
        \`fileId\` varchar(36) NULL,
        \`fileName\` varchar(255) NOT NULL,
        \`totalSize\` bigint NOT NULL,
        \`uploadedSize\` bigint NOT NULL DEFAULT '0',
        \`totalChunks\` int NOT NULL,
        \`uploadedChunks\` int NOT NULL DEFAULT '0',
        \`chunkSize\` int NOT NULL DEFAULT '1048576',
        \`status\` enum('pending', 'in_progress', 'completed', 'failed', 'cancelled') NOT NULL DEFAULT 'pending',
        \`expectedChecksum\` varchar(64) NULL,
        \`checksumAlgorithm\` varchar(20) NOT NULL DEFAULT 'sha256',
        \`expiresAt\` timestamp NULL,
        \`completedAt\` timestamp NULL,
        \`errorMessage\` text NULL,
        \`metadata\` json NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_upload_session_user\` (\`userId\`),
        INDEX \`idx_upload_session_file\` (\`fileId\`),
        INDEX \`idx_upload_session_status\` (\`status\`),
        CONSTRAINT \`FK_UPLOAD_SESSION_USER\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`FK_UPLOAD_SESSION_FILE\` FOREIGN KEY (\`fileId\`) REFERENCES \`files\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`file_chunks\` (
        \`id\` varchar(36) NOT NULL,
        \`uploadSessionId\` varchar(36) NOT NULL,
        \`fileId\` varchar(36) NULL,
        \`chunkIndex\` int NOT NULL,
        \`size\` bigint NOT NULL,
        \`offset\` bigint NOT NULL,
        \`checksum\` varchar(64) NOT NULL,
        \`checksumAlgorithm\` varchar(20) NOT NULL DEFAULT 'sha256',
        \`storagePath\` varchar(1000) NULL,
        \`status\` enum('pending', 'uploaded', 'verified', 'failed') NOT NULL DEFAULT 'pending',
        \`retryCount\` int NOT NULL DEFAULT '0',
        \`uploadedAt\` timestamp NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_chunk_session\` (\`uploadSessionId\`),
        INDEX \`idx_chunk_file\` (\`fileId\`),
        INDEX \`idx_chunk_status\` (\`status\`),
        INDEX \`idx_chunk_file_index\` (\`fileId\`, \`chunkIndex\`),
        UNIQUE INDEX \`idx_chunk_session_index\` (\`uploadSessionId\`, \`chunkIndex\`),
        CONSTRAINT \`FK_CHUNK_UPLOAD_SESSION\` FOREIGN KEY (\`uploadSessionId\`) REFERENCES \`upload_sessions\`(\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`FK_CHUNK_FILE\` FOREIGN KEY (\`fileId\`) REFERENCES \`files\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`file_chunks\``);
    await queryRunner.query(`DROP TABLE \`upload_sessions\``);
    await queryRunner.query(`DROP TABLE \`files\``);
    await queryRunner.query(`DROP TABLE \`folders\``);
    await queryRunner.query(`DROP TABLE \`users\``);
  }
}
