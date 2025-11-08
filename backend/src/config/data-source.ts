import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import { User } from '../entities/User';
import { Folder } from '../entities/Folder';
import { File } from '../entities/File';
import { FileChunk } from '../entities/FileChunk';
import { UploadSession } from '../entities/UploadSession';

dotenv.config();

export const dataSourceOptions: DataSourceOptions = {
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'file_storage',
  entities: [User, Folder, File, FileChunk, UploadSession],
  migrations: ['backend/src/migrations/*.ts'],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
  
  // Connection pooling configuration
  poolSize: parseInt(process.env.DB_POOL_MAX || '10', 10),
  extra: {
    connectionLimit: parseInt(process.env.DB_POOL_MAX || '10', 10),
    waitForConnections: true,
    queueLimit: 0,
    acquireTimeout: parseInt(process.env.DB_POOL_ACQUIRE || '30000', 10),
    idleTimeout: parseInt(process.env.DB_POOL_IDLE || '10000', 10),
  },
};

export const AppDataSource = new DataSource(dataSourceOptions);

export const initializeDatabase = async (): Promise<DataSource> => {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log('✓ Database connection established successfully');
      console.log(`✓ Connection pool configured with max ${dataSourceOptions.poolSize} connections`);
    }
    return AppDataSource;
  } catch (error) {
    console.error('✗ Error during database initialization:', error);
    throw error;
  }
};

export const closeDatabase = async (): Promise<void> => {
  try {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('✓ Database connection closed successfully');
    }
  } catch (error) {
    console.error('✗ Error during database connection closure:', error);
    throw error;
  }
};
