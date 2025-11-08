import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';

export async function seedUsers(): Promise<User[]> {
  const userRepository = AppDataSource.getRepository(User);

  console.log('📝 Seeding users...');

  const existingUsers = await userRepository.count();
  if (existingUsers > 0) {
    console.log('⚠ Users already exist, skipping user seeding');
    return userRepository.find();
  }

  const users = [
    {
      email: 'john.doe@example.com',
      username: 'johndoe',
      passwordHash: '$2b$10$YourHashedPasswordHere1',
      firstName: 'John',
      lastName: 'Doe',
      storageUsed: 0,
      storageQuota: 10737418240,
      isActive: true,
    },
    {
      email: 'jane.smith@example.com',
      username: 'janesmith',
      passwordHash: '$2b$10$YourHashedPasswordHere2',
      firstName: 'Jane',
      lastName: 'Smith',
      storageUsed: 0,
      storageQuota: 5368709120,
      isActive: true,
    },
    {
      email: 'admin@example.com',
      username: 'admin',
      passwordHash: '$2b$10$YourHashedPasswordHere3',
      firstName: 'Admin',
      lastName: 'User',
      storageUsed: 0,
      storageQuota: 53687091200,
      isActive: true,
    },
  ];

  const savedUsers = await userRepository.save(users);
  console.log(`✓ Created ${savedUsers.length} users`);

  return savedUsers;
}
