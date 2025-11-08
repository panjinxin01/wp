import 'reflect-metadata';
import { initializeDatabase, closeDatabase } from './config/data-source';

async function main() {
  try {
    console.log('🚀 Starting File Storage Backend...\n');

    const dataSource = await initializeDatabase();

    console.log('\n📊 Database Statistics:');
    console.log('  - Entities loaded:', dataSource.entityMetadatas.length);
    console.log('  - Migrations loaded:', dataSource.migrations.length);

    console.log('\n✓ Backend initialization complete');
    console.log('✓ Ready to handle requests\n');

    process.on('SIGINT', async () => {
      console.log('\n🛑 Shutting down gracefully...');
      await closeDatabase();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      console.log('\n🛑 Shutting down gracefully...');
      await closeDatabase();
      process.exit(0);
    });

  } catch (error) {
    console.error('✗ Failed to start backend:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

export { main };
