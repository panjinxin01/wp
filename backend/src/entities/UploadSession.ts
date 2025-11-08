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
import { File } from './File';
import { FileChunk } from './FileChunk';

@Entity('upload_sessions')
export class UploadSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index('idx_upload_session_user')
  userId: string;

  @ManyToOne(() => User, (user) => user.uploadSessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'uuid', nullable: true })
  @Index('idx_upload_session_file')
  fileId: string | null;

  @ManyToOne(() => File, (file) => file.uploadSessions, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'fileId' })
  file: File | null;

  @OneToMany(() => FileChunk, (chunk) => chunk.uploadSession)
  chunks: FileChunk[];

  @Column({ type: 'varchar', length: 255 })
  fileName: string;

  @Column({ type: 'bigint' })
  totalSize: number;

  @Column({ type: 'bigint', default: 0 })
  uploadedSize: number;

  @Column({ type: 'int' })
  totalChunks: number;

  @Column({ type: 'int', default: 0 })
  uploadedChunks: number;

  @Column({ type: 'int', default: 1048576 })
  chunkSize: number;

  @Column({ type: 'enum', enum: ['pending', 'in_progress', 'completed', 'failed', 'cancelled'], default: 'pending' })
  @Index('idx_upload_session_status')
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled';

  @Column({ type: 'varchar', length: 64, nullable: true })
  expectedChecksum: string | null;

  @Column({ type: 'varchar', length: 20, default: 'sha256' })
  checksumAlgorithm: string;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  errorMessage: string | null;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any> | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
