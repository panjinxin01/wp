import { AppDataSource } from '../config/data-source';
import { File } from '../entities/File';
import { Folder } from '../entities/Folder';
import { User } from '../entities/User';

export async function seedFiles(): Promise<File[]> {
  const fileRepository = AppDataSource.getRepository(File);
  const folderRepository = AppDataSource.getRepository(Folder);
  const userRepository = AppDataSource.getRepository(User);

  console.log('📄 Seeding files...');

  const existingFiles = await fileRepository.count();
  if (existingFiles > 0) {
    console.log('⚠ Files already exist, skipping file seeding');
    return fileRepository.find();
  }

  const users = await userRepository.find();
  const folders = await folderRepository.find();

  if (users.length === 0 || folders.length === 0) {
    console.log('⚠ No users or folders found, skipping file seeding');
    return [];
  }

  const user = users[0];
  const folder = folders.find((f) => f.name === 'Projects') || folders[0];

  const files = await fileRepository.save([
    {
      name: 'readme.txt',
      originalName: 'readme.txt',
      mimeType: 'text/plain',
      size: 1024,
      checksum: 'abc123def456789',
      checksumAlgorithm: 'sha256',
      storagePath: '/storage/users/' + user.id + '/readme.txt',
      folderId: folder.id,
      ownerId: user.id,
      status: 'completed' as const,
      version: 1,
      description: 'Project readme file',
      metadata: { encoding: 'utf-8' },
    },
    {
      name: 'project-plan.pdf',
      originalName: 'project-plan.pdf',
      mimeType: 'application/pdf',
      size: 524288,
      checksum: 'def456abc789123',
      checksumAlgorithm: 'sha256',
      storagePath: '/storage/users/' + user.id + '/project-plan.pdf',
      folderId: folder.id,
      ownerId: user.id,
      status: 'completed' as const,
      version: 1,
      description: 'Project planning document',
      metadata: { pages: 10 },
    },
    {
      name: 'data.json',
      originalName: 'data.json',
      mimeType: 'application/json',
      size: 2048,
      checksum: '789abc123def456',
      checksumAlgorithm: 'sha256',
      storagePath: '/storage/users/' + user.id + '/data.json',
      folderId: folder.id,
      ownerId: user.id,
      status: 'completed' as const,
      version: 1,
      description: 'JSON data file',
      metadata: { format: 'json' },
    },
  ]);

  console.log(`✓ Created ${files.length} files`);

  return files;
}
