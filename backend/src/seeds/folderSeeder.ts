import { AppDataSource } from '../config/data-source';
import { Folder } from '../entities/Folder';
import { User } from '../entities/User';

export async function seedFolders(): Promise<Folder[]> {
  const folderRepository = AppDataSource.getRepository(Folder);
  const userRepository = AppDataSource.getRepository(User);

  console.log('📁 Seeding folders...');

  const existingFolders = await folderRepository.count();
  if (existingFolders > 0) {
    console.log('⚠ Folders already exist, skipping folder seeding');
    return folderRepository.find();
  }

  const users = await userRepository.find();
  if (users.length === 0) {
    console.log('⚠ No users found, skipping folder seeding');
    return [];
  }

  const user = users[0];

  const rootFolder = await folderRepository.save({
    name: 'My Documents',
    ownerId: user.id,
    parentId: null,
    path: '/My Documents',
    depth: 0,
    description: 'Root folder for documents',
  });

  const subFolders = await folderRepository.save([
    {
      name: 'Projects',
      ownerId: user.id,
      parentId: rootFolder.id,
      path: '/My Documents/Projects',
      depth: 1,
      description: 'Project files',
    },
    {
      name: 'Personal',
      ownerId: user.id,
      parentId: rootFolder.id,
      path: '/My Documents/Personal',
      depth: 1,
      description: 'Personal files',
    },
    {
      name: 'Photos',
      ownerId: user.id,
      parentId: rootFolder.id,
      path: '/My Documents/Photos',
      depth: 1,
      description: 'Photo collection',
    },
  ]);

  const nestedFolder = await folderRepository.save({
    name: '2024',
    ownerId: user.id,
    parentId: subFolders[2].id,
    path: '/My Documents/Photos/2024',
    depth: 2,
    description: 'Photos from 2024',
  });

  const allFolders = [rootFolder, ...subFolders, nestedFolder];
  console.log(`✓ Created ${allFolders.length} folders`);

  return allFolders;
}
