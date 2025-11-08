import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './User';
import { Folder } from './Folder';
import { FileChunk } from './FileChunk';
import { UploadSession } from './UploadSession';

@Entity('files')
@Index('idx_file_folder_name', ['folderId', 'name'], { unique: true })
export class File {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  originalName: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  mimeType: string | null;

  @Column({ type: 'bigint' })
  size: number;

  @Column({ type: 'varchar', length: 64 })
  @Index('idx_file_checksum')
  checksum: string;

  @Column({ type: 'varchar', length: 20, default: 'sha256' })
  checksumAlgorithm: string;

  @Column({ type: 'varchar', length: 1000 })
  storagePath: string;

  @Column({ type: 'uuid', nullable: true })
  @Index('idx_file_folder')
  folderId: string | null;

  @ManyToOne(() => Folder, (folder) => folder.files, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'folderId' })
  folder: Folder | null;

  @Column({ type: 'uuid' })
  @Index('idx_file_owner')
  ownerId: string;

  @ManyToOne(() => User, (user) => user.files, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @OneToMany(() => FileChunk, (chunk) => chunk.file)
  chunks: FileChunk[];

  @OneToMany(() => UploadSession, (session) => session.file)
  uploadSessions: UploadSession[];

  @Column({ type: 'enum', enum: ['uploading', 'completed', 'failed'], default: 'completed' })
  @Index('idx_file_status')
  status: 'uploading' | 'completed' | 'failed';

  @Column({ type: 'int', default: 1 })
  version: number;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any> | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastAccessedAt: Date | null;
}
