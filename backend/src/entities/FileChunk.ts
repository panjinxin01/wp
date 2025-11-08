import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { File } from './File';
import { UploadSession } from './UploadSession';

@Entity('file_chunks')
@Index('idx_chunk_session_index', ['uploadSessionId', 'chunkIndex'], { unique: true })
@Index('idx_chunk_file_index', ['fileId', 'chunkIndex'])
export class FileChunk {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index('idx_chunk_session')
  uploadSessionId: string;

  @ManyToOne(() => UploadSession, (session) => session.chunks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'uploadSessionId' })
  uploadSession: UploadSession;

  @Column({ type: 'uuid', nullable: true })
  @Index('idx_chunk_file')
  fileId: string | null;

  @ManyToOne(() => File, (file) => file.chunks, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'fileId' })
  file: File | null;

  @Column({ type: 'int' })
  chunkIndex: number;

  @Column({ type: 'bigint' })
  size: number;

  @Column({ type: 'bigint' })
  offset: number;

  @Column({ type: 'varchar', length: 64 })
  checksum: string;

  @Column({ type: 'varchar', length: 20, default: 'sha256' })
  checksumAlgorithm: string;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  storagePath: string | null;

  @Column({ type: 'enum', enum: ['pending', 'uploaded', 'verified', 'failed'], default: 'pending' })
  @Index('idx_chunk_status')
  status: 'pending' | 'uploaded' | 'verified' | 'failed';

  @Column({ type: 'int', default: 0 })
  retryCount: number;

  @Column({ type: 'timestamp', nullable: true })
  uploadedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
