import 'reflect-metadata';
import { AppDataSource, initializeDatabase, closeDatabase } from '../config/data-source';
import { seedUsers } from './userSeeder';
import { seedFolders } from './folderSeeder';
import { seedFiles } from './fileSeeder';

async function runSeeds() {
  try {
    console.log('🌱 Starting database seeding...\n');

    await initializeDatabase();

    await seedUsers();
    await seedFolders();
    await seedFiles();

    console.log('\n✓ Database seeding completed successfully!');
    
    await closeDatabase();
    process.exit(0);
  } catch (error) {
    console.error('\n✗ Error during seeding:', error);
    await closeDatabase();
    process.exit(1);
  }
}

if (require.main === module) {
  runSeeds();
}

export { runSeeds };
